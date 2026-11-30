
const G='#2d5a3d',R='#c0392b',INK='#23332a';
/* ---------- PIP ---------- */
function pip(o={}){
 const sx=o.squash?1.12:1, sy=o.squash?0.86:(o.stretch?1.1:1);
 let eyes='';
 if(o.eyes==='happy')eyes=`<path d="M78 98 q8 -10 16 0 M106 98 q8 -10 16 0" stroke="${INK}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
 else if(o.eyes==='wide')eyes=`<circle cx="86" cy="96" r="9" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="114" cy="96" r="9" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="87" cy="97" r="4" fill="${INK}"/><circle cx="115" cy="97" r="4" fill="${INK}"/>`;
 else if(o.eyes==='up')eyes=`<circle cx="86" cy="96" r="6" fill="${INK}"/><circle cx="114" cy="96" r="6" fill="${INK}"/><circle cx="88" cy="93" r="2" fill="#fff"/><circle cx="116" cy="93" r="2" fill="#fff"/>`;
 else if(o.eyes==='closed')eyes=`<path d="M79 97 h14 M107 97 h14" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
 else eyes=`<circle cx="86" cy="98" r="6" fill="${INK}"/><circle cx="114" cy="98" r="6" fill="${INK}"/><circle cx="88" cy="96" r="2" fill="#fff"/><circle cx="116" cy="96" r="2" fill="#fff"/>`;
 let mouth={smile:`<path d="M90 114 q10 10 20 0" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>`,
  big:`<path d="M86 112 q14 18 28 0 z" fill="${INK}"/><path d="M93 118 q7 5 14 0" fill="#e9877a"/>`,
  wobble:`<path d="M88 118 q4 -5 8 0 t8 0 t8 0" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>`,
  o:`<ellipse cx="100" cy="117" rx="6" ry="7" fill="${INK}"/>`,
  flat:`<path d="M92 116 h16" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`}[o.mouth||'smile'];
 let arms={down:`<path d="M52 120 q-14 14 -8 30 M148 120 q14 14 8 30"/>`,
  up:`<path d="M54 108 q-22 -18 -18 -44 M146 108 q22 -18 18 -44"/>`,
  scratch:`<path d="M52 120 q-14 14 -8 30 M146 104 q26 -6 14 -40"/>`,
  thumb:`<path d="M52 120 q-14 14 -8 30 M148 118 q24 0 26 -18"/>`,
  cover:`<path d="M58 112 q-6 -24 22 -24 M142 112 q6 -24 -22 -24"/>`,
  point:`<path d="M52 120 q-14 14 -8 30 M148 116 q20 -4 40 -2"/>`}[o.arms||'down'];
 let hand='';
 if(o.arms==='thumb')hand=`<circle cx="175" cy="98" r="8" fill="#9fdcc0" stroke="${INK}" stroke-width="3"/><path d="M175 90 v-10" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
 let extra='';
 if(o.sparkle)extra+=`<path d="M30 40 l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4 l10 -4z M170 34 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3z" fill="#f2b84b"/>`;
 if(o.sweat)extra+=`<path d="M150 70 q8 12 0 18 q-8 -6 0 -18z" fill="#7fb8e0" stroke="${INK}" stroke-width="2"/>`;
 if(o.dots)extra+=`<circle cx="150" cy="44" r="5" fill="${INK}" opacity=".35"/><circle cx="166" cy="34" r="6" fill="${INK}" opacity=".55"/><circle cx="184" cy="24" r="7" fill="${INK}" opacity=".8"/>`;
 if(o.bubble)extra+=`<g><rect x="120" y="6" width="${o.bubble.length*11+20}" height="34" rx="10" fill="#fff" stroke="${INK}" stroke-width="2.5"/><text x="${130}" y="29" font-size="18" font-weight="700" fill="${INK}" font-family="Inter,Arial">${o.bubble}</text></g>`;
 if(o.paper)extra+=`<g transform="rotate(-8 40 150)"><rect x="14" y="120" width="44" height="56" rx="4" fill="#fff" stroke="${INK}" stroke-width="3"/><path d="M22 136 h28 M22 146 h28 M22 156 h20" stroke="#bbb" stroke-width="3"/></g>`;
 const lean=o.lean||0;
 return `<svg viewBox="0 0 200 230"><ellipse cx="100" cy="214" rx="${o.squash?52:42}" ry="8" fill="#000" opacity=".08"/>
 <g transform="translate(100 205) rotate(${lean}) scale(${sx} ${sy}) translate(-100 -205)">
 <g stroke="${INK}" stroke-width="7" fill="none" stroke-linecap="round">${arms}</g>${hand}
 <path d="M100 30 v-14" stroke="${INK}" stroke-width="4"/><path d="M100 18 q16 -14 22 0 q-12 8 -22 0z" fill="#6fb98f" stroke="${INK}" stroke-width="2.5"/>
 <rect x="50" y="34" width="100" height="168" rx="50" fill="#9fdcc0" stroke="${INK}" stroke-width="4"/>
 <rect x="62" y="70" width="76" height="62" rx="24" fill="#e9f7ef"/>
 ${eyes}${mouth}
 <ellipse cx="72" cy="114" rx="7" ry="4" fill="#f4a9a0" opacity=".7"/><ellipse cx="128" cy="114" rx="7" ry="4" fill="#f4a9a0" opacity=".7"/>
 <path d="M76 140 l24 22 l24 -22" stroke="${G}" stroke-width="4" fill="none"/>
 <rect x="74" y="160" width="52" height="22" rx="4" fill="#fff" stroke="${INK}" stroke-width="2.5"/><text x="100" y="176" font-size="11" text-anchor="middle" font-weight="800" fill="${G}" font-family="Inter,Arial">INTERN</text>
 </g>${extra}</svg>`;
}
/* ---------- PEOPLE ---------- */
function person(p,o={}){
 const skin=p.skin, brow=o.brow||'flat';
 const bw={flat:`<path d="M80 92 h16 M104 92 h16"/>`,up:`<path d="M80 88 q8 -6 16 -2 M104 86 q8 -4 16 2"/>`,worry:`<path d="M80 92 l16 -5 M120 92 l-16 -5"/>`,raise:`<path d="M80 92 h16 M104 84 q8 -6 16 0"/>`,knit:`<path d="M80 88 l16 6 M120 88 l-16 6"/>`}[brow];
 let eyes=o.eyes==='happy'?`<path d="M82 104 q6 -7 12 0 M106 104 q6 -7 12 0" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>`
  : o.eyes==='squint'?`<path d="M82 103 h12 M106 103 h12" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`
  : o.eyes==='wide'?`<circle cx="88" cy="103" r="6" fill="#fff" stroke="${INK}" stroke-width="2.5"/><circle cx="112" cy="103" r="6" fill="#fff" stroke="${INK}" stroke-width="2.5"/><circle cx="88" cy="103" r="2.6" fill="${INK}"/><circle cx="112" cy="103" r="2.6" fill="${INK}"/>`
  : `<circle cx="88" cy="103" r="4.5" fill="${INK}"/><circle cx="112" cy="103" r="4.5" fill="${INK}"/>`;
 let mouth={smile:`<path d="M90 122 q10 9 20 0" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`,
  grin:`<path d="M87 119 q13 16 26 0z" fill="${INK}"/>`, flat:`<path d="M92 123 h16" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`,
  frown:`<path d="M91 126 q9 -7 18 0" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`,
  o:`<ellipse cx="100" cy="124" rx="5" ry="6" fill="${INK}"/>`, side:`<path d="M92 123 q10 2 18 -4" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`}[o.mouth||'smile'];
 const tilt=o.tilt||0;
 return `<svg viewBox="0 0 200 230"><g transform="rotate(${tilt} 100 200)">
  ${p.back||''}
  <path d="M38 230 q0 -70 62 -72 q62 2 62 72z" fill="${p.top}" stroke="${INK}" stroke-width="4"/>${p.collar||''}
  <rect x="90" y="140" width="20" height="22" fill="${skin}" stroke="${INK}" stroke-width="3"/>
  <ellipse cx="100" cy="106" rx="40" ry="44" fill="${skin}" stroke="${INK}" stroke-width="4"/>
  ${p.hair||''}${p.glasses||''}
  <g stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round">${bw}</g>${eyes}${mouth}
  <ellipse cx="76" cy="118" rx="6" ry="3.5" fill="#e98f80" opacity=".5"/><ellipse cx="124" cy="118" rx="6" ry="3.5" fill="#e98f80" opacity=".5"/>
  </g>${o.prop||''}${o.extra||''}</svg>`;
}
const MAR={skin:'#b77b55',top:'#3f7a56',
 back:`<circle cx="100" cy="52" r="22" fill="#2a1d17" stroke="${INK}" stroke-width="4"/><path d="M110 40 l22 -18" stroke="#f2b84b" stroke-width="5" stroke-linecap="round"/>`,
 hair:`<path d="M60 104 q-6 -48 40 -52 q46 4 40 52 q-8 -30 -40 -34 q-30 2 -40 34z" fill="#2a1d17" stroke="${INK}" stroke-width="3"/><circle cx="62" cy="108" r="5" fill="#f2b84b"/>`,
 collar:`<path d="M80 162 l20 30 l20 -30" fill="#f3ede6" stroke="${INK}" stroke-width="3"/>`};
const WALT={skin:'#f1c9a8',top:'#8a6a4a',
 hair:`<path d="M62 96 q-4 -26 14 -30 M138 96 q4 -26 -14 -30" stroke="#d9d9d9" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M76 66 q24 -14 48 0" stroke="#d9d9d9" stroke-width="6" fill="none" stroke-linecap="round"/>`,
 glasses:`<g fill="none" stroke="${INK}" stroke-width="3"><circle cx="88" cy="103" r="11"/><circle cx="112" cy="103" r="11"/><path d="M99 103 h2 M77 101 l-15 -3 M123 101 l15 -3"/></g>`,
 collar:`<path d="M70 168 l30 40 l30 -40" fill="#e9e2d6" stroke="${INK}" stroke-width="3"/><path d="M96 176 l4 6 l4 -6 l-2 26 h-4z" fill="${R}"/>`};
const mug=`<g><rect x="140" y="170" width="34" height="38" rx="5" fill="#fff" stroke="${INK}" stroke-width="3"/><path d="M174 178 q12 0 12 10 q0 10 -12 10" fill="none" stroke="${INK}" stroke-width="3"/><path d="M150 160 q-4 -8 2 -14 M162 160 q-4 -8 2 -14" stroke="#aaa" stroke-width="2.5" fill="none"/><text x="157" y="194" font-size="11" text-anchor="middle" fill="${G}">🌿</text></g>`;
const phone=`<rect x="136" y="92" width="22" height="40" rx="5" fill="${INK}"/><path d="M150 140 q14 16 6 40" stroke="${INK}" stroke-width="8" fill="none" stroke-linecap="round"/>`;
const fist=`<path d="M160 230 q-6 -60 14 -90" stroke="${INK}" stroke-width="10" fill="none" stroke-linecap="round"/><circle cx="176" cy="132" r="13" fill="#b77b55" stroke="${INK}" stroke-width="3"/><path d="M162 46 l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4 l10 -4z" fill="#f2b84b"/>`;
const hmm=`<text x="150" y="60" font-size="34" font-weight="800" fill="${R}" font-family="Inter,Arial">?</text>`;
const paperHeld=(rot=0)=>`<g transform="rotate(${rot} 150 180)"><rect x="128" y="140" width="56" height="72" rx="3" fill="#fff" stroke="${INK}" stroke-width="3"/><path d="M136 154 h40 M136 164 h40 M136 174 h30 M136 186 h36" stroke="#bbb" stroke-width="3"/><rect x="150" y="192" width="8" height="14" fill="${R}"/></g>`;
const printer=`<text x="22" y="56" font-size="15" fill="#5b6b60" font-family="Inter,Arial">*whirr*</text>`;
/* ---------- FROND ---------- */
function frond(o={}){
 const n=o.leaves??3, droop=o.droop?1:0, pot=o.pot||'clay';
 let leaves='';
 for(let i=0;i<n;i++){const y=150-i*24, s=i%2?1:-1, ang=droop?(s*55):(s*-22), len=46-i*3;
  leaves+=`<g transform="translate(100 ${y}) rotate(${ang})"><path d="M0 0 q${s*len*0.5} -16 ${s*len} 0 q${-s*len*0.5} 14 ${-s*len} 0z" fill="#5aa874" stroke="${INK}" stroke-width="2.5"/></g>`;
  if(n>3 && i<n-1) leaves+=`<g transform="translate(100 ${y-8}) rotate(${droop?(-s*55):(-s*-22)})"><path d="M0 0 q${-s*len*0.45} -14 ${-s*len*0.9} 0 q${s*len*0.45} 12 ${s*len*0.9} 0z" fill="#6fbb86" stroke="${INK}" stroke-width="2.5"/></g>`;}
 const top=150-(n-1)*24-18;
 const stem=droop?`<path d="M100 172 Q100 ${top+40} ${118} ${top+30}" stroke="${G}" stroke-width="6" fill="none" stroke-linecap="round"/>`:`<path d="M100 172 V${top}" stroke="${G}" stroke-width="6" stroke-linecap="round"/>`;
 const hx=droop?118:100, hy=droop?top+30:top;
 const head=`<circle cx="${hx}" cy="${hy}" r="13" fill="#7cc694" stroke="${INK}" stroke-width="3"/>`;
 const face=head+(o.face==='happy'?`<path d="M${hx-9} ${hy} q4 -5 8 0 M${hx+1} ${hy} q4 -5 8 0" stroke="${INK}" stroke-width="3" fill="none"/>`
   : o.face==='sad'?`<circle cx="${hx-5}" cy="${hy+2}" r="3" fill="${INK}"/><circle cx="${hx+5}" cy="${hy+2}" r="3" fill="${INK}"/><path d="M${hx-4} ${hy+11} q4 -4 8 0" stroke="${INK}" stroke-width="2.5" fill="none"/>`
   : `<circle cx="${hx-5}" cy="${hy}" r="3" fill="${INK}"/><circle cx="${hx+5}" cy="${hy}" r="3" fill="${INK}"/>`);
 const potSvg=pot==='gold'?`<path d="M64 172 h72 l-10 46 h-52z" fill="#f2b84b" stroke="${INK}" stroke-width="4"/><path d="M60 168 h80 v12 h-80z" fill="#e0a12f" stroke="${INK}" stroke-width="4"/><text x="100" y="206" font-size="14" text-anchor="middle" font-weight="800" fill="${INK}" font-family="Inter,Arial">★ FRI ★</text>`
   :`<path d="M64 172 h72 l-10 46 h-52z" fill="#c8683f" stroke="${INK}" stroke-width="4"/><path d="M60 168 h80 v12 h-80z" fill="#b65a33" stroke="${INK}" stroke-width="4"/>`;
 let extra='';
 if(o.newleaf)extra=`<circle cx="140" cy="${150-(n-1)*24}" r="16" fill="none" stroke="#f2b84b" stroke-width="3" stroke-dasharray="4 5"/><text x="150" y="${150-(n-1)*24-20}" font-size="16" font-weight="800" fill="${G}" font-family="Inter,Arial">+1</text>`;
 if(o.sparkle)extra+=`<path d="M36 60 l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4 l10 -4z M168 48 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3z" fill="#f2b84b"/>`;
 if(o.drop)extra+=`<path d="M150 120 q7 11 0 16 q-7 -5 0 -16z" fill="#7fb8e0" stroke="${INK}" stroke-width="2"/>`;
 if(o.bubble)extra+=`<rect x="118" y="4" width="80" height="44" rx="10" fill="#e7efe8" stroke="${G}" stroke-width="2.5"/><text x="158" y="22" font-size="14" text-anchor="middle" font-weight="700" fill="${G}" font-family="Inter,Arial">${o.bubble}</text>`;
 return `<svg viewBox="0 0 200 230"><ellipse cx="100" cy="220" rx="44" ry="6" fill="#000" opacity=".08"/>${stem}${leaves}${face}${potSvg}${extra}</svg>`;
}
