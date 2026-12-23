function packetPlayer({valid,network,engine,draw,saveNet,stopWire,inspect}){
 const panel=$('player'),board=$('map');
 let trail,hopTtl;
 let result,index=0,frame,playing=false,elapsed=0,last=0,marker,segmentPath,reverse;
 const dhcp=()=>$('protocol').value==='dhcp';
 function pause(){
   cancelAnimationFrame(frame);playing=false;last=0;$('play').textContent='Play';
 }
 function clear(){
   $('layers').hidden=true;hopTtl=null;
   pause();marker?.remove();marker=null;segmentPath=null;trail?.remove();trail=null;
   board.querySelectorAll('.lit').forEach(el=>el.classList.remove('lit'));
 }
 function close(){
   if(panel.hidden)return;
   clear();panel.hidden=true;$('studio').classList.remove('watching');
   $('simulate').setAttribute('aria-pressed','false');$('simulate').querySelector('span').textContent='Simulation';
   board.removeAttribute('inert');$('input').disabled=!$('ps').textContent;
   inspect();
 }
 function status(text,failed=false){
   $('status').textContent=text;$('status').classList.toggle('bad',failed);
 }
 function prepare(){
   clear();index=elapsed=0;$('events').replaceChildren();$('played').style.width='0%';
   const protocol=$('protocol').value,app=['dns','http'].includes(protocol);
   $('response').hidden=true;$('response').textContent='';$('queryLabel').hidden=!app;
   $('destLabel').hidden=protocol!=='icmp';
   const src=network().nodes.find(d=>d.id===+$('origin').value);
   result=!src?{error:'Add a PC or laptop in the builder.',events:[]}:
     app?applicationTrace(engine,src,protocol,$('query').value,valid):
     protocol==='wifi'?association(src):dhcp()?engine.dhcp(src):
     !$('dest').value?{error:'Configure another IPv4 endpoint first.',events:[]}:engine.trace(src,$('dest').value);
   $('play').disabled=$('step').disabled=!result.events.length;
   if(!result.events.length)status(result.error||'Local delivery',!!result.error);
   else status(result.events.length+' events · '+(dhcp()?'The final ACK applies the lease.':'Ready for playback'));
 }
 function association(src){
   const link=network().links.find(l=>l.some(([id])=>id===src.id));
   const ap=network().nodes.find(n=>n.model===5&&link?.some(([id,i])=>id===n.id&&i===0));
   if(src.model!==6||!ap||!ap.ports[0].up)return {events:[],error:'Join a laptop to a Wi-Fi network in the inspector first.'};
   const events=['Probe request','Probe response','Association request','Association response'].map((kind,i)=>({
     kind,from:i%2?ap:src,to:i%2?src:ap,link,out:'802.11',in:ap.ssid,air:true
   }));
   return {events,message:'Associated with '+ap.ssid};
 }
 function destinations(){
   const opts=network().nodes.filter(d=>d.id!==+$('origin').value).flatMap(d=>d.ports.filter(p=>p.ip).map(p=>new Option(d.name+' · '+p.ip,p.ip)));
   $('dest').replaceChildren(...opts);$('dest').selectedIndex=opts.length-1;
   prepare();
 }
 function open(){
   stopWire();draw();$('board').classList.remove('large');panel.hidden=false;
   $('studio').classList.add('watching');$('simulate').setAttribute('aria-pressed','true');
   $('simulate').querySelector('span').textContent='Exit simulation';board.setAttribute('inert','');$('input').disabled=true;
   const clients=network().nodes.filter(d=>d.t===2).sort((a,b)=>Number(b.model===6)-Number(a.model===6));
   $('origin').replaceChildren(...clients.map(d=>new Option(d.name+' · '+(d.ports[0].ip||'Unassigned'),d.id)));
   destinations();
 }
 const packetColor=h=>h.air?'#69d9ff':h.kind.startsWith('DNS')?'#f5b55e':h.kind.startsWith('TCP')?'#70b7ff':h.kind.startsWith('HTTP')?'#c395ff':h.kind.includes('DHCP')?'#ffce75':h.kind.includes('reply')?'#bf9cff':'#50ebc4';
 const overAir=h=>h.link&&board.querySelector('[data-link="'+network().links.indexOf(h.link)+'"]')?.classList.contains('air');
 // The packet's headers, outermost first.
 function layers(h){
   const stack=[[overAir(h)?'Wi-Fi':'Ethernet',h.out+' to '+h.in]];
   if(h.src)stack.push(['IPv4',h.src+' to '+h.dst,'TTL '+h.ttl]);
   stack.push(h.addr?['DHCP',h.kind.replace('DHCP ',''),h.addr]:[/^(DNS|TCP|HTTP|DHCP)/.exec(h.kind)?.[0]||(h.air?'802.11':'ICMP'),h.kind.replace(/^(DNS|TCP|HTTP|DHCP) /,'')]);
   $('layers').innerHTML=stack.map(([name,text,note])=>`<div class="layer"><b>${name}</b><span>${escaped(text)}</span>${note?`<em>${note}</em>`:''}`).join('')+'</div>'.repeat(stack.length);
   $('layers').style.setProperty('--packet',packetColor(h));$('layers').hidden=false;
   if(hopTtl!=null&&h.ttl!==hopTtl&&h.src&&!calm())$('layers').querySelector('em')?.animate([{transform:'scale(1.5)'},{transform:'none'}],{duration:350,easing:'ease-out'});
   hopTtl=h.ttl;
 }
 function begin(h){
   board.querySelectorAll('.lit').forEach(el=>el.classList.remove('lit'));
   trail?.remove();trail=null;
   if(h.detail){
     marker?.remove();marker=null;
     const ring=board.querySelector('[data-node="'+h.from.id+'"] .ring');
     ring.parentNode.classList.add('lit');
     ring.parentNode.dataset.verdict=h.kind;
     if(h.kind==='Blocked'&&!calm())ring.parentNode.querySelector('.device').animate([0,-6,6,-4,4,0].map(x=>({transform:'translateX('+x+'px)'})),{duration:380});
     segmentPath=ring;
     status(h.from.name+' · '+h.kind+' · '+h.detail,h.kind==='Blocked');
     return;
   }
   const g=board.querySelector('[data-link="'+network().links.indexOf(h.link)+'"]');
   g.classList.add('lit');segmentPath=g.firstElementChild;reverse=h.link[0][0]!==h.from.id;
   trail=document.createElementNS('http://www.w3.org/2000/svg','path');
   trail.setAttribute('class','trail');trail.setAttribute('pathLength','1');trail.setAttribute('d',segmentPath.getAttribute('d'));
   trail.style.stroke=packetColor(h);g.append(trail);
   if(!marker){
     board.insertAdjacentHTML('beforeend','<g id="envelope"><rect x="-15" y="-10" width="30" height="20" rx="4" fill="currentColor" stroke="#fff"/><path d="M-14 -8L0 2 14 -8" fill="none" stroke="#112238" stroke-width="2.5"/></g>');
     marker=$('envelope');
   }
   marker.style.color=packetColor(h);layers(h);
   status(h.kind+' · '+h.from.name+' → '+h.to.name);
 }
 function render(t){
   if(!marker)return;
   const pos=segmentPath.getPointAtLength(segmentPath.getTotalLength()*(reverse?1-t:t));
   marker.setAttribute('transform','translate('+pos.x+' '+pos.y+')');
   if(trail)trail.style.strokeDasharray=reverse?'0 '+(1-t)+' '+t+' 0':t+' 1';
 }
 function complete(h){
   index++;elapsed=0;segmentPath=null;
   if(h.link&&!calm())board.querySelector('[data-node="'+h.to.id+'"] .ring').animate([{stroke:packetColor(h),strokeWidth:7},{stroke:'transparent',strokeWidth:2}],{duration:500,easing:'ease-out'});
   const item=document.createElement('div');
   if(!h.detail)item.style.setProperty('--packet',packetColor(h));
   if(h.detail){
     item.dataset.verdict=h.kind;
     if(h.kind==='NAT outbound'){h.from.lastNat=h.detail+' (last packet)';saveNet()}
   }
   item.textContent=h.detail?index+'  '+h.kind+' · '+h.from.name:index+'  '+h.kind+' · '+h.from.name+' → '+h.to.name;
   const detail=document.createElement('div');
   const air=overAir(h);
   detail.textContent=h.air?'Wi-Fi · '+h.in:h.detail||(air?'Wi-Fi · ':'')+h.out+' → '+h.in+'\n'+(h.addr?'Server '+h.server+' · Lease '+h.addr:h.src+' → '+h.dst+' · TTL '+h.ttl);
   if(h.payload)detail.textContent+='\n'+h.payload;
   item.append(detail);$('events').append(item);$('events').scrollTop=$('events').scrollHeight;
   $('played').style.width=100*index/result.events.length+'%';
   if(index===result.events.length){
     pause();$('step').disabled=true;$('play').textContent='Replay';
     if(result.commit){status(result.commit());saveNet();draw();marker=null;
       const pc=network().nodes.find(d=>d.id===+$('origin').value);
       $('origin').selectedOptions[0].textContent=pc.name+' · '+pc.ports[0].ip;
     }else{
       status(result.error||result.message||'Echo reply received · '+index+' events',!!result.error);
       if(result.page!==undefined){$('response').hidden=false;$('response').textContent=result.page}
     }
   }else if(!playing&&!h.detail)status('Event '+index+' of '+result.events.length+' · '+h.to.name+' received '+h.kind);
 }
 function tick(now){
   const h=result.events[index];if(!h)return;
   if(!segmentPath)begin(h);
   if(last)elapsed+=Math.min(now-last,80)*Number($('speed').value);
   last=now;
   render(matchMedia('(prefers-reduced-motion: reduce)').matches?1:Math.min(elapsed/950,1));
   if(elapsed>=1100)complete(h);
   if(playing)frame=requestAnimationFrame(tick);
 }
 $('play').onclick=()=>{
   if(playing)return pause();
   if(index===result.events.length)prepare();
   if(!result.events.length)return;
   playing=true;$('play').textContent='Pause';frame=requestAnimationFrame(tick);
 };
 $('step').onclick=()=>{
   pause();const h=result.events[index];if(!h)return;
   begin(h);render(1);complete(h);
 };
 $('origin').onchange=destinations;$('dest').onchange=prepare;
 $('query').oninput=prepare;
 $('protocol').onchange=()=>{if($('protocol').value==='wifi'){
 const laptop=network().nodes.find(d=>d.model===6);if(laptop)$('origin').value=laptop.id;
 }destinations()};$('restart').onclick=prepare;
 $('simulate').onclick=()=>panel.hidden?open():close();
 $('exitSim').onclick=close;
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden)close()},true);
 return {close};
}
