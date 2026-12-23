// Page parts shared by the Builder and the guided labs: the mat, the console and the ping grid.
// With labels on, every router and switch port is named, with its VLAN.
function topologyMat(svg,{network,node,linkAt,live,wireless,idle},labels=false){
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
 svg.querySelector('[data-link="'+network().links.indexOf(l)+'"]')?.classList.toggle('hot',on);
}
function draw({current,cable,start}={}){
 const placed=[];
 svg.innerHTML=network().links.map((l,i)=>{
 const path=curve(l);
 return `<g class="${wireless(l)?'air':''}" data-link="${i}" fill="none" style="cursor:pointer"><path d="${path}" stroke="transparent" stroke-width="18"/>${cord(path,(live(l)?'':'down')+(l===cable?' held':'')+(access(l).some(([,p])=>p.trunk)?' trunk':''),tint(l))}${live(l)?'<path class="flow" d="'+path+'" pathLength="100"/>':''}${wireless(l)?'':tips(l).map((p,k)=>{
 const d=node(l[k][0]),q=d.ports[l[k][1]],o=node(l[1-k][0]),steep=Math.abs(o.x-d.x)<40,left=steep?o.y<d.y:o.x<d.x;
 // On a steep cable the names sit beside its lights, clear of the name tags.
 // A label that would land on another one from the same device goes below its cable.
 const low=placed.some(o=>o.d===d&&o.left===left&&Math.hypot(o.p[0]-p[0],o.p[1]-p[1])<22);placed.push({d,left,p});
 return `<g class="tip ${steep?'steep':''} ${live(l)?'':'dark'} ${labels&&d.t!==2||d===current||l===cable?'named':''}" transform="${spot(p)}"><circle r="4.5"/><text x="${(left?-1:1)*(steep?11:7)}" y="${steep?5:low?18:-8}" text-anchor="${left?'end':'start'}">${q.name}${labels&&d.t===1?q.trunk?' · trunk':' · V'+q.v:''}</text></g>`;
 }).join('')}</g>`;
 }).join('')+network().nodes.map(d=>{
 const picked=start?d===start:d===current;
 return `<g class="unit ${picked?'picked':''} ${idle(d)?'idle':''}" data-node="${d.id}" tabindex="0" role="button" aria-label="${d.name}" transform="translate(${d.x} ${d.y})"><rect class="ring" x="-55" y="-39" width="110" height="78" rx="6"/>
 ${hardware[d.model??d.t]}
 <g transform="translate(0 43)">${nameTag(d.name,d.t===2?d.ports[0].ip||'No IP':'')}</g></g>`;
 }).join('');
}
// Cables that exist when a network opens draw in after its devices land.
function powerOn(){
 if(calm())return;
 network().nodes.forEach((d,i)=>svg.querySelector('[data-node="'+d.id+'"] .device').animate([{transform:'translateY(-22px)',opacity:0},{transform:'translateY(0)',opacity:1}],{duration:260,delay:i*45,fill:'backwards',easing:'cubic-bezier(.4,0,.9,.6)'}));
 network().links.forEach((_,i)=>plugIn(i,network().nodes.length*45+120+i*50));
}
// Replays a ping along the cables it crossed.
function showPath(result){
 if(calm())return;
 const hops=result.events.filter(h=>h.link).slice(0,40);
 hops.forEach((h,i)=>{
 const g=svg.querySelector('[data-link="'+network().links.indexOf(h.link)+'"]');if(!g)return;
 const el=document.createElementNS('http://www.w3.org/2000/svg','path'),back=h.link[0][0]!==h.from.id;
 el.setAttribute('class','trail '+(result.error&&i===hops.length-1?'lost':'')+(h.kind==='Echo reply'?' reply':''));
 el.setAttribute('d',g.firstElementChild.getAttribute('d'));el.setAttribute('pathLength','1');g.append(el);
 el.animate(back?[{strokeDasharray:'0 1 0 0'},{strokeDasharray:'0 0 1 0'}]:[{strokeDasharray:'0 1'},{strokeDasharray:'1 1'}],{duration:170,delay:i*170,fill:'both'});
 el.animate([{opacity:1},{opacity:0}],{duration:350,delay:i*170+260,fill:'forwards'}).onfinish=()=>el.remove();
 });
}
function plugIn(i,delay=0){
 if(calm())return;
 svg.querySelectorAll('[data-link="'+i+'"] :is(.cordShadow,.cable,.shine)').forEach(el=>{
 unroll(el,{delay});
 });
 svg.querySelectorAll('[data-link="'+i+'"] circle').forEach(el=>el.animate([{r:14,opacity:0},{r:4.5,opacity:1}],{duration:260,delay:delay+420,fill:'backwards',easing:'ease-out'}));
}
// Moves a dragged device and the cables attached to it.
function follow(d){
 svg.querySelector('[data-node="'+d.id+'"]').setAttribute('transform',`translate(${d.x} ${d.y})`);
 network().links.forEach((l,i)=>{
 if(!l.some(([id])=>id===d.id))return;
 const path=curve(l),ends=tips(l);
 svg.querySelectorAll('[data-link="'+i+'"] path').forEach(el=>el.setAttribute('d',path));
 svg.querySelectorAll('[data-link="'+i+'"] .tip').forEach((el,k)=>el.setAttribute('transform',spot(ends[k])));
 });
}
return {draw,glow,follow,powerOn,showPath,plugIn,tint};
}
// Connects a console session to its input and output. done() runs after each command.
function terminal(cli,{form,input,output,screen,prompt},done){
 let pos=0;
 const print=(text,style)=>{say(output,text,style);screen.scrollTop=screen.scrollHeight};
 form.onsubmit=e=>{
 e.preventDefault();const raw=input.value.trim();if(!raw||!cli.device)return;
 print(prompt.textContent+' '+raw,'typed');const result=cli.run(raw);pos=cli.history.length;
 if(result)print(result);input.value='';done();screen.scrollTop=screen.scrollHeight;
 };
 input.onkeydown=e=>{
 if(e.key==='Tab'&&!e.shiftKey&&cli.device){const text=cli.complete(input.value);if(text){e.preventDefault();input.value=text}return}
 if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();pos=Math.min(cli.history.length,Math.max(0,pos+(e.key==='ArrowUp'?-1:1)));input.value=cli.history[pos]||''}
 };
 screen.onclick=()=>input.focus();
 return {print,clear(){output.textContent='';input.focus()},
 connect(d){
 cli.open(d);pos=cli.history.length;input.value='';output.textContent='';
 print(d?(d.banner?d.banner+'\n':'')+'Connected to '+d.name+'. Type ? for commands, Tab to complete.':'Select a device to start a console session.');
 }};
}
// Pings between every pair of devices. Selecting a result calls replay with its trace.
function pingGrid(devices,engine,replay){
 const traces=new Map();
 $('pairs').innerHTML=devices.length<2?'<p>Add at least two PCs, laptops or servers, then test again.</p>':reachGrid(devices.map(d=>d.name),(i,j)=>{
 const ip=devices[j].ports.find(p=>p.ip)?.ip,trace=ip?engine.trace(devices[i],ip):{error:devices[j].name+' has no IPv4 address',events:[]};
 traces.set(i+'-'+j,trace);return trace.error;
 });
 $('pairs').onclick=e=>{
 const cell=e.target.closest('[data-from]');if(!cell)return;
 $('results').close();replay(traces.get(cell.dataset.from+'-'+cell.dataset.to));
 };
 $('results').showModal();
}
