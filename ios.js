/* IOS command grammar. It drives abbreviations, Tab completion, ? help and the command guide.
   Each line: modes, devices, syntax, help.
   Modes: u user, e privileged, c config, i interface, v vlan, o router, d dhcp, a acl.
   Devices: r router, firewall and Wi-Fi router; s switch; p PC, laptop and server. */
const iosGrammar=`
u|rs|enable|Enter privileged EXEC mode
e|rs|disable|Return to user mode
e|rs|configure terminal|Enter global configuration mode
ue|rs|exit|Leave the current mode
ue|rs|show version|Device model, name and interface count
ue|rs|show clock|Current time
ue|rs|show history|Commands entered in this session
ue|rs|show running-config|Current configuration
ue|rs|show running-config interface <port>|Configuration of one interface
ue|rs|show startup-config|Configuration saved with write memory
ue|rs|show interfaces|Every interface, its state and neighbor
ue|rs|show interfaces <port>|Details for one interface
ue|rs|show interfaces description|Interface state and description
ue|rs|show ip interface brief|One line per interface
ue|rs|show cdp neighbors|Directly connected network devices
ue|rs|show cdp neighbors detail|Neighbors with addresses and platform
ue|s|show vlan|VLANs and their access ports
ue|s|show vlan brief|VLANs and their access ports
ue|s|show interfaces status|Port, VLAN and link state
ue|s|show interfaces trunk|Trunk ports and allowed VLANs
ue|s|show interfaces switchport|Access and trunk settings per port
ue|s|show mac address-table|Addresses learned on each port
ue|r|show arp|IPv4 to MAC address mappings
ue|r|show ip arp|IPv4 to MAC address mappings
ue|r|show ip route|Routing table
ue|r|show ip route connected|Connected routes
ue|r|show ip route static|Static routes
ue|r|show ip route ospf|OSPF routes
ue|r|show ip route rip|RIP routes
ue|r|show ip protocols|Active routing protocols and networks
ue|r|show ip ospf neighbor|OSPF adjacencies
ue|r|show ip ospf interface|OSPF area and cost per interface
ue|r|show access-lists|All access lists
ue|r|show ip access-lists|All access lists
ue|r|show ip nat translations|Static and most recent translations
ue|r|show ip dhcp binding|Leased addresses
ue|r|show ip dhcp pool|DHCP pools
ue|r|ping <ip>|Send five echo requests
ue|r|traceroute <ip>|List each router on the path
e|rs|write|Save the running configuration
e|rs|write memory|Save the running configuration
e|rs|copy running-config startup-config|Save the running configuration
e|rs|erase startup-config|Delete the saved configuration
e|r|clear ip nat translation *|Clear the last dynamic translation
c|rs|hostname <name>|Rename the device
c|rs|banner motd <text...>|Message shown when a session opens, such as #Keep out#
c|rs|interface <port>|Configure an interface. Routers also accept loopback0 and gi0/0.10
c|rs|interface <port> <number>|Configure an interface
c|rs|interface range <ports...>|Configure several interfaces, such as fa0/1-4
c|s|vlan <id>|Create or select a VLAN. Prefix with no to delete it
c|r|ip route <network> <mask> <next-hop>|Add a static route. Use 0.0.0.0 0.0.0.0 for a default route
c|r|router ospf <process>|Configure OSPF
c|r|router rip|Configure RIP version 2
c|r|access-list <number> <rule...>|Numbered ACL. 1-99 match the source, 100-199 match both ends
c|r|ip access-list standard <name>|Named ACL that matches the source
c|r|ip access-list extended <name>|Named ACL that matches protocol, source, destination and port
c|r|ip nat inside source static <local> <global>|Map one inside address
c|r|ip nat inside source list <acl> interface <port> overload|Share the uplink address (PAT)
c|r|ip dhcp pool <name>|Configure a DHCP pool
c|r|ip dhcp excluded-address <first>|Reserve one address
c|r|ip dhcp excluded-address <first> <last>|Reserve a range of addresses
civoda|rs|exit|Go back one level
civoda|rs|end|Return to privileged EXEC
i|rs|description <text...>|Label the interface
i|rs|shutdown|Disable the interface. Use no shutdown to enable it
i|r|ip address <ip> <mask>|Set the IPv4 address
i|r|encapsulation dot1q <vlan>|Tag a subinterface, such as gi0/0.10, with a VLAN
i|r|ip access-group <acl> in|Filter packets entering the interface
i|r|ip access-group <acl> out|Filter packets leaving the interface
i|r|ip nat inside|Mark the private side
i|r|ip nat outside|Mark the public side
i|r|ip ospf cost <cost>|Set the OSPF cost
i|s|switchport mode access|Carry one VLAN, untagged
i|s|switchport mode trunk|Carry several VLANs, tagged
i|s|switchport access vlan <id>|Assign the access VLAN
i|s|switchport trunk allowed vlan <list>|Limit VLANs on a trunk, such as 10,20 or all
i|s|switchport trunk allowed vlan add <list>|Allow more VLANs
i|s|switchport trunk allowed vlan remove <list>|Block VLANs
v|s|name <name>|Name the VLAN
o|r|network <network> <wildcard> area <area>|Run OSPF on matching interfaces
o|r|network <network>|Run RIP on a major network
o|r|router-id <ip>|Set the OSPF router ID
o|r|default-information originate|Advertise the default route through OSPF
o|r|passive-interface <port>|Advertise the subnet without forming neighbors
o|r|passive-interface default|Make every interface passive
o|r|version 2|Use RIP version 2
o|r|auto-summary|RIP summarization. Only no auto-summary is supported
d|r|network <network> <mask>|Subnet to lease from
d|r|default-router <ip>|Gateway given to clients
d|r|dns-server <ip>|DNS server given to clients
a|r|permit <rule...>|Allow matching traffic, such as tcp any host 10.2.0.10 eq 80
a|r|deny <rule...>|Block matching traffic
u|p|ipconfig|Address, gateway and DNS server
u|p|ipconfig /all|Adds the MAC address
u|p|ipconfig /renew|Request an address through DHCP
u|p|ipconfig /release|Drop the leased address
u|p|ipconfig <ip/prefix> <gateway>|Set a static address
u|p|ping <ip>|Test reachability
u|p|tracert <ip>|List each router on the path
u|p|arp -a|IPv4 to MAC address mappings
u|p|nslookup <name>|Look up a hostname
u|p|http <name>|Load a page by hostname or address
`.trim().split('\n').map(line=>{
 const [modes,kinds,text,help]=line.split('|');
 return {modes,kinds,text,help,words:text.split(' ')};
});
const iosTopics={show:'Display device information',ip:'IPv4 settings',configure:'Enter configuration mode',copy:'Copy a configuration',clear:'Reset learned state',erase:'Delete a saved configuration',router:'Configure a routing protocol',switchport:'Switch port settings',interface:'Select an interface',ipconfig:'Address settings',dhcp:'DHCP server',nat:'Address translation',ospf:'OSPF routing',mac:'Learned MAC addresses',cdp:'Neighbor discovery',brief:'Short summary',trunk:'Trunk settings',access:'Access port settings',allowed:'VLANs allowed on the trunk',inside:'Private side',source:'Which addresses to translate',network:'Subnet to include',banner:'Session messages',encapsulation:'VLAN tagging','access-list':'Named access list','default-information':'Default route advertisement',write:'Save the configuration'};
const ios={
 // Interface commands fall back to global configuration, as on real devices.
 scopes(level,kind){
   const mode={'':'u',exec:'e',config:'c',port:'i',vlan:'v',router:'o',dhcp:'d',acl:'a'}[level];
   const pick=m=>iosGrammar.filter(g=>g.modes.includes(m)&&g.kinds.includes(kind));
   return 'ivoda'.includes(mode)?[pick(mode),pick('c')]:[pick(mode)];
 },
 walk(lines,tokens){
   const out=[];
   for(const [k,token] of tokens.entries()){
     if(lines.some(g=>g.words[k-1]?.endsWith('...>')||g.words.at(-1).endsWith('...>')&&k>=g.words.length)){out.push(token);continue}
     const t=token.toLowerCase(),literal=[...new Set(lines.map(g=>g.words[k]).filter(w=>w&&!w.startsWith('<')&&w.startsWith(t)))];
     if(literal.length>1&&!literal.includes(t))return {ambiguous:true};
     if(literal.length){
       const word=literal.includes(t)?t:literal[0];
       lines=lines.filter(g=>g.words[k]===word);out.push(word);
     }else{
       lines=lines.filter(g=>g.words[k]?.startsWith('<'));
       if(!lines.length)return {};
       out.push(token);
     }
   }
   return {lines,out,done:lines.some(g=>g.words.length<=tokens.length)};
 },
 // Returns the full command, or an error for ambiguous and incomplete input. Unknown text passes through.
 expand(raw,level,kind){
   const tokens=raw.trim().split(/\s+/),first=tokens[0].toLowerCase();
   if(kind==='p')return {text:tokens.join(' ')};
   if(first==='do'&&level&&level!=='exec'){
     const inner=this.expand(tokens.slice(1).join(' '),'exec',kind);
     return inner.error?inner:{text:'do '+inner.text};
   }
   const no=first==='no'&&tokens.length>1,words=no?tokens.slice(1):tokens;
   let failure;
   for(const lines of this.scopes(level,kind)){
     const r=this.walk(lines,words);
     if(r.done)return {text:(no?'no ':'')+r.out.join(' ')};
     failure??=r.ambiguous?'% Ambiguous command: "'+raw+'"':r.lines&&!no?'% Incomplete command.':undefined;
   }
   return failure?{error:failure}:{text:tokens.join(' ')};
 },
 // Splits typed text into finished words and the word being typed, honoring do and no.
 context(typed,level,kind){
   const words=typed.replace(/^\s+/,'').split(/\s+/),partial=words.pop().toLowerCase();
   if(words[0]?.toLowerCase()==='do'){words.shift();level='exec'}
   if(words[0]?.toLowerCase()==='no')words.shift();
   const options=[];
   for(const lines of this.scopes(level,kind)){
     const r=this.walk(lines,words);
     if(r.lines)options.push(...r.lines.filter(g=>g.words.length>=words.length).map(g=>({word:g.words[words.length]||'<cr>',line:g,last:g.words.length<=words.length+1})));
     if(!words.length||options.length)break;
   }
   return {partial,options:options.filter(o=>!partial||o.word.startsWith(partial))};
 },
 help(typed,level,kind){
   const rows=new Map();
   for(const o of this.context(typed,level,kind).options)
     if(!rows.has(o.word)||o.last)rows.set(o.word,o.last?o.line.help:iosTopics[o.word]||'');
   const width=Math.max(...[...rows.keys()].map(w=>w.length));
   return [...rows].sort().map(([w,h])=>('  '+w.padEnd(width+2)+h).trimEnd()).join('\n')||'% Unrecognized command';
 },
 complete(typed,level,kind){
   const {partial,options}=this.context(typed,level,kind);
   const words=[...new Set(options.map(o=>o.word).filter(w=>!/^[<*]/.test(w)))];
   if(!partial||words.length!==1)return;
   return typed.slice(0,typed.length-partial.length)+words[0]+' ';
 },
 // show ... | include, exclude, begin, section
 filter(output,pipe){
   const [verb,...rest]=pipe.trim().split(/\s+/),text=rest.join(' ').toLowerCase(),lines=output.split('\n');
   const has=l=>l.toLowerCase().includes(text);
   const mode=['include','exclude','begin','section'].find(v=>verb&&v.startsWith(verb.toLowerCase()));
   if(!mode||!text)return '% Use | include, exclude, begin or section, followed by text';
   if(mode==='include')return lines.filter(has).join('\n');
   if(mode==='exclude')return lines.filter(l=>!has(l)).join('\n');
   if(mode==='begin'){const at=lines.findIndex(has);return at<0?'':lines.slice(at).join('\n')}
   return output.split(/\n(?=\S)/).filter(block=>has(block.split('\n')[0])).join('\n');
 }
};
const portKey=text=>text.toLowerCase().replace(/\s/g,'').replace(/^(gigabitethernet|gig|g)(?=\d)/,'gi').replace(/^(fastethernet|fas|f)(?=\d)/,'fa').replace(/^(loopback|loop)(?=\d)/,'lo');
// Returns the port, or the normalized name when the device has no such port.
const portNamed=(d,text='')=>{
 const name=portKey(text);
 return d.ports.find(p=>p.name.toLowerCase()===name)||name;
};
const vlanList=text=>{
 const ids=new Set();
 for(const part of text.split(',')){
   const m=/^(\d+)(?:-(\d+))?$/.exec(part),a=+m?.[1],b=+(m?.[2]||a);
   if(!m||a<1||b>4094||a>b)return;
   for(let v=a;v<=b;v++)ids.add(v);
 }
 return [...ids].sort((a,b)=>a-b);
};
const vlanText=ids=>ids?ids.reduce((runs,v)=>{const r=runs.at(-1);if(r&&r[1]===v-1)r[1]=v;else runs.push([v,v]);return runs},[]).map(([a,b])=>a===b?a:a+'-'+b).join(',')||'none':'1-4094';
const columns=(head,rows)=>{
 const all=[head,...rows],width=head.map((_,i)=>Math.max(...all.map(r=>String(r[i]??'').length)));
 return all.map(r=>r.map((v,i)=>String(v??'').padEnd(width[i])).join('  ').trimEnd()).join('\n');
};
// Show commands that read the simulated topology.
function iosShow({network,segment,linkAt,active,peer,node,types}){
 const hex=n=>n.toString(16).padStart(4,'0');
 const mac=(d,i)=>'0200.'+hex(d.id)+'.'+hex(i);
 const state=(d,p,i)=>!p.up?'administratively down':active(d,i)?'up':'down';
 function arp(d){
   return d.ports.flatMap((p,i)=>!p.ip||!active(d,i)?[]:[[p.ip,mac(d,i),p.name],
     ...segment(d,i).filter(([,q])=>q.ip).map(([b,q])=>[q.ip,mac(b,b.ports.indexOf(q)),p.name])]);
 }
 function cdp(d){
   return d.ports.flatMap((p,i)=>{
     const l=linkAt(d,i);if(!l||!active(d,i))return [];
     const [id,k]=peer(l,d),b=node(id);
     return b.t===2?[]:[{b,local:p.name,remote:b.ports[k]}];
   });
 }
 function learned(sw){
   const rows=new Map();
   for(const d of network().nodes.filter(n=>n.t!==1))d.ports.forEach((p,i)=>{
     for(const [,,hops] of segment(d,i)){
       const hop=hops.find(h=>h.to===sw);if(!hop)continue;
       const entry=hops[0].to.ports.find(q=>q.name===hops[0].in);
       rows.set(mac(d,i)+hop.in,[p.parent===undefined?entry.v:p.v,mac(d,i),'DYNAMIC',hop.in]);
     }
   });
   return [...rows.values()].sort((a,b)=>a[0]-b[0]);
 }
 function detail(d,p){
   const i=d.ports.indexOf(p),l=linkAt(d,i);
   return [p.name+' is '+state(d,p,i),p.desc&&'  Description: '+p.desc,'  Hardware address is '+mac(d,i),
     p.ip&&'  Internet address is '+p.ip+'/'+p.bits,p.parent!==undefined&&'  Encapsulation 802.1Q, VLAN '+(p.v||'not set'),
     d.t===1&&'  Switchport: '+(p.trunk?'trunk, VLANs '+vlanText(p.allowed):'access, VLAN '+p.v),
     l&&'  Connected to '+node(peer(l,d)[0]).name].filter(Boolean).join('\n');
 }
 return {arp,mac,show(d,c,history){
   const sw=d.t===1;
   if(c==='show version')return 'SubnetLab simulator, IOS-style command line\n'+d.name+' is a '+types[d.model??d.t]+' with '+d.ports.length+' interfaces';
   if(c==='show clock')return new Date().toString();
   if(c==='show history')return history.map(h=>'  '+h).join('\n');
   if(c==='show cdp neighbors')return cdp(d).length?columns(['Device ID','Local port','Platform','Port ID'],cdp(d).map(n=>[n.b.name,n.local,types[n.b.model??n.b.t],n.remote.name])):'No CDP neighbors';
   if(c==='show cdp neighbors detail')return cdp(d).map(n=>'Device ID: '+n.b.name+'\n  IP address: '+(n.remote.ip||'none')+'\n  Platform: '+types[n.b.model??n.b.t]+'\n  Interface: '+n.local+',  Port ID: '+n.remote.name).join('\n')||'No CDP neighbors';
   if(c==='show interfaces description')return columns(['Interface','Status','Description'],d.ports.map((p,i)=>[p.name,state(d,p,i),p.desc]));
   if(sw&&c==='show interfaces status')return columns(['Port','Name','Status','Vlan'],d.ports.map((p,i)=>[p.name,p.desc,!p.up?'disabled':active(d,i)?'connected':'notconnect',p.trunk?'trunk':p.v]));
   if(sw&&c==='show interfaces trunk'){const t=d.ports.filter(p=>p.trunk);return t.length?columns(['Port','Encapsulation','Allowed VLANs'],t.map(p=>[p.name,'802.1q',vlanText(p.allowed)])):'No trunks'}
   if(sw&&c==='show interfaces switchport')return columns(['Port','Mode','Access VLAN','Trunk VLANs'],d.ports.map(p=>[p.name,p.trunk?'trunk':'access',p.v,vlanText(p.allowed)]));
   if(sw&&c==='show mac address-table'){const r=learned(d);return r.length?columns(['Vlan','Mac Address','Type','Ports'],r):'No addresses learned'}
   if(!sw&&['show arp','show ip arp'].includes(c)){const r=arp(d);return r.length?columns(['Address','Hardware Addr','Interface'],r):'No ARP entries'}
   if(c.startsWith('show interfaces ')){const p=portNamed(d,c.slice(16));return p.name?detail(d,p):'% Unknown interface'}
 }};
}
if(typeof module!=='undefined')module.exports={ios,iosGrammar,vlanList,vlanText,portNamed};
