const $ = id => document.getElementById(id);
const names=['R1','SW1','PC1','PC2','PC3'];
const ips=['192.168.10.1','Layer 2 switch','192.168.10.11','192.168.10.12','192.168.20.13'];
const ports=['Gi0/1','','Fa0/1','Fa0/2','Fa0/3'];
const points=[[420,46],[420,151],[139,277],[420,277],[701,277]];
const initial=()=>({vlans:{1:'default'},assigned:[1,1,1,1,1],up:[true,true,true,true,true],access:[],router:true});
let state=initial(),selected=1,mode='',target,historyList=[],cursor=0;
const goals=['Create VLAN 10 for Engineering','Create VLAN 20 for Sales','Assign Fa0/1 and Fa0/2 to VLAN 10','Assign Fa0/3 to VLAN 20'];
const access=(port,vlan)=>['interface fa0/'+port,'switchport mode access','switchport access vlan '+vlan,'no shutdown','exit'];
const examples=[['vlan 10','name Engineering'],['vlan 20','name Sales'],[...access(1,10),...access(2,10)],access(3,20)];
const repairGoals=['Bring the R1 uplink online','Enable switch port Fa0/1','Move Fa0/2 back to VLAN 10','Restore connectivity between PC1 and PC2'];
const repairExamples=[['interface gi0/0','no shutdown'],['interface fa0/1','no shutdown'],access(2,10),['show vlan brief']];
function load(key){
 try{return JSON.parse(localStorage.getItem('subnetlab:'+key))}catch{return null}
}
function save(key,data){
 try{localStorage.setItem('subnetlab:'+key,JSON.stringify(data))}
 catch{$('storage').textContent='Unable to save'}
}
const sessions=load('labs')||[initial(),repairState()];
function repairState(){
 const s=initial();
 s.vlans={1:'default',10:'Engineering',20:'Sales'};
 s.assigned=[10,1,10,20,20];s.access=[true,false,true,true,true];
 s.router=false;s.up[2]=false;
 return s;
}
let lab=0,doneBefore,wiredBefore=[];
$('lab').onchange=()=>{
 lab=Number($('lab').value);state=sessions[lab];
 $('heading').textContent=lab?'Restore connectivity':'VLAN segmentation';
 $('brief').textContent=lab?'Find the disabled links and misplaced port. Restore Engineering access to R1 while keeping Sales isolated.':'Separate the Engineering and Sales teams into two VLANs on SW1.';
 $('tip').hidden=true;$('hint').lastChild.textContent='Show hint';
 select(1);
};
$('nextLab').onclick=()=>{$('lab').value='1';$('lab').onchange()};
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
function reachGrid(names,test,replay){
 const faults=[];let good=0;
 const rows=names.map((a,i)=>'<tr><th scope="row">'+a+'</th>'+names.map((b,j)=>{
 if(i===j)return '<td></td>';
 const error=test(i,j);if(error)faults.push([a+' to '+b,error]);else good++;
 const label=a+' to '+b+': '+(error||'reachable');
 const mark=`style="--n:${i+j}" class="${error?'no':'yes'}" title="${label}" aria-label="${label}"`;
 return replay?`<td><button ${mark} data-from="${i}" data-to="${j}">${error?'✕':'✓'}</button></td>`:`<td><span role="img" ${mark}>${error?'✕':'✓'}</span></td>`;
 }).join('')+'</tr>').join('');
 return `<p class="tally"><strong>${good} of ${good+faults.length}</strong> pings succeed${replay?'. Select one to replay it.':''}</p><div class="grid"><table><thead><tr><td></td>${names.map(n=>'<th scope="col">'+n+'</th>').join('')}</tr></thead><tbody>${rows}</tbody></table></div>`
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
function up(i){return state.up[i] && (i!==0 || state.router)}
function reachable(a,b){
 return a===b || (up(a)&&up(b)&&state.assigned[a]===state.assigned[b]&&ips[a].split('.')[2]===ips[b].split('.')[2]);
}
function node(i){
 const [x,y]=points[i],active=i===selected;
 const [router,sw,pc]=hardware;
 return `<g class="node ${active?'picked':''} ${i!==1&&!up(i)?'idle':''}" tabindex="0" role="button" aria-label="Select ${names[i]}" data-id="${i}" transform="translate(${x} ${y})">
 <rect class="ring" x="-50" y="-34" width="100" height="68" rx="6"/>
 <g transform="scale(.83)">${i===0?router:i===1?sw:pc}</g>
 <g transform="translate(${i<2?'130 -18':'0 38'})">${nameTag(names[i],ips[i])}</g></g>`;
}
function render(){
 save("labs",sessions);save("exercise",lab);
 const links=[0,2,3,4].map(i=>{
 const [x,y]=points[i],d=i===0?'M420 77V120':`M${420+(i-3)*30} 182 V209 H${x} V245`;
 return `<g data-wire="${i}">${cord(d,up(i)?'':'down',vlanTint(state.assigned[i]))}${up(i)?'<path class="flow" d="'+d+'" pathLength="100"/>':''}
 <text class="port" x="${x+13}" y="${i?234:103}">${ports[i]}${i?' · V'+state.assigned[i]:''}</text></g>`;
 }).join('');
 $('diagram').innerHTML=links+names.map((_,i)=>node(i)).join('');
 $('vlanKey').innerHTML=Object.entries(state.vlans).filter(([v])=>v>1).slice(0,4).map(([v,name])=>`<span><b style="border-color:${vlanTint(+v)}"></b>${v} ${name}</span>`).join('');
 // Re-lay a cable when its VLAN or link state changes.
 const wired=[0,2,3,4].map(i=>[i,lab,state.assigned[i],up(i)].join());
 if(!calm())wired.forEach((key,k)=>{const old=wiredBefore[k];if(old&&old!==key&&old.split(',')[1]===''+lab)$('diagram').querySelectorAll('[data-wire="'+key.split(',')[0]+'"] :is(.cable:not(.down),.shine:not(.down))').forEach(el=>unroll(el))});
 wiredBefore=wired;
 const assigned=(i,v)=>state.access[i]&&state.assigned[i]===v&&up(i);
 const checks=lab?[up(0)&&state.assigned[0]===10,up(2),assigned(3,10),reachable(2,3)&&reachable(0,2)&&!reachable(2,4)]:[!!state.vlans[10],!!state.vlans[20],assigned(2,10)&&assigned(3,10),assigned(4,20)];
 const fresh=checks.map((x,i)=>x&&doneBefore?.lab===lab&&!doneBefore.checks[i]);doneBefore={lab,checks};
 const n=checks.filter(Boolean).length,next=checks.findIndex(x=>!x);
 $('score').textContent=n+'/4';$('progress').style.width=n*25+'%';
 $('nextLab').hidden=!!lab||n!==4;
 if(n===4&&fresh.some(Boolean)&&!calm())[1,0,2,3,4].forEach((i,k)=>$('diagram').querySelector('[data-id="'+i+'"] .ring').animate([{stroke:'#8df0b8',strokeWidth:12,opacity:1},{stroke:'#8df0b8',strokeWidth:2,opacity:0}],{duration:700,delay:k?250:0,easing:'ease-out'}));
 $('steps').innerHTML=(lab?repairGoals:goals).map((g,i)=>`<div class="task ${checks[i]?'done':i===next?'next':''} ${fresh[i]?'fresh':''}"><span>${checks[i]?'✓':i+1}</span>${g}</div>`).join('');
 const device=lab&&next===0&&!state.router?0:1;
 let hint=(lab?repairExamples:examples)[next];
 if(lab&&next===0&&state.router)hint=['interface gi0/1','no shutdown','switchport access vlan 10'];
 if(lab&&next===3)hint=['show vlan brief','Check Fa0/1 and Fa0/2 in VLAN 10, Fa0/3 in VLAN 20.'];
 const start=selected!==device||!mode?['enable','configure terminal']:mode==='exec'?['configure terminal']:mode==='config'?[]:['exit'];
 $('tip').textContent=next<0?'Lab complete! Test connectivity.':['Select '+names[device],...(lab&&next===3?['end']:start),...hint].join('\n');
 const i=selected;
 $('details').innerHTML='<h3>'+names[i]+' · '+(i===0?'Router':i===1?'Switch':'Workstation')+'</h3>'+(i===1?[0,2,3,4].map(k=>row(ports[k]+' → '+names[k],(up(k)?'Up':'Down')+' · VLAN '+state.assigned[k])).join(''):row('IPv4',ips[i]+'/24')+row('Switch port',ports[i])+row('VLAN',state.assigned[i])+row('Link',up(i)?'Up':'Down'));
 $('session').textContent=names[i];
 $('prompt').textContent=names[i]+({'':'>',exec:'#',config:'(config)#',vlan:'(config-vlan)#',port:'(config-if)#'}[mode]);
}
function select(i){
 selected=i;mode='';cursor=historyList.length;
 $('cmd').value='';$('log').textContent='';say($('log'),'Connected to '+names[i]+'. Type ? for commands, Tab to complete.');
 render();$('cmd').focus({preventScroll:true});
}
$('diagram').onclick=e=>{const n=e.target.closest('.node');if(n)select(+n.dataset.id)};
$('diagram').onkeydown=e=>{if(e.key==='Enter'||e.key===' ')e.target.closest('.node')?.dispatchEvent(new MouseEvent('click',{bubbles:true}))};
function execute(typed){
 const full=ios.expand(typed,mode,selected===0?'r':selected===1?'s':'p');
 if(full.error)return full.error;
 const raw=full.text;
 const c=raw.toLowerCase().replace(/\s+/g,' '), sw=selected===1,pc=selected>1;
 const invalid='% Unsupported command in this mode. Type ? for help.';
 if(c==='?')return pc?'ipconfig · ping <address>':({
 '':'enable · show ip interface brief · ping <address>',
 exec:'configure terminal · show running-config · show ip interface brief · exit',
 config:'interface <port> · exit · end'+(sw?' · vlan <id>':''),
 vlan:'name <label> · exit · end',port:'shutdown · no shutdown · exit · end'+(sw?' · switchport mode access · switchport access vlan <id>':'')
 })[mode]+(sw&&!['config','port','vlan'].includes(mode)?' · show vlan brief':'');
 if(pc&&c==='ipconfig')return 'IPv4 address: '+ips[selected]+'\nSubnet mask: 255.255.255.0';
 if(!sw&&c.startsWith('ping ')){
 const to=ips.indexOf(c.slice(5));
 return to>=0&&to!==1&&reachable(selected,to)?'Reply from '+ips[to]+': 32 bytes, time<1ms':'Destination unreachable.';
 }
 if(pc)return invalid;
 if(c==='exit'){mode=({port:'config',vlan:'config',config:'exec',exec:'','':''})[mode];return}
 if(c==='end'&&mode){mode='exec';return}
 if(!mode&&['enable','en'].includes(c)){mode='exec';return}
 if(mode==='exec'&&['configure terminal','conf t'].includes(c)){mode='config';return}
 const indexes=sw?[0,2,3,4]:[0];
 if(!mode||mode==='exec'){
 if(sw&&c==='show vlan brief')return 'ID    Name                 Ports\n'+Object.entries(state.vlans).map(([v,name])=>v.padEnd(6)+name.padEnd(21)+indexes.filter(i=>state.assigned[i]===+v).map(i=>ports[i]).join(', ')).join('\n');
 if(['show ip interface brief','sh ip int br'].includes(c))return indexes.map(i=>(sw?ports[i]:'Gi0/0')+'   '+(sw?'unassigned':ips[0])+'   '+(up(i)?'up':'down')).join('\n');
 if(mode==='exec'&&c==='show running-config')return (sw?Object.entries(state.vlans).map(([v,n])=>'vlan '+v+'\n name '+n+'\n').join(''):'')+indexes.map(i=>'interface '+(sw?ports[i]:'Gi0/0')+'\n '+(sw?(state.access[i]?'switchport mode access\n ':'')+'switchport access vlan '+state.assigned[i]:'ip address '+ips[0]+' 255.255.255.0')+'\n '+((sw?state.up[i]:state.router)?'no shutdown':'shutdown')).join('\n');
 }
 if(['config','port','vlan'].includes(mode)){
 if(sw&&/^vlan \d+$/.test(c)){
 const v=Number(c.slice(5));if(v<1||v>4094)return '% VLAN range is 1–4094';
 target=v;state.vlans[v]??='VLAN'+String(v).padStart(4,'0');mode='vlan';return
 }
 if(/^int(erface)? /.test(c)){
 const port=portKey(c.split(' ').slice(1).join(''));
 const i=sw?ports.findIndex(p=>p.toLowerCase()===port):port==='gi0/0'?0:-1;
 if(i<0)return '% No such interface';
 target=i;mode='port';return
 }}
 if(mode==='vlan'&&/^name [\w-]{1,32}$/.test(c)){state.vlans[target]=raw.split(/\s+/)[1];return}
 if(mode==='port'){
 if(['shutdown','no shutdown','shut','no shut'].includes(c)){
 if(sw)state.up[target]=c.startsWith('no');else state.router=c.startsWith('no');return
 }
 if(sw&&c==='switchport mode access'){state.access[target]=true;return}
 if(sw&&/^switchport access vlan \d+$/.test(c)){
 const v=Number(c.split(' ').pop());if(!state.vlans[v])return '% Create VLAN '+v+' first.';
 state.assigned[target]=v;return
 }}
 return invalid;
}
$('cli').onsubmit=e=>{
 e.preventDefault();const raw=$('cmd').value.trim();if(!raw)return;
 historyList.push(raw);cursor=historyList.length;
 const output=execute(raw);
 say($('log'),$('prompt').textContent+' '+raw,'typed');if(output)say($('log'),output);
 $('cmd').value='';render();$('screen').scrollTop=$('screen').scrollHeight;
};
$('cmd').onkeydown=e=>{
 if(e.key==='Tab'&&!e.shiftKey){const done=ios.complete($('cmd').value,mode,selected===0?'r':selected===1?'s':'p');if(done){e.preventDefault();$('cmd').value=done}return}
 if(['ArrowUp','ArrowDown'].includes(e.key)){
 e.preventDefault();cursor=Math.max(0,Math.min(historyList.length,cursor+(e.key==='ArrowUp'?-1:1)));$('cmd').value=historyList[cursor]||'';
 }};
$('screen').onclick=()=>$('cmd').focus();
$('clear').onclick=()=>{$('log').textContent='';$('cmd').focus()};
$('hint').onclick=()=>{$('tip').hidden=!$('tip').hidden;$('hint').lastChild.textContent=$('tip').hidden?'Show hint':'Hide hint'};
$('reset').onclick=async()=>{if(await ask('Reset this lab?',{text:'Every device returns to its starting configuration and the console clears.',ok:'Reset lab'})){state=sessions[lab]=lab?repairState():initial();historyList=[];select(1)}};
$('expand').onclick=()=>document.body.classList.toggle('full');
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.body.classList.remove('full')});
$('test').onclick=()=>{
 const hosts=[0,2,3,4];
 $('pairs').onclick=null;
 $('pairs').innerHTML=reachGrid(hosts.map(i=>names[i]),(a,b)=>{
 const x=hosts[a],y=hosts[b],down=[x,y].find(i=>!up(i));
 return reachable(x,y)?'':down!==undefined?names[down]+' link is down':state.assigned[x]!==state.assigned[y]?'Different VLANs, '+state.assigned[x]+' and '+state.assigned[y]:'Different subnets';
 });
 $('results').showModal();
};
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
calculate();$("lab").value=load("exercise")||0;$("lab").onchange();
