(()=>{
const svg=(s)=>'<svg viewBox="-55 -39 110 78">'+s+'</svg>';
const icons=hardware;
let db=load('networks')||{active:0,list:[]},net=db.list[db.active];
 let current,cable,connecting=false,start,drag;
const world=simulator(()=>net),{node,linkAt,peer,live,virtual,active,radio,wireless,free,idle,add,engine}=world;
const cli=deviceConsole(world),mat=topologyMat($('map'),world);
const saveNet=()=>save('networks',db);
function sample(){
 net=blankNetwork('Campus network');db.list.push(net);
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
   net=blankNetwork({branch:'Branch offices',ospf:'OSPF · Edge translation',rip:'RIP · Traffic filter'}[kind]);net.example=kind;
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
 db.active=i;net=db.list[i];projects();cli.forget();stopWire();select(net.nodes[0]);saveNet();mat.powerOn();
}
$('projects').onchange=e=>open(+e.target.value);
$('new').onclick=()=>{db.list.push(blankNetwork('Network '+(db.list.length+1)));open(db.list.length-1)};
$('rename').onclick=async()=>{const name=await ask('Rename network',{value:net.name,ok:'Rename'});if(name){net.name=name.slice(0,40);projects();saveNet()}};
$('palette').innerHTML=types.map((t,i)=>`<button data-type="${i}">${svg(icons[i])}${t}</button>`).join('');
function traceable(el,d,i){
 el.onpointerenter=el.onfocus=()=>mat.glow(d,i,true);el.onpointerleave=el.onblur=()=>mat.glow(d,i,false);
}
function draw(){
 $('counts').textContent=net.nodes.length+' device'+(net.nodes.length===1?'':'s')+' · '+net.links.length+' link'+(net.links.length===1?'':'s');
 mat.draw({current,cable,start});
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
   net=blankNetwork('Wireless office');net.example='wifi';index=db.list.push(net)-1;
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
 return `<button class="jack ${state} ${l?'wired':''} ${cli.port===p?'configuring':''}" data-port="${i}" title="${label}" aria-label="Configure ${label}"><svg viewBox="0 0 28 24" aria-hidden="true">${radio(d,i)?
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
 return `<button class="portRow ${cli.port===p?'configuring':''}" data-port="${i}"><strong class="${active(d,i)?'on':''}">${p.name}</strong><span>${d.t?p.trunk?'Trunk':(vlanTint(p.v)&&`<i style="background:${vlanTint(p.v)}"></i>`)+'VLAN '+p.v:p.ip||'Unassigned'}</span><span class="${live(l)?'good':''}">${l?node(peer(l,d)[0]).name:p.loop?'Loopback':p.parent!==undefined?'VLAN '+(p.v||'?'):'Free'}</span></button>`;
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
 document.querySelectorAll('[data-port]').forEach(b=>b.onclick=()=>{const port=d.ports[b.dataset.port];cli.configure(port);document.querySelectorAll('[data-port]').forEach(x=>x.classList.toggle('configuring',x.dataset.port===b.dataset.port));tty.print('Configuring '+port.name);promptLine();$('input').focus()});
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
 current=d;cable=l;tty.connect(d);
 refresh();
}
let noticeTimer;
function notice(s){
 clearTimeout(noticeTimer);$('notice').textContent=s;
 if(!connecting)noticeTimer=setTimeout(()=>$('notice').textContent='',3200)
}
function stopWire(){connecting=false;start=null;$('wire').classList.remove('on');notice('')}
$('wire').onclick=()=>{if(connecting)stopWire();else{connecting=true;$('wire').classList.add('on');notice('Select the first device')}draw()};
function choose(d){
 if(!connecting)return select(d);
 if(free(d)<0)return notice('No free ports on '+d.name);
 if(!start){start=d;notice('Select another device');draw();return}
 if(start===d)return notice('Choose a different device');
 const l=[start,d].map(a=>[a.id,free(a)]);net.links.push(l);stopWire();select(null,l);mat.plugIn(net.links.length-1);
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
 if(!calm())$('map').querySelector('[data-node="'+d.id+'"] .device').animate([{transform:'translateY(-22px)',opacity:0},{transform:'translateY(0)',opacity:1}],{duration:260,easing:'cubic-bezier(.4,0,.9,.6)'});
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
 [drag.d.x,drag.d.y]=coords(e);mat.follow(drag.d);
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
$('probe').onclick=()=>pingGrid(net.nodes.filter(d=>d.t===2),engine,trace=>{sim.close();mat.showPath(trace)});
function promptLine(){
 $('host').textContent=current?.name||'Offline';$('input').disabled=!current;
 $('ps').textContent=cli.prompt();
}
const tty=terminal(cli,{form:$('line'),input:$('input'),output:$('output'),screen:$('shell'),prompt:$('ps')},()=>{refresh();if(cli.path)mat.showPath(cli.path)});
$('erase').onclick=tty.clear;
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
