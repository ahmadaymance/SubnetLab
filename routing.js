// Converged IPv4 routes for the simulated broadcast domains.
function routingLab({network,segment,live,linkAt,valid,number,subnet,dotted}){
 const match=(ip,base,wild)=>((number(ip)^number(base))&~number(wild))===0;
 const key=r=>r.ip+'/'+r.bits;
 function connected(d){
   return d.ports.flatMap((p,i)=>{
     if(!p.ip||!live(linkAt(d,i)))return [];
     const size=2**(32-p.bits);
     return [{ip:dotted(Math.floor(number(p.ip)/size)*size),bits:p.bits,i,code:'C',ad:0,metric:0}];
   });
 }
 function domain(d,i,proto){
   const ip=d.ports[i].ip;
   const rule=d[proto]?.nets.find(n=>match(ip,n.ip,n.wild));
   return rule?.area;
 }
 function neighbors(d,proto){
   const edges=[];
   for(const {i} of connected(d)){
     const area=domain(d,i,proto),p=d.ports[i];
     if(area===undefined||d[proto].passive.includes(p.name))continue;
     for(const [other,q] of segment(d,i)){
       if(other.t!==0||other===d||!q.ip||q.bits!==p.bits||!subnet(p,q.ip))continue;
       if(domain(other,other.ports.indexOf(q),proto)!==area||other[proto].passive.includes(q.name))continue;
       edges.push({other,area,i,via:q.ip});
     }
   }
   return edges;
 }
 function ospf(root){
   const found=[],seen=new Set(),queue=[{d:root,cost:0}];
   while(queue.length){
     queue.sort((a,b)=>a.cost-b.cost);
     const {d,cost,first}=queue.shift();
     if(seen.has(d))continue;
     seen.add(d);
     if(first)for(const r of connected(d)){
       if(domain(d,r.i,'ospf')!==first.area)continue;
       found.push({...r,code:'O',ad:110,metric:cost+(d.ports[r.i].cost||1),via:first.via,i:first.i});
     }
     for(const e of neighbors(d,'ospf')){
       if(!seen.has(e.other)&&(!first||first.area===e.area))
         queue.push({d:e.other,first:first||e,cost:cost+(d.ports[e.i].cost||1)});
     }
   }
   return found;
 }
 function rip(root){
   const routers=network().nodes.filter(d=>d.t===0&&d.rip);
   const edges=new Map(routers.map(d=>[d,neighbors(d,'rip')]));
   const tables=new Map(routers.map(d=>[d,new Map(connected(d).filter(r=>domain(d,r.i,'rip')!==undefined).map(r=>[key(r),r]))]));
   for(let round=0;round<15;round++){
     let changed=false;
     for(const [d,peers] of edges)for(const e of peers){
       for(const [prefix,r] of tables.get(e.other)){
         if(r.metric>=15||(tables.get(d).get(prefix)?.metric??16)<=r.metric+1)continue;
         tables.get(d).set(prefix,{...r,code:'R',ad:120,metric:r.metric+1,i:e.i,via:e.via});changed=true;
       }
     }
     if(!changed)break;
   }
   return [...tables.get(root).values()].filter(r=>r.code==='R');
 }
 function routes(d){
   const direct=connected(d).sort((a,b)=>b.bits-a.bits),all=[...direct];
   for(const r of d.routes||[]){
     const out=direct.find(p=>subnet(p,r.via));
     if(out)all.push({...r,i:out.i,code:'S',ad:1,metric:0});
   }
   if(d.ospf)all.push(...ospf(d));
   if(d.rip)all.push(...rip(d));
   const best=new Map();
   for(const r of all.sort((a,b)=>b.bits-a.bits||a.ad-b.ad||a.metric-b.metric))
     if(!best.has(key(r)))best.set(key(r),r);
   return [...best.values()];
 }
 function address(tokens){
   const ip=tokens.shift();
   if(ip==='any')return ['0.0.0.0','255.255.255.255'];
   if(ip==='host'){const v=tokens.shift();if(valid(v))return [v,'0.0.0.0'];return}
   if(valid(ip))return [ip,valid(tokens[0])?tokens.shift():'0.0.0.0'];
 }
 function evaluate(d,id,src,dst,reply,protocol="icmp"){
   const rule=d.acls?.[id]?.find(r=>(protocol==="icmp"||!r.line.includes(" icmp "))&&match(src,...r.src)&&match(dst,...r.dst)&&(!r.echo||r.echo===(reply?'echo-reply':'echo')));
   return {allow:rule?.action==='permit',text:rule?.line||'implicit deny'};
 }
 const findPort=(d,s)=>d.ports.find(p=>p.name.toLowerCase()===s?.replace('gigabitethernet','gi'));
 function configure(d,c,proto,port){
   const remove=c.startsWith('no '),line=c.replace(/^no /,''),a=line.split(' ');
   const error='% Invalid routing or policy command';
   if(proto&&d[proto]){
     const process=d[proto];
     if(proto==='rip'&&['version 2','no auto-summary'].includes(c))return '';
     if(a[0]==='passive-interface'){
       const p=findPort(d,a[1]);if(!p)return error;
       process.passive=process.passive.filter(n=>n!==p.name);if(!remove)process.passive.push(p.name);return '';
     }
     if(a[0]==='network'){
       if(!valid(a[1]))return error;
       const n={ip:a[1],area:0};
       if(proto==='ospf'){
         if(!valid(a[2])||a[3]!=='area'||!/^\d+$/.test(a[4]))return error;
         n.wild=a[2];n.area=+a[4];
       }else{
         if(a.length!==2)return error;
         const oct=+a[1].split('.')[0];
         n.wild=oct<128?'0.255.255.255':oct<192?'0.0.255.255':'0.0.0.255';
         n.ip=dotted(number(n.ip)&~number(n.wild));
       }
       process.nets=process.nets.filter(r=>r.ip!==n.ip||r.wild!==n.wild);
       if(!remove)process.nets.push(n);return '';
     }
   }
   if(port){
     if(line.startsWith('ip ospf cost')){
       if(remove){delete port.cost;return ''}
       if(!Number.isInteger(+a[3])||+a[3]<1||+a[3]>65535)return error;
       port.cost=+a[3];return '';
     }
     if(/^ip nat (inside|outside)$/.test(line)){port.nat=remove?'':a[2];return ''}
     if(/^ip access-group \d+ (in|out)$/.test(line)){port[a[3]]=remove?'':a[2];return ''}
   }
   if(a[0]==='access-list'){
     const id=a[1];if(!/^\d+$/.test(id)||+id<1||+id>199)return error;
     d.acls??={};
     if(remove&&a.length===2){delete d.acls[id];return ''}
     const tokens=a.slice(3),extended=+id>=100;
     if(!['permit','deny'].includes(a[2])||extended&&!['icmp','ip'].includes(tokens.shift()))return error;
     const src=address(tokens),dst=address(extended?tokens:['any']);
     const echo=a[3]==='icmp'?tokens.shift():null;
     if(!src||!dst||tokens.length||(echo&&!['echo','echo-reply'].includes(echo)))return error;
     const rules=d.acls[id]??=[];
     if(remove)d.acls[id]=rules.filter(r=>r.line!==line);
     else if(!rules.some(r=>r.line===line))rules.push({action:a[2],src,dst,echo,line});
     return '';
   }
   if(line.startsWith('ip nat inside source static ')){
     if(!valid(a[5])||!valid(a[6]))return error;
     d.statics=(d.statics||[]).filter(n=>n.local!==a[5]&&n.global!==a[6]);
     if(!remove)d.statics.push({local:a[5],global:a[6]});return '';
   }
   if(/^ip nat inside source list \d+ interface \S+ overload$/.test(line)){
     const p=findPort(d,a[7]);if(!p)return error;
     d.overload=remove?null:{id:a[5],iface:p.name};return '';
   }
 }
 function lines(d){
   const list=[];
   for(const pr of ['ospf','rip']){
     const process=d[pr];if(!process)continue;
     list.push(pr==='ospf'?'router ospf '+process.id:'router rip\n version 2\n no auto-summary');
     for(const n of process.nets)list.push(' network '+n.ip+(pr==='ospf'?' '+n.wild+' area '+n.area:''));
     for(const name of process.passive)list.push(' passive-interface '+name);
   }
   for(const rules of Object.values(d.acls||{}))for(const r of rules)list.push(r.line);
   for(const n of d.statics||[])list.push('ip nat inside source static '+n.local+' '+n.global);
   if(d.overload)list.push('ip nat inside source list '+d.overload.id+' interface '+d.overload.iface+' overload');
   return list;
 }
 function portLines(p){
   return [p.cost&&'ip ospf cost '+p.cost,p.nat&&'ip nat '+p.nat,p.in&&'ip access-group '+p.in+' in',p.out&&'ip access-group '+p.out+' out'].filter(Boolean).map(s=>'\n '+s).join('');
 }
 function show(d,c){
   if(c==='show access-lists'||c==='show ip access-lists')return lines(d).filter(s=>s.startsWith('access-list')).join('\n')||'No ACLs';
   if(c==='show ip protocols')return ['ospf','rip'].filter(k=>d[k]).map(k=>k==='ospf'?'OSPF '+d.ospf.id:'RIPv2').join('\n')||'No dynamic routing';
   if(c==='show ip ospf neighbor')return neighbors(d,'ospf').map(e=>e.other.name+'  FULL  '+e.via+'  '+d.ports[e.i].name).join('\n')||'No OSPF neighbors';
   if(c==='show ip nat translations')return [...(d.statics||[]).map(n=>n.local+' → '+n.global+' (static)'),...(d.lastNat?[d.lastNat]:[])].join('\n')||'No translations';
   if(/^show ip route( ospf| rip| static)?$/.test(c)){
     const filter={ospf:'O',rip:'R',static:'S'}[c.split(' ')[3]];
     return routes(d).filter(r=>!filter||filter===r.code).map(r=>r.code+' '+key(r)+(r.via?' ['+r.ad+'/'+r.metric+'] via '+r.via:' is directly connected')+', '+d.ports[r.i].name).join('\n')||'No active routes';
   }
 }
 return {routes,evaluate,configure,show,lines,portLines};
}

