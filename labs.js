// Guided labs. Each one is a starting network plus goals. A goal has a check and the
// commands that reach it: hint() returns the device id, then the lines to type there.
const labs=(()=>{
const [R1,SW1,PC1,PC2,PC3]=[1,2,3,4,5];
// R1 over SW1 over three PCs, on ports Gi0/0, Gi0/1 and Fa0/1-3.
function officeLan(world){
 const {nodes,links}=world.network();
 const router=world.add(0,450,50),sw=world.add(1,450,190);
 router.ports[0].ip='192.168.10.1';
 sw.ports.push({...sw.ports[0],name:'Gi0/1'});
 links.push([[router.id,0],[sw.id,sw.ports.length-1]]);
 ['192.168.10.11','192.168.10.12','192.168.20.13'].forEach((ip,i)=>{
 const pc=world.add(2,170+i*280,340);
 pc.ports[0].ip=ip;pc.gateway=ip.replace(/\d+$/,'1');
 links.push([[sw.id,i],[pc.id,0]]);
 });
 return nodes;
}
const access=(n,vlan)=>['interface fa0/'+n,'switchport mode access','switchport access vlan '+vlan,'no shutdown'];
const teams={1:'default',10:'Engineering',20:'Sales'};
const assign=(sw,ports)=>{for(const [name,v] of ports)sw.ports.find(p=>p.name===name).v=v};
// Commands that give one VLAN its gateway on a subinterface of R1.
const gateway=(k,v)=>[R1,...(k.port(R1,'Gi0/0').up?[]:['interface gi0/0','no shutdown']),'interface gi0/0.'+v,'encapsulation dot1q '+v,'ip address 192.168.'+v+'.1 255.255.255.0','no shutdown'];
return [{
 menu:'Lab 1: Switching',title:'VLAN segmentation',next:'Start troubleshooting',
 brief:'Separate the Engineering and Sales teams into two VLANs on SW1.',
 build:officeLan,
 goals:[
 {text:'Create VLAN 10 for Engineering',done:k=>k.hasVlan(SW1,10),hint:()=>[SW1,'vlan 10','name Engineering']},
 {text:'Create VLAN 20 for Sales',done:k=>k.hasVlan(SW1,20),hint:()=>[SW1,'vlan 20','name Sales']},
 {text:'Assign Fa0/1 and Fa0/2 to VLAN 10',done:k=>k.inVlan(SW1,'Fa0/1',10)&&k.inVlan(SW1,'Fa0/2',10),hint:()=>[SW1,...access(1,10),...access(2,10)]},
 {text:'Assign Fa0/3 to VLAN 20',done:k=>k.inVlan(SW1,'Fa0/3',20),hint:()=>[SW1,...access(3,20)]}
 ]
},{
 menu:'Lab 2: Troubleshooting',title:'Restore connectivity',next:'Start inter-VLAN routing',
 brief:'Find the disabled links and misplaced port. Restore Engineering access to R1 while keeping Sales isolated.',
 build(world){
 const [router,sw]=officeLan(world);
 sw.vlans={...teams};assign(sw,[['Gi0/1',10],['Fa0/1',10],['Fa0/2',20],['Fa0/3',20]]);
 router.ports[0].up=sw.ports[0].up=false;
 },
 goals:[
 {text:'Bring the R1 uplink online',done:k=>k.inVlan(SW1,'Gi0/1',10),
 hint:k=>k.port(R1,'Gi0/0').up?[SW1,'interface gi0/1','no shutdown','switchport access vlan 10']:[R1,'interface gi0/0','no shutdown']},
 {text:'Enable switch port Fa0/1',done:k=>k.up(SW1,'Fa0/1'),hint:()=>[SW1,'interface fa0/1','no shutdown']},
 {text:'Move Fa0/2 back to VLAN 10',done:k=>k.inVlan(SW1,'Fa0/2',10),hint:()=>[SW1,...access(2,10)]},
 {text:'Restore connectivity between PC1 and PC2',done:k=>k.pings(PC1,PC2)&&k.pings(R1,PC1)&&!k.pings(PC1,PC3),hint:()=>[SW1,...access(1,10),...access(3,20)]}
 ]
},{
 menu:'Lab 3: Inter-VLAN routing',title:'Router on a stick',
 brief:'Engineering and Sales sit in separate VLANs and cannot reach each other. Route between them over the single cable from SW1 to R1.',
 build(world){
 const [router,sw]=officeLan(world);
 sw.vlans={...teams};assign(sw,[['Fa0/1',10],['Fa0/2',10],['Fa0/3',20]]);
 router.ports[0].ip='';
 },
 goals:[
 {text:'Make SW1 Gi0/1 a trunk for both VLANs',done:k=>k.trunk(SW1,'Gi0/1',[10,20]),
 hint:k=>[SW1,'interface gi0/1','switchport mode trunk',...(k.port(SW1,'Gi0/1').allowed?['switchport trunk allowed vlan all']:[]),'no shutdown']},
 {text:'Give VLAN 10 the gateway 192.168.10.1 on R1',done:k=>k.gateway(R1,10,'192.168.10.1'),hint:k=>gateway(k,10)},
 {text:'Give VLAN 20 the gateway 192.168.20.1 on R1',done:k=>k.gateway(R1,20,'192.168.20.1'),hint:k=>gateway(k,20)},
 {text:'Reach PC3 from PC1 and PC2',done:k=>k.pings(PC1,PC3)&&k.pings(PC2,PC3),hint:()=>[SW1,...access(1,10),...access(2,10),...access(3,20)]}
 ]
}];
})();
// What a goal can ask about the network.
function labKit({node,active,engine}){
 const port=(id,name)=>node(id).ports.find(p=>p.name===name);
 const up=(id,name)=>active(node(id),node(id).ports.indexOf(port(id,name)));
 const hasVlan=(id,v)=>!!node(id).vlans[v];
 return {port,up,hasVlan,
 inVlan(id,name,v){const p=port(id,name);return !p.trunk&&p.v===v&&hasVlan(id,v)&&up(id,name)},
 trunk(id,name,vlans){const p=port(id,name);return p.up&&p.trunk&&vlans.every(v=>hasVlan(id,v)&&(!p.allowed||p.allowed.includes(v)))},
 // A subinterface tagged with the VLAN holds the address.
 gateway:(id,v,ip)=>node(id).ports.some((p,i)=>p.parent!==undefined&&p.v===v&&p.ip===ip&&p.bits===24&&active(node(id),i)),
 pings(a,b){const ip=node(b).ports.find(p=>p.ip)?.ip;return !!ip&&!engine.trace(node(a),ip).error}};
}
