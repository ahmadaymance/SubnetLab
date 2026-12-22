// IPv4 forwarding and DHCP for the local topology. No host network access.
function networkEngine({network,segment,linkAt,live,valid,number,subnet}){
 const dotted=n=>[24,16,8,0].map(s=>(n>>>s)&255).join('.');
 const mask=bits=>dotted(2**32-2**(32-bits));
 function prefix(ip,m){
   if(!valid(ip)||!valid(m))return null;
   const bits=number(m).toString(2).padStart(32,'0');
   if(!/^1*0*$/.test(bits))return null;
   const n=bits.indexOf('0')<0?32:bits.indexOf('0');
   if(number(ip)%2**(32-n))return null;
   return {ip,bits:n};
 }
 const routing=routingLab({network,segment,live,linkAt,valid,number,subnet,dotted});
 const {routes}=routing;
 function trace(origin,ip,protocol='icmp',host=''){
   let answer;
   const labels={icmp:['Echo request','Echo reply'],dns:['DNS query','DNS answer'],http:['TCP SYN','TCP SYN-ACK']}[protocol];
   const events=[],translations=new Map();
   function forward(src,dest,reply=false){
     let d=src,source=reply?ip:undefined,input;
     const visited=new Set();
     const fail=reason=>({error:d.name+' · '+reason});
     function event(kind,detail){
       events.push({kind,detail,from:d,to:d,src:source,dst:dest});
     }
     function permit(p,dir){
       if(!p?.[dir])return true;
       const verdict=routing.evaluate(d,p[dir],source,dest,reply,protocol);
       event(verdict.allow?'Allowed':'Blocked',p.name+' '+dir+' · ACL '+p[dir]+'\n'+verdict.text+'\n'+source+' → '+dest);
       return verdict.allow;
     }
     for(;;){
       if(visited.has(d.id))return fail('Routing loop');
       visited.add(d.id);
       if(input&&d.model===4){
         const pass=d.policy[protocol];
         event(pass?'Allowed':'Blocked',input.name+' · Firewall · '+protocol.toUpperCase()+' · '+source+' → '+dest);
         if(!pass)return fail('Firewall blocked '+protocol.toUpperCase());
       }
       if(!permit(input,'in'))return fail('Blocked by ACL '+input.in+' inbound');
       if(input?.nat==='outside'){
         const mapping=translations.get(d.id);
         const local=(reply&&mapping?.global===dest?mapping.local:null)||d.statics?.find(n=>n.global===dest)?.local;
         if(local){event('NAT inbound','Destination '+dest+' → '+local);dest=local}
       }
       if(d.ports.some(p=>p.up&&p.ip===dest))return {d,source:source||dest};
       if(d.t===2&&d!==src)return fail('Host cannot forward packets');
       const route=routes(d).find(r=>subnet(r,dest)) ||
         (d.t===2&&d.gateway&&d.ports[0].ip&&subnet(d.ports[0],d.gateway)?{i:0,via:d.gateway}:null);
       if(!route)return fail(d.t===2?(!d.ports[0].ip?'No IPv4 address':'Check link and default gateway'):'No route to '+dest);
       const via=route.via||dest,out=d.ports[route.i];
       source??=out.ip;
       if(input?.nat==='inside'&&out.nat==='outside'){
         const nat=d.overload;
         const global=d.statics?.find(n=>n.local===source)?.global||
           (nat?.iface===out.name&&routing.evaluate(d,nat.id,source,dest,reply).allow?out.ip:null);
         if(global){
           const detail='Source '+source+' → '+global;
           event('NAT outbound',detail);
           translations.set(d.id,{local:source,global});
           source=global;
         }
       }
       if(input&&!permit(out,'out'))return fail('Blocked by ACL '+out.out+' outbound');
       const next=segment(d,route.i).find(([b,p])=>p.ip===via||(p.nat==='outside'&&b.statics?.some(n=>n.global===via)));
       if(!next)return fail('Cannot resolve '+via+' on '+out.name+' · check VLAN and link');
       const ttl=65-visited.size;
       if(ttl<=0)return fail('TTL expired');
       events.push(...next[2].map(h=>({...h,ttl,via,kind:labels[reply?1:0],payload:protocol==='dns'?'UDP 53 · '+host+(reply?' → '+(answer||'NXDOMAIN'):''):protocol==='http'?'TCP 80 · '+host+' /':'',src:source,dst:dest,route:route.code})));
       [d,input]=next;
     }
   }
   const req=forward(origin,ip);
   if(req.error)return {events,error:req.error};
   if(protocol!=='icmp'){
     if(req.d.model!==3||!(protocol==='dns'?req.d.serveDNS:req.d.http))return {events,error:req.d.name+' · '+protocol.toUpperCase()+' service unavailable'};
     if(protocol==='dns'){
       answer=req.d.records.find(r=>r.name===host)?.ip;
       if(!answer)labels[1]='DNS NXDOMAIN';
     }else answer=req.d.page;
   }
   if(protocol==='http'){
     const synAck=forward(req.d,req.source,true);
     if(synAck.error||synAck.d!==origin)return {events,error:synAck.error||'TCP handshake failed'};
     for(const stage of ['TCP ACK','HTTP GET']){
       labels[0]=stage;
       const packet=forward(origin,ip);
       if(packet.error||packet.d!==req.d)return {events,error:packet.error||'Connection lost'};
     }
     labels[1]='HTTP 200 OK';
   }
   const reply=forward(req.d,req.source,true);
   return {events,answer,error:reply.error||(reply.d!==origin?'Reply reached a different host':null)};
 }
 function dhcp(pc){
   const events=[];
   const devices=network().nodes;
   const used=new Set(devices.flatMap(d=>d.ports.map(p=>p.ip)));
   let error='No DHCP server on this VLAN';
   for(const [r,p,hops] of segment(pc,0)){
     if(r.t!==0||!p.ip)continue;
     for(const pool of r.pools||[]){
       if(!pool.ip||pool.bits!==p.bits||!subnet(pool,p.ip))continue;
       const first=number(pool.ip)+1,last=first+2**(32-pool.bits)-3;
       const blocked=(r.exclusions||[]);
       let addr;
       if(pc.lease?.server===r.id&&pc.lease.pool===pool.name&&subnet(pool,pc.ports[0].ip)&&!blocked.some(([a,b])=>number(pc.ports[0].ip)>=a&&number(pc.ports[0].ip)<=b))addr=pc.ports[0].ip;
       for(let n=first;!addr&&n<=last;n++){
         const block=blocked.find(([a,b])=>n>=a&&n<=b);
         if(block){n=block[1];continue}
         const ip=dotted(n);
         if(!used.has(ip)&&ip!==pool.gateway)addr=ip;
       }
       if(!addr){error='DHCP pool exhausted';continue}
       const back=hops.slice().reverse().map(h=>({from:h.to,to:h.from,out:h.in,in:h.out,link:h.link}));
       for(const [kind,steps] of [['Discover',hops],['Offer',back],['Request',hops],['ACK',back]]){
         events.push(...steps.map(h=>({...h,kind:'DHCP '+kind,addr,server:p.ip})));
       }
       return {events,commit(){
         Object.assign(pc.ports[0],{ip:addr,bits:pool.bits});
         pc.gateway=pool.gateway||'';pc.dns=pool.dns||'';
         pc.lease={server:r.id,pool:pool.name};
         return 'DHCP ACK · '+addr+'/'+pool.bits;
       }};
     }
   }
   return {events,error};
 }
 function lines(d){
   return [
    ...(d.routes||[]).map(r=>'ip route '+r.ip+' '+mask(r.bits)+' '+r.via),
    ...(d.exclusions||[]).map(([a,b])=>'ip dhcp excluded-address '+dotted(a)+' '+dotted(b)),
    ...(d.pools||[]).map(p=>['ip dhcp pool '+p.name,p.ip&&' network '+p.ip+' '+mask(p.bits),p.gateway&&' default-router '+p.gateway,p.dns&&' dns-server '+p.dns].filter(Boolean).join('\n'))
   ];
 }
 function show(d,c){
   const detail=routing.show(d,c);if(detail!==undefined)return detail;
   if(c==='show ip dhcp pool')return (d.pools||[]).map(p=>p.name+'   '+(p.ip?p.ip+'/'+p.bits:'No network')).join('\n')||'No pools';
   if(c==='show ip dhcp binding')return network().nodes.filter(a=>a.lease?.server===d.id).map(a=>a.ports[0].ip+'   '+a.name+'   '+a.lease.pool).join('\n')||'No bindings';
 }
 return {routing,trace,dhcp,show,prefix,lines,mask};
}
