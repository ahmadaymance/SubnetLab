// The simulated network and its device consoles. No page access, so Node can run it too.
const types=['Router','Switch','PC','Server','Firewall','Wi-Fi router','Laptop'];
const blankNetwork=name=>({name,nodes:[],links:[],id:0});
const valid=s=>typeof s==='string'&&/^(\d{1,3}\.){3}\d{1,3}$/.test(s)&&s.split('.').every(x=>+x<=255);
function cidr(s){
 const [ip,b='24',extra]=s.split('/');
 if(valid(ip)&&extra===undefined&&/^\d{1,2}$/.test(b)&&+b<=32)return {ip,bits:+b};
}
const number=ip=>ip.split('.').reduce((a,v)=>256*a+Number(v),0);
const subnet=(p,ip)=>Math.floor(number(p.ip)/2**(32-p.bits))===Math.floor(number(ip)/2**(32-p.bits));
// network() returns the open network: {nodes,links}, where a link is two [device id, port index] ends.
function simulator(network){
const node=id=>network().nodes.find(d=>d.id===id);
const linkAt=(d,i)=>network().links.find(l=>l.some(([id,p])=>id===d.id&&p===i));
const peer=(l,d)=>l.find(([id])=>id!==d.id);
const live=l=>l&&l.every(([id,i])=>node(id).ports[i].up);
// Loopbacks and subinterfaces have no cable of their own.
const virtual=p=>!!p.loop||p.parent!==undefined;
const active=(d,i)=>{const p=d.ports[i];return p.up&&(!!p.loop||!!live(linkAt(d,p.parent??i)))};
const radio=(d,i)=>d.model===5&&i===0;
const wireless=l=>l.some(([id,i])=>radio(node(id),i));
const free=d=>d.ports.findIndex((p,i)=>!virtual(p)&&!radio(d,i)&&!linkAt(d,i));
// Devices without a working link show dark screens and lights.
const idle=d=>!(d.model===5&&d.ports[0].up)&&!d.ports.some((_,i)=>active(d,i));
function add(model,x,y){
 const t=[0,1,2,2,0,0,2][model];
 const id=++network().id,prefix=['R','SW','PC','SRV','FW','WLAN','LT'][model];let n=1;
 while(network().nodes.some(d=>d.name.toUpperCase()===prefix+n))n++;
 const d={id,t,x,y,name:prefix+n,vlans:{1:'default'},ports:Array.from({length:[4,12,1][t]},(_,i)=>({name:['Gi0/'+i,'Fa0/'+(i+1),'Eth0'][t],v:1,up:true,ip:'',bits:24,desc:'',trunk:false}))};
  d.model=model;
 if(model===3)Object.assign(d,{serveDNS:true,http:true,records:[],page:'Welcome to SubnetLab.'});
 if(model===4)d.policy={icmp:true,dns:true,http:true};
 if(model===5){
   d.ports[0].name='WiFi0';d.ssid='SubnetLab-'+d.name;
   const prefix='192.168.'+(100+n%100)+'.';
   d.ports[0].ip=prefix+'1';d.pools=[{name:'WiFi',ip:prefix+'0',bits:24,gateway:prefix+'1'}];
 }
 network().nodes.push(d);return d
}
// Walk only simulated Ethernet links, preserving VLAN tags over trunks.
function segment(d,i){
 const found=[],seen=new Set();
 function visit(a,k,tag,trail){
 const links=radio(a,k)?network().links.filter(l=>l.some(([id,i])=>id===a.id&&i===k)):[linkAt(a,k)];
 for(const l of links){if(live(l))cross(a,k,tag,trail,l)}
 }
 function cross(a,k,tag,trail,l){
 const [id,j]=peer(l,a),b=node(id),p=b.ports[j],carries=(q,v)=>!q.allowed||q.allowed.includes(v);
 const hops=[...trail,{from:a,to:b,out:a.ports[k].name,in:p.name,link:l}];
 if(b.t!==1){
   if(tag===null)found.push([b,p,hops]);
   else{const sub=b.ports.find(q=>q.parent===j&&q.v===tag&&q.up);if(sub)found.push([b,sub,hops])}
   if(radio(b,j))for(const other of network().links){
     if(other!==l&&other.some(([id,i])=>id===b.id&&i===0)&&live(other))cross(b,0,null,hops,other);
   }
   return
 }
 if(p.trunk!==(tag!==null))return;
 const v=tag??p.v,key=id+':'+v;
 if(!b.vlans[v]||p.trunk&&!carries(p,v)||seen.has(key))return;seen.add(key);
 b.ports.forEach((q,h)=>{if(h!==j&&(q.trunk?carries(q,v):q.v===v))visit(b,h,q.trunk?v:null,hops)});
 }
 const from=d.ports[i];
 if(from.parent===undefined)visit(d,i,null,[]);else if(from.v&&from.up)visit(d,from.parent,from.v,[]);
 return found;
}
const engine=networkEngine({network,segment,active,valid,number,subnet});
const device=iosShow({network,segment,linkAt,active,peer,node,types});
return {network,node,linkAt,peer,live,virtual,active,radio,wireless,free,idle,add,engine,device};
}
// One console session. It keeps its mode, selected port and history between commands.
function deviceConsole({network,node,linkAt,peer,active,virtual,engine,device}){
let current=null,level='',port=null,range=[],vlan,pool,protocol,aclName,path=null,history=[];
const kind=d=>d.t===2?'p':d.t===1?'s':'r';
function run(typed){
 const [text,...pipe]=typed.split('|');
 if(text.trimEnd().endsWith('?'))return ios.help(text.trimEnd().slice(0,-1),level,kind(current));
 const full=ios.expand(text,level,kind(current));
 if(full.error)return full.error;
 if(pipe.length&&!/^(do )?show /i.test(full.text))return '% Filters work with show commands only';
 let output;
 if(level==='port'&&range.length){
 const ports=range;
 for(const p of ports){port=p;output=execute(full.text);if(output||level!=='port'||range!==ports)break}
 }else output=execute(full.text);
 return pipe.length?ios.filter(output||'',pipe.join('|')):output;
}
function execute(raw){
 const d=current,sw=d.t===1,pc=d.t===2,c=raw.toLowerCase().replace(/\s+/g,' '),args=raw.trim().split(/\s+/);
 const error='% Invalid command for this device or mode. Type ?';
 const config=['router','dhcp','port','config','vlan','acl'].includes(level);
 if(!sw&&/^(traceroute|tracert) /.test(c)&&valid(args[1])){
 const trace=engine.trace(d,args[1]);path=trace;
 const hops=trace.events.filter(h=>h.kind==='Echo request'&&h.to.t!==1);
 return ['Tracing the route to '+args[1]].concat(hops.map((h,i)=>'  '+(i+1)+'  '+h.via+'  '+h.to.name)).concat(trace.error?['% '+trace.error]:[]).join('\n');
 }
 if(!sw&&c.startsWith('ping ')&&valid(args[1])){
 const result=engine.trace(d,args[1]);path=result;
 for(const h of result.events)if(h.kind==='NAT outbound')h.from.lastNat=h.detail+' (last ICMP)';
 if(pc)return result.error?'% '+result.error:'Reply from '+args[1]+': bytes=32';
 return 'Sending 5, 100-byte ICMP Echos to '+args[1]+'\n'+(result.error?'.....':'!!!!!')+'\nSuccess rate is '+(result.error?'0 percent (0/5)\n% '+result.error:'100 percent (5/5)');
 }
 if(pc){
 if(['nslookup','http'].includes(c.split(' ')[0])&&args[1]){
   const result=applicationTrace(engine,d,c.startsWith('http ')?'http':'dns',args[1],valid);
   return result.error||[result.message,result.page].filter(Boolean).join('\n');
 }
 const p=d.ports[0];
 if(c==='ipconfig /renew'||c==='ip dhcp'){
 const result=engine.dhcp(d);return result.error||result.commit();
 }
 if(c==='ipconfig /release'){p.ip='';d.gateway=d.dns='';delete d.lease;return 'Address released'}
 if(c==='arp -a'){const rows=device.arp(d);return rows.length?columns(['Internet Address','Physical Address','Interface'],rows):'No ARP entries'}
 if(c==='ipconfig'||c==='ipconfig /all')return (c.endsWith('all')?'MAC: '+device.mac(d,0)+'   ':'')+'IPv4: '+(p.ip?p.ip+'/'+p.bits:'Unassigned')+'   Gateway: '+(d.gateway||'None')+'   DNS: '+(d.dns||'None');
 if(c.startsWith('ipconfig ')&&cidr(args[1])&&(!args[2]||valid(args[2]))){delete d.lease;d.dns='';Object.assign(p,cidr(args[1]));d.gateway=args[2]||'';return}
 return error
 }
 if(c==='exit'){level=({router:'config',dhcp:'config',config:'exec',port:'config',vlan:'config',acl:'config'})[level]||'';return}
 if(level==='exec'&&c==='disable'){level='';return}
 if(level&&c==='end'){level='exec';return}
 if(!level&&['en','enable'].includes(c)){level='exec';return}
 if(level==='exec'&&['conf t','configure terminal'].includes(c)){level='config';return}
 const running=()=>['hostname '+d.name,...(d.banner?['banner motd #'+d.banner+'#']:[]),...engine.lines(d),...engine.routing.lines(d),...Object.entries(d.vlans).filter(()=>sw).map(([v,n])=>'vlan '+v+'\n name '+n),...d.ports.map(p=>'interface '+p.name+(p.parent!==undefined&&p.v?'\n encapsulation dot1q '+p.v:'')+engine.routing.portLines(p)+(p.desc?'\n description '+p.desc:'')+'\n '+(sw?p.trunk?'switchport mode trunk'+(p.allowed?'\n switchport trunk allowed vlan '+vlanText(p.allowed):''):'switchport mode access\n switchport access vlan '+p.v:p.ip?'ip address '+p.ip+' '+engine.mask(p.bits):'no ip address')+'\n '+(p.up?'no shutdown':'shutdown'))].join('\n');
 if(level==='exec'&&['write','write memory','copy running-config startup-config'].includes(c)){d.startup=running();return 'Building configuration...\n[OK]'}
 if(level==='exec'&&c==='erase startup-config'){delete d.startup;return 'Startup configuration erased'}
 if(level==='exec'&&c==='clear ip nat translation *'){delete d.lastNat;return}
 if(!config||c.startsWith('do ')){
 const show=c.replace(/^do /,'').replace(/^sh /,'show ');
 if(show==='show running-config')return running();
 if(show.startsWith('show running-config interface ')){
 const p=portNamed(d,show.slice(30));
 return p.name?running().split(/\n(?=\S)/).find(b=>b.split('\n')[0]==='interface '+p.name):'% Unknown interface';
 }
 if(show==='show startup-config')return d.startup||'No startup configuration.';
 if(sw&&['show vlan','show vlan brief'].includes(show))return columns(['VLAN','Name','Ports'],Object.entries(d.vlans).map(([v,n])=>[v,n,d.ports.filter(p=>!p.trunk&&p.v===+v).map(p=>p.name).join(', ')]));
 const seen=device.show(d,show,history);if(seen!==undefined)return seen;
 if(!sw){const output=engine.show(d,show);if(output!==undefined)return output}
 if(['show interfaces','show ip interface brief'].includes(show))return columns(['Interface','IP-Address','Status','Neighbor'],d.ports.map((p,i)=>{
 const l=linkAt(d,i);return [p.name,p.ip||'unassigned',!p.up?'administratively down':active(d,i)?'up':'down',l?node(peer(l,d)[0]).name:'']}));
 return error
 }
 if(!sw){
 if(/^(no )?router (ospf \d+|rip)$/.test(c)){
   const [_,pr,id]=c.replace(/^no /,'').split(' ');
   if(pr==='ospf'&&(+id<1||+id>65535))return '% Invalid OSPF process ID';
   if(c.startsWith('no ')){delete d[pr];level='config';return}
   protocol=pr;d[pr]??={nets:[],passive:[]};if(id)d[pr].id=id;
   level='router';return
 }
 if(level==='acl'&&/^(no )?(permit|deny) /.test(c))return engine.routing.configure(d,c.replace(/^(no )?/,'$1access-list '+aclName+' '));
 const named=/^ip access-list (?:standard|extended) (\S+)$/.exec(c);
 if(named){const problem=engine.routing.configure(d,c);if(problem)return problem;aclName=named[1];level='acl';return}
 const outcome=engine.routing.configure(d,c,level==='router'?protocol:null,level==='port'?port:null);
 if(outcome!==undefined)return outcome;
 const remove=c.startsWith('no '),parts=c.replace(/^no /,'').split(' ');
 const invalid='% Check network address, mask and next hop';
 if(parts.slice(0,2).join(' ')==='ip route'){
 const r=engine.prefix(parts[2],parts[3]);
 if(!r||!valid(parts[4])||parts.length!==5||d.ports.some(p=>p.ip===parts[4]))return invalid;
 d.routes=(d.routes||[]).filter(a=>a.ip!==r.ip||a.bits!==r.bits||(remove&&a.via!==parts[4]));
 if(!remove)d.routes.push({...r,via:parts[4]});return
 }
 if(parts.slice(0,3).join(' ')==='ip dhcp excluded-address'){
 if(!valid(parts[3])||!valid(parts[4]||parts[3]))return invalid;
 const a=number(parts[3]),b=number(parts[4]||parts[3]);if(a>b)return invalid;
 d.exclusions=(d.exclusions||[]).filter(([x,y])=>x!==a||y!==b);
 if(!remove)d.exclusions.push([a,b]);return
 }
 if(/^(no )?ip dhcp pool [a-z0-9_-]+$/.test(c)){
 const name=args.at(-1);d.pools??=[];
 pool=d.pools.find(p=>p.name===name);
 if(remove){d.pools=d.pools.filter(p=>p.name!==name);level='config';return}
 if(!pool){pool={name};d.pools.push(pool)}
 level='dhcp';return
 }
 if(level==='dhcp'){
 if(parts[0]==='network'){
 const r=engine.prefix(parts[1],parts[2]);if(!r||r.bits>30)return invalid;
 Object.assign(pool,r);return
 }
 if(['default-router','dns-server'].includes(parts[0])&&valid(parts[1])){
 pool[parts[0]==='dns-server'?'dns':'gateway']=parts[1];return
 }}
 }
 if(/^hostname [a-z][a-z0-9-]{0,14}$/.test(c)){
 if(network().nodes.some(a=>a!==d&&a.name.toLowerCase()===args[1].toLowerCase()))return '% Duplicate hostname';
 d.name=args[1];return
 }
 const banner=/^banner motd (.+)$/i.exec(raw);
 if(banner){const text=banner[1].trim(),mark=text[0];d.banner=/\w/.test(mark)?text:text.slice(1).split(mark)[0].trim();return}
 if(c==='no banner motd'){delete d.banner;return}
 if(sw&&/^no vlan \d+$/.test(c)){
 if(args[2]==='1')return '% Default VLAN 1 cannot be deleted';
 delete d.vlans[args[2]];return
 }
 if(sw&&/^vlan \d+$/.test(c)&&+args[1]>0&&+args[1]<4095){vlan=+args[1];d.vlans[vlan]??='VLAN'+vlan;level='vlan';return}
 if(level==='vlan'&&/^name [\w-]+$/.test(c)){d.vlans[vlan]=args[1];return}
 const cutPort=/^no interface (.+)$/.exec(c);
 if(cutPort){
 const p=portNamed(d,cutPort[1]);
 if(!p.name||!virtual(p))return '% Only loopbacks and subinterfaces can be removed';
 d.ports.splice(d.ports.indexOf(p),1);level='config';port=null;return
 }
 if(c.startsWith('interface range ')){
 const found=[];
 for(const part of c.slice(16).replace(/\s/g,'').split(',')){
 const m=/^([a-z]+\d+\/)(\d+)(?:-(\d+))?$/.exec(part);
 for(let n=+m?.[2];m&&n<=+(m[3]||m[2]);n++){
 const p=portNamed(d,m[1]+n);if(!p.name)return '% Unknown interface '+m[1]+n;found.push(p)
 }
 if(!m)return '% Use a range such as fa0/1-4';
 }
 if(!found.length)return '% Use a range such as fa0/1-4';
 range=found;port=found[0];level='port';return
 }
 if(c.startsWith('interface ')){
 let found=portNamed(d,c.slice(10));
 if(!found.name&&!sw){
 const loop=/^lo(\d+)$/.exec(found),sub=/^(gi\d+\/\d+)\.(\d+)$/.exec(found);
 const base={ip:'',bits:24,desc:'',trunk:false,up:true};
 if(loop)found={...base,name:'Lo'+(+loop[1]),loop:true};
 else if(sub&&portNamed(d,sub[1]).name){const parent=portNamed(d,sub[1]);found={...base,name:parent.name+'.'+(+sub[2]),parent:d.ports.indexOf(parent)}}
 if(found.name&&!d.ports.some(p=>p.name===found.name))d.ports.push(found);
 }
 if(!found.name)return '% Unknown interface';
 found=d.ports.find(p=>p.name===found.name);
 range=[];port=found;level='port';return
 }
 if(level==='port'){
 if(['shut','shutdown','no shut','no shutdown'].includes(c)){port.up=c.startsWith('no');return}
 if(c.startsWith('description ')){port.desc=args.slice(1).join(' ');return}
 if(sw&&/^switchport mode (trunk|access)$/.test(c)){port.trunk=c.endsWith('trunk');return}
 if(sw&&/^switchport access vlan \d+$/.test(c)){
 if(!d.vlans[+args[3]])return '% Create VLAN first';
 port.v=+args[3];port.trunk=false;return
 }
 if(sw&&c.startsWith('switchport trunk allowed vlan ')){
 const [verb,list]=args.length>5?[args[4].toLowerCase(),args[5]]:['set',args[4].toLowerCase()];
 if(list==='all'){delete port.allowed;return}
 const ids=vlanList(list);if(!ids||!['set','add','remove'].includes(verb))return '% Use a VLAN list such as 10,20 or 10-20';
 const now=port.allowed||vlanList('1-4094');
 port.allowed=verb==='set'?ids:verb==='add'?vlanList([...now,...ids].join(',')):now.filter(v=>!ids.includes(v));
 if(port.allowed.length===4094)delete port.allowed;
 return
 }
 if(!sw&&/^encapsulation dot1q \d+$/.test(c)){
 if(port.parent===undefined)return '% Use encapsulation on a subinterface such as gi0/0.10';
 if(+args[2]<1||+args[2]>4094)return '% VLAN range is 1-4094';
 if(d.ports.some(p=>p!==port&&p.parent===port.parent&&p.v===+args[2]))return '% VLAN '+args[2]+' is already used on this interface';
 port.v=+args[2];return
 }
 if(!sw&&port.parent!==undefined&&!port.v&&c.startsWith('ip address '))return '% Set encapsulation dot1q <vlan> first';
 if(c==='no description'){port.desc='';return}
 if(!sw&&c==='no ip address'){port.ip='';return}
 if(!sw&&c.startsWith('ip address ')){
 let ip=args[2];
 if(args[3]){
 if(!valid(args[3]))return '% Invalid mask';
 const mask=number(args[3]).toString(2).padStart(32,'0');
 if(!/^1*0*$/.test(mask))return '% Invalid mask';
 ip+='/'+mask.split('0')[0].length
 }
 if(!cidr(ip))return '% Invalid address';
 Object.assign(port,cidr(ip));return
 }}
 return error
}
return {
 get device(){return current},get level(){return level},get port(){return level==='port'?port:null},
 get path(){return path},get history(){return history},
 open(d){current=d;level='';port=null;range=[]},
 configure(p){port=p;level='port';range=[]},
 forget(){history=[]},
 run(raw){history.push(raw);path=null;return run(raw)},
 complete:text=>ios.complete(text,level,kind(current)),
 prompt:()=>current?current.name+({'':'>',exec:'#',config:'(config)#',port:range.length?'(config-if-range)#':port?.parent===undefined?'(config-if)#':'(config-subif)#',acl:'(config-nacl)#',vlan:'(config-vlan)#',router:'(config-router)#',dhcp:'(dhcp-config)#'}[level]):''
};
}
