const $ = id => document.getElementById(id);
function load(key){
 try{return JSON.parse(localStorage.getItem('subnetlab:'+key))}catch{return null}
}
function save(key,data){
 try{localStorage.setItem('subnetlab:'+key,JSON.stringify(data))}
 catch{$('storage').textContent='Unable to save'}
}
function row(a,b){return '<div class="row"><strong>'+a+'</strong><span>'+b+'</span></div>'}
const say=(el,text,style='')=>{
 for(const line of text.split('\n')){
 const span=document.createElement('span');
 span.className=style||(line.startsWith('%')?'fault':/^(Reply from|!!!!!|\[OK\])/.test(line)?'ok':'');
 span.textContent=line+'\n';el.append(span);
 }
};
const guide=[['Show and test','ue','rs'],['Configure','c','rs'],['Interface','i','rs'],['VLAN','v','s'],['OSPF and RIP','o','r'],['DHCP pool','d','r'],['Access list','a','r'],['PC, laptop and server','u','p']];
const escaped=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
function listCommands(){
 const words=$('find').value.toLowerCase().split(/\s+/).filter(Boolean);
 const hit=words.length&&RegExp('(<[^>]*>|&\\w+;)|('+words.map(w=>w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')','gi');
 const marked=html=>hit?html.replace(hit,(all,skip)=>skip||'<mark>'+all+'</mark>'):html;
 $('reference').innerHTML=guide.map(([title,modes,kinds])=>{
 const rows=iosGrammar.filter(g=>[...g.modes].some(m=>modes.includes(m))&&!(modes!=='c'&&'ivoda'.includes(modes)&&g.modes.includes('c'))&&[...g.kinds].some(k=>kinds.includes(k))&&words.every(w=>(g.text+' '+g.help).toLowerCase().includes(w)));
 return rows.length?'<section class="group"><h3>'+title+' <span>'+rows.length+'</span></h3>'+rows.map(g=>row(marked(escaped(g.text).replace(/&lt;[^>]+>/g,'<var>$&</var>')),marked(escaped(g.help))+(g.kinds==='r'?' <small>Router</small>':g.kinds==='s'?' <small>Switch</small>':''))).join('')+'</section>':'';
 }).join('')||'<p>No command matches. Try a shorter word, such as vlan or nat.</p>';
 const groups=[...$('reference').querySelectorAll('.group')];
 $('jump').replaceChildren(...groups.map(g=>{
 const b=document.createElement('button');b.type='button';b.textContent=g.querySelector('h3').firstChild.textContent;
 b.onclick=()=>g.scrollIntoView({behavior:calm()?'auto':'smooth'});return b;
 }));
}
// Expands a shortcut in the first mode that accepts it.
function expandShortcut(){
 const typed=$('short').value.trim(),words=typed.split(/\s+/);let error;
 for(const [level,mode] of [['exec','privileged mode'],['config','global configuration'],['port','interface mode'],['vlan','VLAN mode'],['router','routing mode'],['dhcp','DHCP pool mode'],['acl','access list mode']])for(const kind of 'rs'){
 if(typed&&ios.scopes(level,kind).some(lines=>ios.walk(lines,words).done)){$('long').className='';$('long').innerHTML=escaped(ios.expand(typed,level,kind).text)+' <small>in '+mode+'</small>';return}
 error??=typed&&ios.expand(typed,level,kind).error;
 }
 $('long').className='fault';$('long').textContent=typed?(error||'% No command starts this way').replace(/^% /,''):'Type a shortcut';
}
$('short').oninput=expandShortcut;expandShortcut();
let typing;
// Types the sample shortcut the first time the guide opens.
function typeShortcut(){
 if(typing!==undefined||calm())return;
 const text=$('short').value;let n=0;
 $('short').onfocus=()=>clearInterval(typing);
 typing=setInterval(()=>{$('short').value=text.slice(0,++n);expandShortcut();if(n>=text.length)clearInterval(typing)},90);
}
$('find').oninput=listCommands;listCommands();
lucide.createIcons();
$('lights').onclick=()=>{
 const flip=()=>{
 const theme=document.documentElement.dataset.theme==='dark'?'light':'dark';
 document.documentElement.dataset.theme=theme;save('theme',theme);
 $('lights').setAttribute('aria-pressed',theme==='dark');
 };
 if(calm()||!document.startViewTransition)return flip();
 const r=$('lights').getBoundingClientRect(),at=' at '+(r.x+r.width/2)+'px '+(r.y+r.height/2)+'px)';
 document.startViewTransition(flip).ready.then(()=>document.documentElement.animate(
 {clipPath:['circle(0'+at,'circle('+Math.hypot(innerWidth,innerHeight)+'px'+at]},
 {duration:520,easing:'ease-in-out',pseudoElement:'::view-transition-new(root)'})).catch(()=>{});
};
$('lights').setAttribute('aria-pressed',document.documentElement.dataset.theme==='dark');
// Grid of pings. test(from,to) returns an error message, or nothing when the ping succeeds.
function reachGrid(names,test){
 const faults=[];let good=0;
 const rows=names.map((a,i)=>'<tr><th scope="row">'+a+'</th>'+names.map((b,j)=>{
 if(i===j)return '<td></td>';
 const error=test(i,j);if(error)faults.push([a+' to '+b,error]);else good++;
 const label=a+' to '+b+': '+(error||'reachable');
 const mark=`style="--n:${i+j}" class="${error?'no':'yes'}" title="${label}" aria-label="${label}"`;
 return `<td><button ${mark} data-from="${i}" data-to="${j}">${error?'✕':'✓'}</button></td>`;
 }).join('')+'</tr>').join('');
 return `<p class="tally"><strong>${good} of ${good+faults.length}</strong> pings succeed. Select one to replay it.</p><div class="grid"><table><thead><tr><td></td>${names.map(n=>'<th scope="col">'+n+'</th>').join('')}</tr></thead><tbody>${rows}</tbody></table></div>`
 +(faults.length?'<h3>Why pings fail</h3>'+faults.map(f=>row(...f)).join(''):'');
}
document.querySelectorAll('nav button').forEach(btn=>btn.onclick=()=>{
 const show=()=>{
 document.querySelectorAll('main').forEach(m=>m.hidden=m.id!==btn.dataset.page);
 document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b===btn));
 if(btn.dataset.page==='guide')typeShortcut();
 };
 if(btn.matches('.active')||calm()||!document.startViewTransition)return show();
 const root=document.documentElement;root.classList.add('paging');
 document.startViewTransition(show).finished.finally(()=>root.classList.remove('paging'));
});
// Guided labs run on the same engine, console and mat as the Builder.
let lab=0,lan,chosen,doneBefore,wiredBefore={};
const labWorld=simulator(()=>lan),labFacts=labKit(labWorld),labCli=deviceConsole(labWorld),labMat=topologyMat($('diagram'),labWorld,true);
function freshLab(i){lan=blankNetwork(labs[i].title);labs[i].build(labWorld);return lan}
// Labs saved before they moved to the Builder's engine kept one array entry per device.
function upgradeLab(old,i){
 const [router,sw]=freshLab(i).nodes;
 sw.vlans=old.vlans;router.ports[0].up=old.router;
 [[0,'Gi0/1'],[2,'Fa0/1'],[3,'Fa0/2'],[4,'Fa0/3']].forEach(([k,name])=>Object.assign(sw.ports.find(p=>p.name===name),{v:old.assigned[k],up:old.up[k]}));
 return lan;
}
const savedLabs=load('labs')||[],sessions=labs.map((_,i)=>{const s=savedLabs[i];return s?.nodes?s:s?.assigned?upgradeLab(s,i):freshLab(i)});
$('lab').replaceChildren(...labs.map((l,i)=>new Option(l.menu,i)));
$('lab').onchange=()=>{
 lab=Number($('lab').value);lan=sessions[lab];
 $('heading').textContent=labs[lab].title;$('brief').textContent=labs[lab].brief;$('nextLab').textContent=labs[lab].next||'Next lab';
 $('tip').hidden=true;$('hint').lastChild.textContent='Show hint';
 labCli.forget();selectInLab(lan.nodes.find(d=>d.t===1)||lan.nodes[0]);
};
$('nextLab').onclick=()=>{$('lab').value=lab+1;$('lab').onchange()};
const labTty=terminal(labCli,{form:$('cli'),input:$('cmd'),output:$('log'),screen:$('screen'),prompt:$('prompt')},()=>{render();if(labCli.path)labMat.showPath(labCli.path)});
function selectInLab(d){chosen=d;labTty.connect(d);render();$('cmd').focus({preventScroll:true})}
function render(){
 save('labs',sessions);save('exercise',lab);
 const {node,linkAt,peer,live,active,virtual}=labWorld,{goals}=labs[lab],ring=d=>$('diagram').querySelector('[data-node="'+d.id+'"] .ring');
 labMat.draw({current:chosen});
 $('labCounts').textContent=lan.nodes.length+' devices';
 const vlans=Object.assign({},...lan.nodes.filter(d=>d.t===1).map(d=>d.vlans));
 $('vlanKey').innerHTML=Object.entries(vlans).filter(([v])=>v>1).slice(0,4).map(([v,name])=>`<span><b style="border-color:${vlanTint(+v)}"></b>${v} ${escaped(name)}</span>`).join('');
 // Re-lay a cable when its VLAN or link state changes.
 const wires=lan.links.map(l=>labMat.tint(l)+live(l));
 if(wiredBefore.lan===lan)wires.forEach((w,i)=>{if(w!==wiredBefore.wires[i])labMat.plugIn(i)});
 wiredBefore={lan,wires};
 const checks=goals.map(g=>g.done(labFacts));
 const fresh=checks.map((x,i)=>x&&doneBefore?.lan===lan&&!doneBefore.checks[i]);doneBefore={lan,checks};
 const n=checks.filter(Boolean).length,next=checks.indexOf(false);
 $('score').textContent=n+'/'+goals.length;$('progress').style.width=n/goals.length*100+'%';
 $('nextLab').hidden=next>=0||!labs[lab+1];
 if(next<0&&fresh.some(Boolean)&&!calm())lan.nodes.forEach(d=>ring(d).animate([{stroke:'#8df0b8',strokeWidth:12,opacity:1},{stroke:'#8df0b8',strokeWidth:2,opacity:0}],{duration:700,delay:d===chosen?0:250,easing:'ease-out'}));
 $('steps').innerHTML=goals.map((g,i)=>`<div class="task ${checks[i]?'done':i===next?'next':''} ${fresh[i]?'fresh':''}"><span>${checks[i]?'✓':i+1}</span>${g.text}</div>`).join('');
 if(next<0)$('tip').textContent='Lab complete! Test connectivity.';
 else{
 const [id,...lines]=goals[next].hint(labFacts),d=node(id),level=d===chosen?labCli.level:'';
 $('tip').textContent=[...(d===chosen?[]:['Select '+d.name]),...(d.t===2?[]:!level?['enable','configure terminal']:level==='exec'?['configure terminal']:[]),...lines].join('\n');
 }
 const d=chosen,wired=d.ports.map((p,i)=>[p,i,linkAt(d,i)]).filter(([p,,l])=>l||p.ip||virtual(p));
 $('details').innerHTML='<h3>'+escaped(d.name)+' · '+types[d.model]+'</h3>'+(d.t===2?row('IPv4',d.ports[0].ip?d.ports[0].ip+'/'+d.ports[0].bits:'Unassigned')+row('Gateway',d.gateway||'None'):'')
 +wired.map(([p,i,l])=>row(p.name+(l?' → '+escaped(node(peer(l,d)[0]).name):''),(active(d,i)?'Up':'Down')+(d.t===1?p.trunk?' · Trunk':' · VLAN '+p.v:d.t===0&&p.ip?' · '+p.ip:''))).join('');
 $('session').textContent=d.name;$('prompt').textContent=labCli.prompt();
}
$('diagram').onclick=e=>{const u=e.target.closest('.unit');if(u)selectInLab(labWorld.node(+u.dataset.node))};
$('diagram').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.target.closest('.unit')?.dispatchEvent(new MouseEvent('click',{bubbles:true}))}};
$('clear').onclick=labTty.clear;
$('hint').onclick=()=>{$('tip').hidden=!$('tip').hidden;$('hint').lastChild.textContent=$('tip').hidden?'Show hint':'Hide hint'};
$('reset').onclick=async()=>{if(await ask('Reset this lab?',{text:'Every device returns to its starting configuration and the console clears.',ok:'Reset lab'})){sessions[lab]=freshLab(lab);$('lab').onchange()}};
$('expand').onclick=()=>document.body.classList.toggle('full');
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.body.classList.remove('full')});
$('test').onclick=()=>pingGrid(lan.nodes.filter(d=>d.t!==1),labWorld.engine,labMat.showPath);
let shownPrefix=0;
const dotted=n=>[24,16,8,0].map(s=>(n>>>s)&255).join('.');
const setAddress=(n,prefix)=>{$('address').value=dotted(n)+'/'+prefix;calculate()};
function calculate(){
 const input=$('address').value.trim();
 const [ip,prefix]=input.split('/'),octets=ip.split('.').map(Number);
 if(!/^(\d{1,3}\.){3}\d{1,3}\/\d{1,2}$/.test(input)||octets.some(x=>x>255)||+prefix>32){$('bits').hidden=$('split').hidden=$('blocks').hidden=true;$('answer').textContent='Enter a valid IPv4 address with a prefix from 0 to 32.';return}
 $('bits').hidden=$('split').hidden=false;$('blocks').hidden=!+prefix;$('prefix').value=prefix;
 $('bits').setAttribute('aria-label',+prefix+' network bits, '+(32-prefix)+' host bits');
 $('bits').innerHTML=octets.map((o,k)=>'<div class="octet">'+[...o.toString(2).padStart(8,'0')].map((b,j)=>`<i data-bit="${31-k*8-j}" title="Flip this bit" class="${k*8+j<prefix?'net':''}">${b}</i>`).join('')+'<span>'+o+'</span></div>').join('');
 if(!calm())[...$('bits').querySelectorAll('i')].slice(Math.min(shownPrefix,prefix),Math.max(shownPrefix,prefix)).forEach((el,i)=>el.animate([{transform:'scaleY(.3)'},{transform:'scaleY(1)'}],{duration:220,delay:i*14,fill:'backwards',easing:'ease-out'}));
 shownPrefix=+prefix;
 $('split').querySelector('output').innerHTML='<b>'+(+prefix)+'</b> network bits <b>'+(32-prefix)+'</b> host bits';
 const value=octets.reduce((a,x)=>256*a+x,0),size=2**(32-prefix),start=Math.floor(value/size)*size,format=dotted;
 $('bits').onclick=e=>{const bit=2**e.target.dataset.bit;if(bit)setAddress(value+(Math.floor(value/bit)%2?-bit:bit),prefix)};
 if(+prefix)siblings(value,+prefix,size,start);
 const edge=size>2?1:0;
 $('answer').innerHTML=row('Network',format(start))+row('Subnet mask',format(2**32-size))+row('Wildcard mask',format(size-1))+row('Broadcast',edge?format(start+size-1):'None')+row('Usable range',format(start+edge)+' – '+format(start+size-1-edge))+row('Usable addresses',(size-2*edge).toLocaleString());
}
// The equal subnets that share this one's enclosing /0, /8, /16 or /24.
let shownBlocks;
function siblings(value,prefix,size,start){
 const base=Math.floor((prefix-1)/8)*8,count=2**(prefix-base),parent=2**(32-base),first=Math.floor(value/parent)*parent,at=(start-first)/size;
 $('blocksTitle').textContent='Subnet '+(at+1)+' of '+count+' in '+dotted(first)+'/'+base;
 $('cells').style.setProperty('--columns',count>16?32:Math.min(count,8));
 $('cells').innerHTML=Array.from({length:count},(_,i)=>`<i data-at="${i}" title="${dotted(first+i*size)}/${prefix}" class="${i===at?'here':''}">${count>16?'':'.'+dotted(first+i*size).split('.')[base/8]}</i>`).join('');
 const go=i=>setAddress(first+i*size+value-start,prefix);
 $('cells').onclick=e=>{if(e.target.dataset.at)go(+e.target.dataset.at)};
 $('prevNet').disabled=!at;$('nextNet').disabled=at===count-1;$('prevNet').onclick=()=>go(at-1);$('nextNet').onclick=()=>go(at+1);
 if(!calm()){
 if(shownBlocks&&shownBlocks!==count)[...$('cells').children].slice(0,64).forEach((el,i)=>el.animate([{transform:'scaleX(.4)',opacity:0},{transform:'none',opacity:1}],{duration:240,delay:i*5,fill:'backwards',easing:'ease-out'}));
 else if(shownBlocks)$('cells').children[at].animate([{transform:'scale(.6)'},{transform:'none'}],{duration:220,easing:'ease-out'});
 }
 shownBlocks=count;
}
$('calc').onsubmit=e=>{e.preventDefault();calculate()};
$('prefix').oninput=()=>{$('address').value=$('address').value.split('/')[0].trim()+'/'+$('prefix').value;calculate()};
calculate();$('lab').value=load('exercise')||0;$('lab').onchange();
