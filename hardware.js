/* Printed name label. Width is estimated from the name so it works while the diagram is hidden. */
const nameTag=(name,sub='')=>{
  const w=name.length*8.6+16;
  return `<g class="tag"><rect class="tape" x="${-w/2}" width="${w}" height="20" rx="2"/><text class="nodeName" y="15">${name}</text><text class="sub" y="36">${sub}</text></g>`;
};
const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
/* A patch cord: shadow on the mat, jacket, then highlight. */
const cord=(path,state='')=>`<path class="cordShadow" d="${path}"/><path class="cable ${state}" d="${path}"/><path class="shine ${state}" d="${path}"/>`;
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
    <rect x="-31.5" y="-26" width="63" height="37" rx="2" fill="url(#screenBlue)"/>
    <path d="M-31 8Q-14-19 3-5T32-20V11H-31" fill="#588aff" opacity=".42"/>
    <path d="M-31 8Q-14-19 3-5T32-20" stroke="#83ceff" fill="none" opacity=".42"/>
    <path d="M-13-15l8 7-8 7m12 0h13" stroke="white" fill="none" stroke-width="2.6" stroke-linejoin="round"/>
    <circle cx="29" cy="16" r="1.1" fill="#9affe6"/>
    <path d="M-29 27h49l6 8h-61Z" fill="#445d8e" stroke="#95b5f2"/><path d="M-28 30h46m-48 2h50" stroke="#12213c" stroke-width="1.4" stroke-dasharray="3 1"/>
    <ellipse rx="4" ry="5" cx="34" cy="30" fill="#819bcb"/></g>`;
  const gradients={
    violetSide:['#4b3083','#8e6adc','#523c9b','#251945'],
    violetTop:['#d1b9ff','#a683ff','#8761ed','#6645bc'],
    steelTop:['#ffffff','#dfe8ea','#bccacd','#94a6ab'],
    steelSide:['#dfe8ea','#8fa1a6','#a9b9bd','#75888d'],
    steel:['#cedfff','#7489b0','#445984','#698edc'],
    screenBlue:['#16376e','#214eba','#3477ed','#83ceff']
  };
  document.body.insertAdjacentHTML('afterbegin',`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${Object.entries(gradients).map(([id,stops])=>`<linearGradient id="${id}" x2="100%" y2="${id.endsWith('Side')?0:100}%">${stops.map((color,i)=>`<stop offset="${i/3}" stop-color="${color}"/>`).join('')}</linearGradient>`).join('')}</defs></svg>`);
  return [router,sw,pc];
})();
hardware.push(...[
 `<path d="M-32-23L-21-32H23L32-23V29H-32Z" fill="#7876ae" stroke="#d6deff"/>`+
 [0,1,2].map(i=>`<g transform="translate(-33 ${i*18-23})"><rect width="66" height="17" rx="3" fill="#323254" stroke="#a9aaff"/><path d="M6 5h29m-29 4h29m-29 4h29" stroke="#13162e" stroke-width="2"/><circle class="led" cx="56" cy="8" r="2.5" fill="#9cff85"/><circle cx="47" cy="8" r="2" fill="#aeabff"/></g>`).join(''),
 `<rect x="-37" y="-24" width="74" height="48" rx="4" fill="#e55c42" stroke="#ffb397"/><path d="M-37-8h74M-37 8h74M-16-24v16m32-16v16M0-8V8M-16 8v16M16 8v16" stroke="#782638" stroke-width="3"/><path d="M0-16L19-9V5Q19 18 0 30Q-19 18-19 5V-9Z" fill="#512139" stroke="#ffc992" stroke-width="2"/><path d="M-9 4l7 7L10-3" fill="none" stroke="#ffbf71" stroke-width="4"/>`,
 `<path d="M-32 7L-39-28M32 7L39-28" stroke="#bad8f5" stroke-width="5" stroke-linecap="round"/><path d="M-43 12l11-13h64l11 13v15h-86Z" fill="url(#steel)" stroke="#def5ff"/><rect x="-42" y="12" width="84" height="15" rx="2" fill="#1c354b"/><path d="M-28 20h55" stroke="#71ffef" stroke-dasharray="4 5" stroke-width="3" class="led"/><path d="M-21-19Q0-38 21-19M-14-11Q0-24 14-11M-7-4Q0-11 7-4" fill="none" stroke="#71eeff" stroke-linecap="round" stroke-width="4"/><circle cy="3" r="3" fill="#71eeff"/>`,
 `<rect x="-32" y="-27" width="64" height="43" rx="4" fill="#1d1a37" stroke="#c0caf4" stroke-width="2"/><rect x="-28" y="-23" width="56" height="35" fill="url(#violetTop)"/><path d="M-13-13l7 7-7 7m12 0h12" fill="none" stroke="white" stroke-width="2.5"/><path d="M-32 16h64l10 11v3h-84v-3Z" fill="url(#steel)" stroke="#c5cffa"/><path d="M-29 19h58m-61 3h64" stroke="#293558" stroke-width="2" stroke-dasharray="3 1"/>`
].map(art=>`<g class="device">${art}</g>`));
