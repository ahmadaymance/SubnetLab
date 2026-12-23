(()=>{
const types=['Router','Switch','PC','Server','Firewall','Wi-Fi router','Laptop'];
const svg=(s)=>'<svg viewBox="-55 -39 110 78">'+s+'</svg>';
const icons=hardware;
const blank=name=>({name,nodes:[],links:[],id:0});
let db=load('networks')||{active:0,list:[]},net=db.list[db.active];
let range=[],aclName;
 let current,cable,connecting=false,start,drag,level='',port,vlan,history=[],pos=0;
const node=id=>net.nodes.find(d=>d.id===id);
const linkAt=(d,i)=>net.links.find(l=>l.some(([id,p])=>id===d.id&&p===i));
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
const saveNet=()=>save('networks',db);
function add(model,x,y){
 const t=[0,1,2,2,0,0,2][model];
 const id=++net.id,prefix=['R','SW','PC','SRV','FW','WLAN','LT'][model];let n=1;
 while(net.nodes.some(d=>d.name.toUpperCase()===prefix+n))n++;
 const d={id,t,x,y,name:prefix+n,vlans:{1:'default'},ports:Array.from({length:[4,12,1][t]},(_,i)=>({name:['Gi0/'+i,'Fa0/'+(i+1),'Eth0'][t],v:1,up:true,ip:'',bits:24,desc:'',trunk:false}))};
  d.model=model;
 if(model===3)Object.assign(d,{serveDNS:true,http:true,records:[],page:'Welcome to SubnetLab.'});
 if(model===4)d.policy={icmp:true,dns:true,http:true};
 if(model===5){
   d.ports[0].name='WiFi0';d.ssid='SubnetLab-'+d.name;
   const prefix='192.168.'+(100+n%100)+'.';
   d.ports[0].ip=prefix+'1';d.pools=[{name:'WiFi',ip:prefix+'0',bits:24,gateway:prefix+'1'}];
 }
 net.nodes.push(d);return d
}
function sample(){
 net=blank('Campus network');db.list.push(net);
 const r=add(0,450,53);
 for(let k=0;k<2;k++){
 const x=225+450*k,prefix='192.168.'+(k+1)*10+'.',s=add(1,x,190);
 r.pools??=[];r.pools.push({name:'LAN'+(k+1),ip:prefix+'0',bits:24,gateway:prefix+'1'});r.ports[k].ip=prefix+'1';net.links.push([[r.id,k],[s.id,0]]);
 for(let j=0;j<2;j++){
 const pc=add(2,x+(j?107:-107),338);pc.ports[0].ip=prefix+(11+j);pc.gateway=prefix+'1';
 net.links.push([[s.id,j+1],[pc.id,0]]);
 }}
}
if(!net)sample();
// A separate saved project keeps existing topologies and edits intact.
$('starter').onclick=e=>{const b=e.target.closest('[data-example]');if(b)$(b.dataset.example).click()};
$('demo').onclick=()=>example('branch');
$('allowed').onclick=()=>example('ospf');
$('blocked').onclick=()=>example('rip');
function example(kind){
 sim.close();
 let index=db.list.findIndex(n=>n.example===kind);
 if(index<0){
   net=blank({branch:'Branch offices',ospf:'OSPF · Edge translation',rip:'RIP · Traffic filter'}[kind]);net.example=kind;
   index=db.list.push(net)-1;
   const routers=[add(0,215,55),add(0,685,55)];
   net.links.push(routers.map(r=>[r.id,1]));
   routers.forEach((r,k)=>{
     const p='10.'+(k+1)+'.0.',x=r.x;
     r.ports[0].ip=p+'1';
     Object.assign(r.ports[1],{ip:'10.0.0.'+(k+1),bits:30});
     r.routes=[{ip:'10.'+(2-k)+'.0.0',bits:24,via:'10.0.0.'+(2-k)}];
     if(kind!=='branch'){
       r.routes=[];
       r[kind]={id:'1',nets:[{ip:'10.0.0.0',wild:'0.255.255.255',area:0}],passive:['Gi0/0']};
       const configure=(line,p)=>engine.routing.configure(r,line,null,p);
       if(kind==='ospf'&&k===0){
         configure('access-list 101 permit icmp 10.1.0.0 0.0.0.255 any');
         configure('ip access-group 101 in',r.ports[0]);
         configure('ip nat inside',r.ports[0]);configure('ip nat outside',r.ports[1]);
         configure('access-list 1 permit 10.1.0.0 0.0.0.255');
         configure('ip nat inside source list 1 interface gi0/1 overload');
       }
       if(kind==='rip'&&k===1){
         configure('access-list 110 deny icmp host 10.1.0.10 any echo');
         configure('access-list 110 permit ip any any');
         configure('ip access-group 110 in',r.ports[1]);
       }
     }
     r.pools=[{name:'Office'+(k+1),ip:p+'0',bits:24,gateway:p+'1'}];
     r.exclusions=[[number(p+'1'),number(p+'19')]];
     const sw=add(1,x,193),pc=add(2,x,337);
     pc.ports[0].ip=p+'10';pc.gateway=p+'1';
     net.links.push([[r.id,0],[sw.id,0]],[[sw.id,1],[pc.id,0]]);
   });
 }
 open(index);$('protocol').value='icmp';$('simulate').click();
};
function projects(){
 $('projects').replaceChildren(...db.list.map((p,i)=>new Option(p.name,i)));$('projects').value=db.active;
}
function open(i){
 resetView();
 sim.close();
 db.active=i;net=db.list[i];projects();history=[];pos=0;stopWire();select(net.nodes[0]);saveNet();powerOn();
}
$('projects').onchange=e=>open(+e.target.value);
$('new').onclick=()=>{db.list.push(blank('Network '+(db.list.length+1)));open(db.list.length-1)};
$('rename').onclick=async()=>{const name=await ask('Rename network',{value:net.name,ok:'Rename'});if(name){net.name=name.slice(0,40);projects();saveNet()}};
$('palette').innerHTML=types.map((t,i)=>`<button data-type="${i}">${svg(icons[i])}${t}</button>`).join('');
function curve(l){
 const [a,b]=l.map(([id])=>node(id)),m=(a.y+b.y)/2;
 return `M${a.x} ${a.y} C${a.x} ${m+30},${b.x} ${m-30},${b.x} ${b.y}`;
}
// Each cable end sits where the cord leaves the device and its name tag.
function tips(l){
 const [a,b]=l.map(([id])=>node(id)),m=(a.y+b.y)/2;
 const at=t=>{const u=1-t;return [u**3*a.x+3*u*u*t*a.x+3*u*t*t*b.x+t**3*b.x,u**3*a.y+3*u*u*t*(m+30)+3*u*t*t*(m-30)+t**3*b.y]};
 return [a,b].map((d,end)=>{
 let p=at(.5);
 for(let t=.5;t>0;t-=.02){const q=at(end?1-t:t);if(Math.abs(q[0]-d.x)<56&&q[1]>d.y-44&&q[1]<d.y+(d.t===2?86:70))break;p=q}
 return p;
 });
}
const spot=p=>`translate(${p.map(n=>n.toFixed(1))})`;
// Access cables take their VLAN color, and trunks are drawn thicker.
const access=l=>l.map(([id,i])=>[node(id),node(id).ports[i]]).filter(([d])=>d.t===1);
const tint=l=>vlanTint(access(l).find(([,p])=>!p.trunk&&p.v>1)?.[1].v);
function glow(d,i,on){
 const l=linkAt(d,d.ports[i].parent??i);
 $('map').querySelector('[data-link="'+net.links.indexOf(l)+'"]')?.classList.toggle('hot',on);
}
function traceable(el,d,i){
 el.onpointerenter=el.onfocus=()=>glow(d,i,true);el.onpointerleave=el.onblur=()=>glow(d,i,false);
}
function draw(){
 $('counts').textContent=net.nodes.length+' device'+(net.nodes.length===1?'':'s')+' · '+net.links.length+' link'+(net.links.length===1?'':'s');
 const placed=[];
 $('map').innerHTML=net.links.map((l,i)=>{
 const path=curve(l);
 return `<g class="${wireless(l)?'air':''}" data-link="${i}" fill="none" style="cursor:pointer"><path d="${path}" stroke="transparent" stroke-width="18"/>${cord(path,(live(l)?'':'down')+(l===cable?' held':'')+(access(l).some(([,p])=>p.trunk)?' trunk':''),tint(l))}${live(l)?'<path class="flow" d="'+path+'" pathLength="100"/>':''}${wireless(l)?'':tips(l).map((p,k)=>{
 const d=node(l[k][0]),q=d.ports[l[k][1]],left=node(l[1-k][0]).x<d.x;
 // A label that would land on another one from the same device goes below its cable.
 const low=placed.some(o=>o.d===d&&o.left===left&&Math.hypot(o.p[0]-p[0],o.p[1]-p[1])<22);placed.push({d,left,p});
 return `<g class="tip ${live(l)?'':'dark'} ${d===current||l===cable?'named':''}" transform="${spot(p)}"><circle r="4.5"/><text x="${left?-7:7}" y="${low?18:-8}" text-anchor="${left?'end':'start'}">${q.name}</text></g>`;
 }).join('')}</g>`;
 }).join('')+net.nodes.map(d=>{
 const active=start?d===start:d===current;
 return `<g class="unit ${active?'picked':''} ${idle(d)?'idle':''}" data-node="${d.id}" tabindex="0" role="button" aria-label="${d.name}" transform="translate(${d.x} ${d.y})"><rect class="ring" x="-55" y="-39" width="110" height="78" rx="6"/>
 ${icons[d.model??d.t]}
 <g transform="translate(0 43)">${nameTag(d.name,d.t===2?d.ports[0].ip||'No IP':'')}</g></g>`;
 }).join('');
 $('starter').hidden=!!net.nodes.length;
}
function serviceControls(d){
 const pane=$('inspect');
 const append=html=>pane.insertAdjacentHTML('beforeend',html);
 const bound=(id,fn)=>$(id).onclick=fn;
 if(d.t===2){
   $('pcform').querySelector('button').insertAdjacentHTML('beforebegin','<label>DNS server<input id="resolver" placeholder="192.168.1.2"></label>');
   $('resolver').value=d.dns||'';
   append('<button id="renew">Get address via DHCP</button>');
   bound('renew',()=>{
     const lease=engine.dhcp(d);
     if(lease.error)return tell(lease.error);
     const text=lease.commit();refresh();notice(text);
   });
 }
 if(d.model===3){
   append(`<div class="service"><label><input type="checkbox" id="serveDNS">DNS · UDP 53</label>
   <label>A records · one name and IP per line<textarea id="records" rows="3" placeholder="portal.lab 10.0.0.2"></textarea></label>
   <label><input type="checkbox" id="serveHTTP">HTTP · TCP 80</label>
   <label>Home page text<textarea rows="3" maxlength="2000" id="pageBody"></textarea></label>
   <button id="publish">Save services</button></div>`);
   $('serveDNS').checked=d.serveDNS;$('serveHTTP').checked=d.http;
   $('records').value=d.records.map(r=>r.name+' '+r.ip).join('\n');$('pageBody').value=d.page;
   bound('publish',()=>{
     const records=[];
     for(const line of $('records').value.trim().split('\n')){
       if(!line.trim())continue;
       const [name,ip,extra]=line.trim().toLowerCase().split(/\s+/);
       if(extra||!/^[a-z0-9][a-z0-9.-]*$/.test(name)||!valid(ip)||records.some(r=>r.name===name))return tell('Use a unique hostname and IPv4 address on each line.');
       records.push({name,ip});
     }
     Object.assign(d,{records,serveDNS:$('serveDNS').checked,http:$('serveHTTP').checked,page:$('pageBody').value});
     refresh();notice('Server settings saved');
   });
 }
 if(d.model===4){
   append('<div class="service"><h3>Firewall policy</h3><p>Allow checked protocols in both directions. Interface ACLs still apply.</p></div>');
   for(const [key,label] of Object.entries({icmp:'ICMP · Ping',dns:'DNS · UDP 53',http:'HTTP · TCP 80'})){
     append('<label class="policy"><input type="checkbox" id="allow'+key+'">'+label+'</label>');
     const input=$('allow'+key);input.checked=d.policy[key];
     input.onchange=()=>{d.policy[key]=input.checked;saveNet()};
   }
 }
 if(d.model===5){
   pane.querySelector('h3').insertAdjacentHTML('afterend',`<div class="service"><label>Network name (SSID)<input maxlength="32" id="ssid"></label>
   <label>Wireless gateway / prefix<input id="radioIp"></label>
   <label>DHCP DNS server<input id="radioDns"></label>
   <label><input type="checkbox" id="radioPool">Wi-Fi DHCP</label>
   <button id="radioSave">Apply Wi-Fi settings</button></div>`);
   const p=d.ports[0],pool=d.pools?.find(a=>a.name==='WiFi');
   $('ssid').value=d.ssid;$('radioIp').value=p.ip+'/'+p.bits;$('radioDns').value=pool?.dns||'';$('radioPool').checked=!!pool;
   bound('radioSave',()=>{
     const ssid=$('ssid').value.trim(),ip=cidr($('radioIp').value.trim()),dns=$('radioDns').value.trim();
     if(!ssid||!ip||ip.bits>30||dns&&!valid(dns))return tell('Enter an SSID, a gateway with prefix /0–30 and an optional DNS address.');
     const size=2**(32-ip.bits),base=Math.floor(number(ip.ip)/size)*size;
     if(number(ip.ip)===base||number(ip.ip)===base+size-1)return tell('Choose a usable gateway address.');
     d.ssid=ssid;Object.assign(p,ip);
     d.pools=(d.pools||[]).filter(a=>a.name!=='WiFi');
     if($('radioPool').checked)d.pools.push({name:'WiFi',ip:[24,16,8,0].map(n=>(base>>>n)&255).join('.'),bits:p.bits,gateway:p.ip,dns});
     refresh();notice('Wi-Fi saved · renew client leases');
   });
 }
 if(d.model===6){
   const l=linkAt(d,0),ap=l&&wireless(l)?node(peer(l,d)[0]):null;
   pane.querySelector('h3').insertAdjacentHTML('afterend','<div class="service"><label>Wi-Fi network<select id="ssidList"></select></label><button id="associate">Join &amp; request DHCP</button><button id="disconnect">Disconnect</button></div>');
   const routers=net.nodes.filter(n=>n.model===5&&n.ports[0].up);
   $('ssidList').replaceChildren(...routers.map(r=>new Option(r.ssid+' · '+r.name,r.id)));
   if(ap)$('ssidList').value=ap.id;
   $('associate').disabled=!routers.length;$('disconnect').hidden=!ap;
   if(!routers.length)$('associate').textContent='Add a Wi-Fi router first';
   bound('disconnect',()=>{net.links=net.links.filter(a=>a!==l);refresh()});
   bound('associate',()=>{
     if(l&&!ap)return tell('Disconnect the Ethernet cable first.');
     const r=node(+$('ssidList').value);
     net.links=net.links.filter(a=>a!==l);net.links.push([[d.id,0],[r.id,0]]);
     const lease=engine.dhcp(d);
     const message=lease.error?'Joined · set a static IP or enable DHCP':lease.commit();
     refresh();notice(message)
   });
 }
}
$('office').onclick=()=>{
 sim.close();
 let index=db.list.findIndex(n=>n.example==='wifi');
 if(index<0){
   net=blank('Wireless office');net.example='wifi';index=db.list.push(net)-1;
   const laptop=add(6,114,300),ap=add(5,304,105),fw=add(4,587,105),srv=add(3,785,300);
   net.links.push([[laptop.id,0],[ap.id,0]],[[ap.id,1],[fw.id,0]],[[fw.id,1],[srv.id,0]]);
   ap.ssid='Studio';ap.ports[1].ip='10.0.0.1';fw.ports[0].ip='10.0.0.2';
   fw.ports[1].ip='10.2.0.1';srv.ports[0].ip='10.2.0.10';srv.gateway='10.2.0.1';
   srv.records=[{name:'portal.lab',ip:srv.ports[0].ip}];srv.page='Welcome to the wireless office. Your request crossed the Wi-Fi router and firewall.';
   ap.routes=[{ip:'0.0.0.0',bits:0,via:'10.0.0.2'}];fw.routes=[{ip:ap.pools[0].ip,bits:24,via:'10.0.0.1'}];
   ap.pools[0].dns=srv.ports[0].ip;
   engine.dhcp(laptop).commit();
 }
 open(index);$('protocol').value='http';$('query').value='portal.lab';$('simulate').click();
};

function faceplate(d){
 return '<div class="faceplate">'+d.ports.map((p,i)=>{
 if(virtual(p))return '';
 const l=linkAt(d,i),state=live(l)?'on':!p.up?'off':'';
 const label=p.name+', '+(l?'connected to '+node(peer(l,d)[0]).name:p.up?'free':'shut down');
 return `<button class="jack ${state} ${l?'wired':''} ${level==='port'&&port===p?'configuring':''}" data-port="${i}" title="${label}" aria-label="Configure ${label}"><svg viewBox="0 0 28 24" aria-hidden="true">${radio(d,i)?
 '<path class="wave" d="M5 10Q14 1 23 10M9 14Q14 9 19 14"/><circle class="waveDot" cx="14" cy="18" r="2"/>':
 '<path class="socket" d="M2 2H26V17H20V22H8V17H2Z"/><path class="pins" d="M7 3v5m2.8-5v5m2.8-5v5m2.8-5v5m2.8-5v5m2.8-5v5"/><path class="plug" d="M5 6H23V15H18V20H10V15H5Z"/>'}</svg>${p.name.replace(/^\D+(\d+\/)?/,'')}</button>`;
 }).join('')+'</div>';
}
function inspect(){
 $('remove').disabled=!current&&!cable;
 if(cable&&wireless(cable)){
 $('inspect').innerHTML='<h3>Wi-Fi link</h3>'+cable.map(([id])=>row(node(id).name,types[node(id).model])).join('')+'<p>Delete this link to disconnect the laptop.</p>';return
 }
 if(cable){
 $('inspect').innerHTML='<h3>Ethernet cable</h3>'+cable.map(([id,i],end)=>{
 const device=node(id);
 const choices=device.ports.map((p,k)=>virtual(p)||radio(device,k)||k!==i&&linkAt(device,k)?'':`<option value="${k}" ${k===i?'selected':''}>${p.name}</option>`).join('');
 return `<label class="row">${device.name}<select data-end="${end}">${choices}</select></label>`;
 }).join('')+row('Link',live(cable)?'Up':'Down')+'<p>Change either endpoint to a free interface. Port settings stay with the device.</p>';
 $('inspect').querySelectorAll('select').forEach(el=>el.onchange=()=>{
 cable[el.dataset.end][1]=Number(el.value);refresh()
 });
 return
 }
 const d=current;
 if(!d){$('inspect').textContent='Select a device or cable to inspect it.';return}
 const p=d.ports[0];
 $('inspect').innerHTML=`<h3 class="${idle(d)?'idle':''}">${svg(icons[d.model??d.t])}<span>${d.name}<small>${types[d.model??d.t]}</small></span></h3>`+
 (d.t!==2?'<div class="portsTitle">Interfaces <span>'+d.ports.filter((_,i)=>active(d,i)).length+' / '+d.ports.length+' up</span></div>'+faceplate(d):'')+
 (d.t===2?`<form id="pcform" style="display:block"><label>IPv4 / prefix<input id="ipv4" value="${p.ip?p.ip+'/'+p.bits:''}" placeholder="192.168.1.10/24"></label><label>Default gateway<input id="gateway" value="${d.gateway||''}"></label><button>Apply settings</button></form>`:
 d.ports.map((p,i)=>{
 const l=linkAt(d,i);
 if(d.t===1&&!l&&!p.ip&&p.up&&i>=3&&p.v===1&&!p.trunk)return '';
 return `<button class="portRow ${level==='port'&&port===p?'configuring':''}" data-port="${i}"><strong class="${active(d,i)?'on':''}">${p.name}</strong><span>${d.t?p.trunk?'Trunk':(vlanTint(p.v)&&`<i style="background:${vlanTint(p.v)}"></i>`)+'VLAN '+p.v:p.ip||'Unassigned'}</span><span class="${live(l)?'good':''}">${l?node(peer(l,d)[0]).name:p.loop?'Loopback':p.parent!==undefined?'VLAN '+(p.v||'?'):'Free'}</span></button>`;
 }).join('')+'<p>Select an interface to configure it.</p>');
 serviceControls(d);
 if($('pcform'))$('pcform').onsubmit=e=>{
 e.preventDefault();const ip=$('ipv4').value.trim(),gw=$('gateway').value.trim();
 if((ip&&!cidr(ip))||(gw&&!valid(gw)))return tell('Check the IPv4 address, prefix and gateway.');
 const resolver=$('resolver').value.trim();
 if(resolver&&!valid(resolver))return tell('Invalid DNS server address');
 delete d.lease;d.dns=resolver;Object.assign(p,ip?cidr(ip):{ip:'',bits:24});d.gateway=gw;refresh();notice('Settings saved')
 };
 document.querySelectorAll('[data-port]').forEach(b=>traceable(b,d,b.dataset.port));
 document.querySelectorAll('[data-port]').forEach(b=>b.onclick=()=>{port=d.ports[b.dataset.port];level='port';range=[];document.querySelectorAll('[data-port]').forEach(x=>x.classList.toggle('configuring',x.dataset.port===b.dataset.port));print('Configuring '+port.name);promptLine();$('input').focus()});
}
function refresh(){sim.close();draw();inspect();promptLine();saveNet();renderRoutes()}
function renderRoutes(){
 const routers=net.nodes.filter(n=>n.t===0);
 const select=$('routeDevice'),id=+select.value;
 $('routing').hidden=!routers.length;
 select.replaceChildren(...routers.map(d=>new Option(d.name,d.id)));
 const d=routers.find(r=>r===current)||routers.find(r=>r.id===id)||routers[0];
 if(d){select.value=d.id;routeRows(d)}
}
function routeRows(d){
 const table=$('routeRows');
 const previous=new Set([...table.children].map(el=>el.textContent));
 table.replaceChildren();
 for(const r of engine.routing.routes(d)){
   const line=document.createElement('div');
   line.className='routeItem';
   const label={C:'Connected',S:'Static',O:'OSPF',R:'RIP'}[r.code];
   line.innerHTML=`<strong class="route-${r.code}">${label}</strong><span>${r.ip}/${r.bits}</span><span>${r.via||'Direct'}</span><span>${d.ports[r.i].name}</span><span>${r.ad} / ${r.metric}</span>`;
   if(!previous.has(line.textContent))line.classList.add('learned');
   traceable(line,d,r.i);table.append(line);
 }
 if(!table.children.length)table.textContent='No active routes';
}
$('routeDevice').onchange=()=>routeRows(node(+$('routeDevice').value));
function select(d,l){
 current=d;cable=l;level='';port=null;range=[];$('input').value='';
 $('output').textContent='';print(d?(d.banner?d.banner+'\n':'')+'Connected to '+d.name+'. Type ? for commands, Tab to complete.':'Select a device to start a console session.');
 refresh();
}
let noticeTimer;
function notice(s){
 clearTimeout(noticeTimer);$('notice').textContent=s;
 if(!connecting)noticeTimer=setTimeout(()=>$('notice').textContent='',3200)
}
function stopWire(){connecting=false;start=null;$('wire').classList.remove('on');notice('')}
$('wire').onclick=()=>{if(connecting)stopWire();else{connecting=true;$('wire').classList.add('on');notice('Select the first device')}draw()};
// Cables that exist when a network opens draw in after its devices land.
function powerOn(){
 if(calm())return;
 net.nodes.forEach((d,i)=>$('map').querySelector('[data-node="'+d.id+'"] .device').animate([{transform:'translateY(-22px)',opacity:0},{transform:'translateY(0)',opacity:1}],{duration:260,delay:i*45,fill:'backwards',easing:'cubic-bezier(.4,0,.9,.6)'}));
 net.links.forEach((_,i)=>plugIn(i,net.nodes.length*45+120+i*50));
}
// Replays a ping along the cables it crossed.
function showPath(result){
 if(calm())return;
 const hops=result.events.filter(h=>h.link).slice(0,40);
 hops.forEach((h,i)=>{
 const g=$('map').querySelector('[data-link="'+net.links.indexOf(h.link)+'"]');if(!g)return;
 const el=document.createElementNS('http://www.w3.org/2000/svg','path'),back=h.link[0][0]!==h.from.id;
 el.setAttribute('class','trail '+(result.error&&i===hops.length-1?'lost':'')+(h.kind==='Echo reply'?' reply':''));
 el.setAttribute('d',g.firstElementChild.getAttribute('d'));el.setAttribute('pathLength','1');g.append(el);
 el.animate(back?[{strokeDasharray:'0 1 0 0'},{strokeDasharray:'0 0 1 0'}]:[{strokeDasharray:'0 1'},{strokeDasharray:'1 1'}],{duration:170,delay:i*170,fill:'both'});
 el.animate([{opacity:1},{opacity:0}],{duration:350,delay:i*170+260,fill:'forwards'}).onfinish=()=>el.remove();
 });
}
function plugIn(i,delay=0){
 if(calm())return;
 $('map').querySelectorAll('[data-link="'+i+'"] :is(.cordShadow,.cable,.shine)').forEach(el=>{
 unroll(el,{delay});
 });
 $('map').querySelectorAll('[data-link="'+i+'"] circle').forEach(el=>el.animate([{r:14,opacity:0},{r:4.5,opacity:1}],{duration:260,delay:delay+420,fill:'backwards',easing:'ease-out'}));
}
function choose(d){
 if(!connecting)return select(d);
 if(free(d)<0)return notice('No free ports on '+d.name);
 if(!start){start=d;notice('Select another device');draw();return}
 if(start===d)return notice('Choose a different device');
 const l=[start,d].map(a=>[a.id,free(a)]);net.links.push(l);stopWire();select(null,l);plugIn(net.links.length-1);
}
$('remove').onclick=async()=>{
 if(current){if(!await ask('Remove '+current.name+'?',{text:'Its cables and configuration are deleted too.',ok:'Remove'}))return;
 net.nodes=net.nodes.filter(d=>d!==current);net.links=net.links.filter(l=>!l.some(([id])=>id===current.id))}
 else net.links=net.links.filter(l=>l!==cable);
 stopWire();select()
};
$('zoom').onclick=()=>$('board').classList.toggle('large');
document.addEventListener('keydown',e=>{if(e.key==='Escape'){stopWire();$('board').classList.remove('large');draw()}});
const coords=e=>{
 const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform($('map').getScreenCTM().inverse());
 return [Math.max(60,Math.min(840,pt.x)),Math.max(41,Math.min(357,pt.y))];
};
function place(t,xy){
 stopWire();
 if(!xy){
 for(let y=55;y<=355&&!xy;y+=140)for(let x=90;x<840;x+=145){
 if(net.nodes.every(d=>Math.abs(x-d.x)>115||Math.abs(y-d.y)>95)){xy=[x,y];break}
 }}
 const d=add(t,...(xy||[450,215]));select(d);
 if(!calm())document.querySelector('[data-node="'+d.id+'"] .device').animate([{transform:'translateY(-22px)',opacity:0},{transform:'translateY(0)',opacity:1}],{duration:260,easing:'cubic-bezier(.4,0,.9,.6)'});
}
$('palette').onpointerdown=e=>{
 const b=e.target.closest('button');if(!b||e.button)return;
 drag={t:+b.dataset.type,x:e.clientX,y:e.clientY};b.setPointerCapture(e.pointerId)
};
$('palette').onclick=e=>{if(!e.detail)place(+e.target.closest('button').dataset.type)};
$('map').onpointerdown=e=>{
 const u=e.target.closest('.unit'),l=e.target.closest('[data-link]');
 if(l&&!connecting)return select(null,net.links[l.dataset.link]);
 if(!u&&!l&&zoom>1&&!e.button){
 drag={pan:center.slice(),x:e.clientX,y:e.clientY};$('map').setPointerCapture(e.pointerId);return
 }
 if(!u||e.button)return;
 const d=node(+u.dataset.node);if(connecting)return choose(d);
 drag={d,x:e.clientX,y:e.clientY};$('map').setPointerCapture(e.pointerId)
};
$('map').onkeydown=e=>{if(['Enter',' '].includes(e.key)&&e.target.dataset.node)choose(node(+e.target.dataset.node))};
// While connecting, a loose cord follows the pointer from the first device.
$('map').addEventListener('pointermove',e=>{
 if(!connecting||!start)return;
 let loose=$('loose');
 if(!loose){loose=document.createElementNS('http://www.w3.org/2000/svg','path');loose.id='loose';$('map').prepend(loose)}
 const [x,y]=coords(e),m=(start.y+y)/2;
 loose.setAttribute('d',`M${start.x} ${start.y} C${start.x} ${m+30},${x} ${m-30},${x} ${y}`);
});
document.addEventListener('pointermove',e=>{
 if(!drag||Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<4&&!drag.moved)return;
 drag.moved=true;
 if(drag.pan){
 const scale=$('map').getScreenCTM().a;
 center=[drag.pan[0]-(e.clientX-drag.x)/scale,drag.pan[1]-(e.clientY-drag.y)/scale];viewport();return
 }
 if(drag.d){
 const d=drag.d;
 [d.x,d.y]=coords(e);
 $('map').querySelector('[data-node="'+d.id+'"]').setAttribute('transform',`translate(${d.x} ${d.y})`);
 net.links.forEach((l,i)=>{
 if(l.some(([id])=>id===d.id)){
 const path=curve(l);
 $('map').querySelectorAll('[data-link="'+i+'"] path').forEach(el=>el.setAttribute('d',path));
 const ends=tips(l);$('map').querySelectorAll('[data-link="'+i+'"] .tip').forEach((el,k)=>el.setAttribute('transform',spot(ends[k])));
 }
 });
 }
 else{
 if(!drag.ghost){drag.ghost=document.createElement('div');drag.ghost.className='ghost';drag.ghost.innerHTML=svg(icons[drag.t]);document.body.append(drag.ghost)}
 drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px'
 }
});
document.addEventListener('pointerup',e=>{
 if(!drag)return;const g=drag;drag=null;g.ghost?.remove();
 if(g.pan)return;
 if(g.d){if(g.moved)refresh();else select(g.d)}
 else if(!g.moved)place(g.t);
 else if($('map').parentElement.contains(document.elementFromPoint(e.clientX,e.clientY)))place(g.t,coords(e))
});
document.addEventListener('pointercancel',()=>{drag?.ghost?.remove();drag=null});
// Walk only simulated Ethernet links, preserving VLAN tags over trunks.
const valid=s=>typeof s==='string'&&/^(\d{1,3}\.){3}\d{1,3}$/.test(s)&&s.split('.').every(x=>+x<=255);
function cidr(s){
 const [ip,b='24',extra]=s.split('/');
 if(valid(ip)&&extra===undefined&&/^\d{1,2}$/.test(b)&&+b<=32)return {ip,bits:+b};
}
const number=ip=>ip.split('.').reduce((a,v)=>256*a+Number(v),0);
const subnet=(p,ip)=>Math.floor(number(p.ip)/2**(32-p.bits))===Math.floor(number(ip)/2**(32-p.bits));
function segment(d,i){
 const found=[],seen=new Set();
 function visit(a,k,tag,trail){
 const links=radio(a,k)?net.links.filter(l=>l.some(([id,i])=>id===a.id&&i===k)):[linkAt(a,k)];
 for(const l of links){if(live(l))cross(a,k,tag,trail,l)}
 }
 function cross(a,k,tag,trail,l){
 const [id,j]=peer(l,a),b=node(id),p=b.ports[j],carries=(q,v)=>!q.allowed||q.allowed.includes(v);
 const hops=[...trail,{from:a,to:b,out:a.ports[k].name,in:p.name,link:l}];
 if(b.t!==1){
   if(tag===null)found.push([b,p,hops]);
   else{const sub=b.ports.find(q=>q.parent===j&&q.v===tag&&q.up);if(sub)found.push([b,sub,hops])}
   if(radio(b,j))for(const other of net.links){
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
const engine=networkEngine({network:()=>net,segment,active,valid,number,subnet});
 const device=iosShow({network:()=>net,segment,linkAt,active,peer,node,types});
function ping(d,ip){return !engine.trace(d,ip).error}
let pool,protocol;
$('probe').onclick=()=>{
 const pcs=net.nodes.filter(d=>d.t===2),traces=new Map();
 $('pairs').innerHTML=pcs.length<2?'<p>Add at least two PCs, laptops or servers, then test again.</p>':reachGrid(pcs.map(d=>d.name),(i,j)=>{
 const ip=pcs[j].ports[0].ip,trace=ip?engine.trace(pcs[i],ip):{error:pcs[j].name+' has no IPv4 address',events:[]};
 traces.set(i+'-'+j,trace);return trace.error;
 },true);
 // Clicking a result replays that ping on the mat.
 $('pairs').onclick=e=>{
 const cell=e.target.closest('[data-from]');if(!cell)return;
 $('results').close();sim.close();showPath(traces.get(cell.dataset.from+'-'+cell.dataset.to));
 };
 $('results').showModal()
};
function promptLine(){
 $('host').textContent=current?.name||'Offline';$('input').disabled=!current;
 $('ps').textContent=current?current.name+({'':'>',exec:'#',config:'(config)#',port:range.length?'(config-if-range)#':port?.parent===undefined?'(config-if)#':'(config-subif)#',acl:'(config-nacl)#',vlan:'(config-vlan)#',router:'(config-router)#',dhcp:'(dhcp-config)#'}[level]):'';
}
const kind=d=>d.t===2?'p':d.t===1?'s':'r';
let path;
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
 if(net.nodes.some(a=>a!==d&&a.name.toLowerCase()===args[1].toLowerCase()))return '% Duplicate hostname';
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
function print(s,style){say($('output'),s,style);$('shell').scrollTop=$('shell').scrollHeight}
$('line').onsubmit=e=>{
 e.preventDefault();const raw=$('input').value.trim();if(!raw||!current)return;
 history.push(raw);pos=history.length;print($('ps').textContent+' '+raw,'typed');path=null;const result=run(raw);
 if(result)print(result);$('input').value='';refresh();if(path)showPath(path)
};
$('input').onkeydown=e=>{
 if(e.key==='Tab'&&!e.shiftKey&&current){const done=ios.complete($('input').value,level,kind(current));if(done){e.preventDefault();$('input').value=done}return}
 if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();pos=Math.min(history.length,Math.max(0,pos+(e.key==='ArrowUp'?-1:1)));$('input').value=history[pos]||''}};
$('shell').onclick=()=>$('input').focus();
$('erase').onclick=()=>{$('output').textContent='';$('input').focus()};
let zoom=1,center=[450,220];
function viewport(){
 const w=900/zoom,h=440/zoom;
 center=[Math.max(w/2,Math.min(900-w/2,center[0])),Math.max(h/2,Math.min(440-h/2,center[1]))];
 if(zoom<=1)center=[450,220];
 $('map').setAttribute('viewBox',[center[0]-w/2,center[1]-h/2,w,h].join(' '));
 $('scale').textContent=Math.round(zoom*100)+'%';
}
function resetView(){zoom=1;viewport()}
$('scale').onclick=resetView;
$('bigger').onclick=()=>{if(zoom===1&&current)center=[current.x,current.y];zoom=Math.min(2,zoom+.25);viewport()};
$('smaller').onclick=()=>{zoom=Math.max(.75,zoom-.25);viewport()};
$('gridStyle').onclick=()=>{$('gridStyle').setAttribute('aria-pressed',!$('board').classList.toggle('no-grid'))};
$('simulate').addEventListener('click',resetView);
const sim=packetPlayer({valid,network:()=>net,engine,draw,saveNet,stopWire,inspect});
open(db.active);
document.querySelectorAll('nav button').forEach(btn=>{
 btn.addEventListener('click',()=>{sim.close();save('page',btn.dataset.page)});
 if(btn.dataset.page===load('page'))btn.click();
});
})();
