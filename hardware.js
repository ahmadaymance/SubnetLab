/* Printed name label. Width is estimated from the name so it works while the diagram is hidden. */
const nameTag=(name,sub='')=>{
  const w=name.length*8.6+16;
  return `<g class="tag"><rect class="tape" x="${-w/2}" width="${w}" height="20" rx="2"/><text class="nodeName" y="15">${name}</text><text class="sub" y="36">${sub}</text></g>`;
};
const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
/* In-app replacement for alert, confirm and prompt. Resolves to false, true or the typed text. */
function ask(title,{text='',ok='OK',cancel=true,value}={}){
  const get=id=>document.getElementById(id),box=get('ask'),input=get('askInput');
  get('askTitle').textContent=title;get('askText').textContent=text;get('askText').hidden=!text;
  get('askOk').textContent=ok;get('askCancel').hidden=!cancel;
  input.hidden=value===undefined;input.value=value??'';
  box.returnValue='';box.showModal();
  if(value===undefined)get('askOk').focus();else input.select();
  get('askCancel').onclick=()=>box.close();
  // Close events arrive late, so one from an earlier dialog can land while this one is open.
  return new Promise(done=>box.onclose=()=>{if(!box.open)done(box.returnValue==='ok'&&(value===undefined||input.value.trim()))});
}
const tell=text=>{ask('Check your settings',{text,cancel:false})};
/* A patch cord: shadow on the mat, jacket, then highlight. */
const cord=(path,state='',tint='')=>`<path class="cordShadow" d="${path}"/><path class="cable ${state}" ${tint&&`style="--jacket:${tint}"`} d="${path}"/><path class="shine ${state}" d="${path}"/>`;
/* Cable color of an access VLAN. VLAN 1 keeps the plain cord. */
const vlanTint=v=>v>1?['#ffcf9e','#7cc8ff','#ffa3c4','#c6b3ff','#9be8b5'][(v%10?v:v/10)%5]:'';
/* Draws a cable from one end to the other. */
const unroll=(el,options)=>{const n=el.getTotalLength();el.animate([{strokeDasharray:'0 '+n},{strokeDasharray:n+' 0'}],{duration:480,fill:'backwards',easing:'cubic-bezier(.3,0,.2,1)',...options})};
/* Shared device artwork, in a 110 × 78 local coordinate system. */
const hardware = (() => {
  const series=(n,make)=>Array.from({length:n},(_,i)=>make(i)).join('');
  const ports=series(8,i=>`<g transform="translate(${i*8.3-33} 3)">
    <rect width="7" height="7" rx="1" fill="#080f19" stroke="#78afbd" stroke-width=".55"/>
    <path d="M1 1h5v3H5v1H2V4H1Z" fill="#253541"/>
    <path d="M1 2h5" stroke="#caad67" stroke-width=".7"/>
    <rect class="led" y="9" width="3" height="1.5" rx=".6" fill="${i%3?'#68ffc9':'#ffcb63'}" style="animation-delay:-${i*.37}s"/>
  </g>`);
  const router=`<g class="device router">
    <ellipse cy="16" rx="42" ry="17" fill="#090812"/>
    <path d="M-41-10v24a41 16 0 0 0 82 0v-24" fill="url(#violetSide)" stroke="#9f82ee"/>
    <path d="M-41 9a41 16 0 0 0 82 0" stroke="#7148ce" stroke-width="5" fill="none"/>
    <path d="M-41 9a41 16 0 0 0 82 0" stroke="#e7ccff" stroke-width="1.6" fill="none"/>
    <g fill="#130e25">${series(12,i=>`<rect x="${-28+i*3}" y="${9-Math.pow((28-i*3)/13,2)}" width="1.7" height="7" rx=".8"/>`)}</g>
    <g transform="rotate(-11 22 11)"><rect x="14" y="8" width="17" height="6" rx="2" fill="#1e1548"/><circle class="led" cx="18" cy="11" r="1.4" fill="#83ffbb"/><path d="M22 11h6" stroke="#d2baff" stroke-width="1.5"/></g>
    <ellipse cy="-10" rx="41" ry="17.5" fill="url(#violetTop)" stroke="#e3d3ff" stroke-width="1.6"/>
    <ellipse cy="-10" rx="36" ry="14" fill="none" stroke="#f2e6ff" opacity=".42"/>
    <g transform="translate(0 -10) scale(1 .44) rotate(45)" fill="white">
    ${series(4,i=>`<path transform="rotate(${i*90})" d="M-3-5h6v-12h6L0-28l-9 11h6Z"/>`)}</g></g>`;
  const sw=`<g class="device switch">
    <path d="M-47 2h94v19l-4 3h-86l-4-3Z" fill="#041d22"/>
    <path d="M-47-3l13-19q1-2 4-2h60q3 0 4 2L47-3v5h-94Z" fill="url(#steelTop)" stroke="#8b9da2" stroke-width="1.2"/>
    <path d="M-46-3h92v20q0 3-3 3h-86q-3 0-3-3Z" fill="url(#steelSide)" stroke="#64777c"/>
    <rect x="-44" y="-.5" width="88" height="17.5" rx="2" fill="#11292e"/>
    ${ports}
    <g stroke="#5c8589" stroke-width="1.5"><path d="M-41 4h5m-5 3h5m-5 3h5m72-6h5m-5 3h5m-5 3h5"/></g>
    <path d="M-22-16h41l-6-4m9 10h-41l6 4" fill="none" stroke="#11282d" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M-43-3h86" stroke="#fff"/></g>`;
  const pc=`<g class="device pc">
    <path d="M-16 23h32l7 6v3h-46v-3Z" fill="#344775" stroke="#799ce9"/>
    <path d="M-9 12H9l3 14h-24Z" fill="url(#steel)"/>
    <rect x="-36" y="-30" width="72" height="49" rx="5" fill="url(#steel)" stroke="#abcaff" stroke-width="1.3"/>
    <rect x="-34.5" y="-29" width="69" height="43" rx="4" fill="#101d35"/>
    <g class="lcd"><rect x="-31.5" y="-26" width="63" height="37" rx="2" fill="url(#screenBlue)"/>
    <path d="M-31 8Q-14-19 3-5T32-20V11H-31" fill="#588aff" opacity=".42"/>
    <path d="M-31 8Q-14-19 3-5T32-20" stroke="#83ceff" fill="none" opacity=".42"/>
    <path d="M-13-15l8 7-8 7" stroke="white" fill="none" stroke-width="2.6" stroke-linejoin="round"/><path class="caret" d="M-1-1h13" stroke="white" stroke-width="2.6"/>
    <path d="M-31.5-24q0-2 2-2H2L-20 11h-11.5Z" fill="#fff" opacity=".1"/></g>
    <circle class="led" cx="29" cy="16" r="1.1" fill="#9affe6"/>
    <path d="M-29 27h49l6 8h-61Z" fill="#445d8e" stroke="#95b5f2"/><path d="M-28 30h46m-48 2h50" stroke="#12213c" stroke-width="1.4" stroke-dasharray="3 1"/>
    <ellipse rx="4" ry="5" cx="34" cy="30" fill="#819bcb"/></g>`;
  const gradients={
    violetSide:['#4b3083','#8e6adc','#523c9b','#251945'],
    violetTop:['#d1b9ff','#a683ff','#8761ed','#6645bc'],
    steelTop:['#ffffff','#dfe8ea','#bccacd','#94a6ab'],
    steelSide:['#dfe8ea','#8fa1a6','#a9b9bd','#75888d'],
    steel:['#cedfff','#7489b0','#445984','#698edc'],
    screenBlue:['#16376e','#214eba','#3477ed','#83ceff'],
    rackTop:['#b9bdf0','#8f93cf','#7074b4','#5b5f9e'],
    rackSide:['#50538c','#6f73b3','#494c84','#2f315f'],
    brickTop:['#ffc7ad','#f59a7b','#e07a5b','#c75f43'],
    shield:['#7a3355','#54203c','#3a1229','#260a1b'],
    radioTop:['#f2f9ff','#c5d7ea','#94abc6','#7890ae'],
    radioSide:['#3a5874','#27415a','#1c3248','#12243a']
  };
  document.body.insertAdjacentHTML('afterbegin',`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${Object.entries(gradients).map(([id,stops])=>`<linearGradient id="${id}" x2="100%" y2="${id.endsWith('Side')?0:100}%">${stops.map((color,i)=>`<stop offset="${i/3}" stop-color="${color}"/>`).join('')}</linearGradient>`).join('')}</defs></svg>`);
  return [router,sw,pc];
})();
hardware.push(...(()=>{
 const series=(n,make)=>Array.from({length:n},(_,i)=>make(i)).join('');
 const server=`<path d="M-38-20L-28-33H28L38-20Z" fill="url(#rackTop)" stroke="#d6deff" stroke-width="1.2"/><path d="M-20-24h40m-37-3.500h34" stroke="#4b4e8b" stroke-width="1.6"/>
 <path d="M-38-20H38V31q0 3-3 3h-70q-3 0-3-3Z" fill="#191a38" stroke="#a9aaff"/>
 ${series(3,i=>`<g transform="translate(-36 ${i*17.3-18.500})"><rect width="72" height="15.500" rx="2" fill="url(#rackSide)" stroke="#8d90cf" stroke-width=".8"/>
 ${series(5,k=>`<rect x="${7+k*8}" y="2.500" width="6.500" height="10.500" rx="1" fill="#171936" stroke="#8083c4" stroke-width=".6"/><path d="M${8.500+k*8} 10.500h3.500" stroke="#c9ccff" stroke-width=".9"/>`)}
 <path d="M3 3v9.500M69 3v9.500" stroke="#c9ccff" stroke-width="1.6" stroke-linecap="round"/>
 <circle class="led" cx="53" cy="7.700" r="2" fill="#9cff85" style="animation-delay:-${i*.7}s"/><circle class="led" cx="60" cy="7.700" r="2" fill="#71d4ff" style="animation-delay:-${i*.5+.3}s"/></g>`)}`;
 const brick=(x,y,w,k)=>`<rect x="${x+.7}" y="${y+.7}" width="${w-1.4}" height="10.600" rx="1.2" fill="${['#e9694c','#d9573c','#f07b5c'][k%3]}"/><path d="M${x+2} ${y+2}h${w-4}" stroke="#ffb79c" stroke-width=".9" opacity=".8"/>`;
 const firewall=`<path d="M-39-22L-31-33H31L39-22Z" fill="url(#brickTop)" stroke="#ffd2bd" stroke-width="1.2"/><path d="M-13-22l4-11M13-22l-4-11" stroke="#a5452f" stroke-width="1.4"/>
 <rect x="-39" y="-22" width="78" height="49" rx="2" fill="#6d2231" stroke="#ffb397"/>
 ${series(4,r=>r%2?brick(-38,r*12-21.500,13,r)+series(2,k=>brick(k*25.500-25,r*12-21.500,25,r+k+1))+brick(26,r*12-21.500,12,r+1):series(3,k=>brick(k*25.300-38,r*12-21.500,25.300,r+k)))}
 <path class="shield" d="M0-22L22-14V4Q22 21 0 35Q-22 21-22 4V-14Z" fill="url(#shield)" stroke="#ffc992" stroke-width="2.2"/><path d="M0-18.500L18.500-11.500V4Q18.500 18 0 30.500Z" fill="#fff" opacity=".08"/>
 <path d="M-10 4l7 8L11-5" fill="none" stroke="#ffc46f" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/>`;
 const wifi=`<g stroke-linecap="round"><path d="M-33 5L-40-27M33 5L40-27" stroke="#3b5570" stroke-width="7"/><path d="M-33 5L-40-27M33 5L40-27" stroke="#c9def2" stroke-width="4"/></g>
 <path d="M-46 13l12-14h68l12 14Z" fill="url(#radioTop)" stroke="#f3faff" stroke-width="1.2"/><path d="M-24 8h48m-44-4h40" stroke="#6d86a3" stroke-width="1.3"/>
 <path d="M-46 13h92v12q0 4-4 4h-84q-4 0-4-4Z" fill="url(#radioSide)" stroke="#8fb0cc"/>
 ${series(6,i=>`<rect class="led" x="${i*9-35}" y="20" width="4.500" height="2.600" rx="1" fill="#71ffef" style="animation-delay:-${i*.41}s"/>`)}<circle cx="33" cy="21" r="2.600" fill="#0c1a2b" stroke="#71eeff"/>
 <g fill="none" stroke="#71eeff" stroke-linecap="round" stroke-width="4"><path class="beam" d="M-7-9Q0-16 7-9"/><path class="beam" d="M-14-16Q0-29 14-16"/><path class="beam" d="M-21-23Q0-42 21-23"/></g><circle cy="-3" r="3" fill="#71eeff"/>`;
 const laptop=`<rect x="-34" y="-31" width="68" height="47" rx="4.500" fill="url(#steel)" stroke="#dfe5ff" stroke-width="1.2"/><rect x="-32" y="-29" width="64" height="43" rx="3" fill="#15122c"/>
 <g class="lcd"><rect x="-29.500" y="-25.500" width="59" height="37" rx="1.500" fill="url(#violetTop)"/><path d="M-29.500 11.500V2Q-12-14 4-3T29.500-13V11.500Z" fill="#5b35c4" opacity=".45"/><path d="M-13-15l8 7-8 7" fill="none" stroke="#fff" stroke-width="2.600" stroke-linejoin="round"/><path class="caret" d="M-1-1h13" stroke="#fff" stroke-width="2.600"/><path d="M-29.500-25.500H4L-16 11.500h-13.500Z" fill="#fff" opacity=".12"/></g><circle cy="-27.300" r=".9" fill="#8a86b8"/>
 <path d="M-34 16h68l11 12h-90Z" fill="url(#rackTop)" stroke="#e3e6ff" stroke-width="1.1"/><path d="M-30 18.500h60m-62.500 2.700h65m-67.500 2.700h70" stroke="#2f315f" stroke-width="1.800" stroke-dasharray="3.200 1"/><path d="M-9 25.700h18l.6 1.800h-19.200Z" fill="#4b4e8b"/>
 <path d="M-45 28h90v2q0 3-3 3h-84q-3 0-3-3Z" fill="url(#rackSide)" stroke="#a9aaff" stroke-width=".8"/>`;
 return [server,firewall,wifi,laptop];
})().map(art=>`<g class="device">${art}</g>`));
