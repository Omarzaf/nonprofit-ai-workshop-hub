/* Six seconds of hand-drawn blocking. Positions are in a 920 × 320 paper frame. */
(() => {
  'use strict';
  const canvas = document.getElementById('handoff-study');
  const controls = document.getElementById('timing-controls');
  const button = document.getElementById('timing-play');
  const seek = document.getElementById('timing-seek');
  const time = document.getElementById('timing-time');
  if (!canvas || !controls || !button || !seek || !time) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const width = 920;
  const height = 320;
  const duration = 6;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const ink = '#3b342f';
  const paper = '#efe6d2';
  const paths = new Map();
  const associate = { x: 218, y: 242, side: 1, shirt: '#bd843b', light: '#d5a657', shade: '#906132', skin: '#bd8260', palm: '#d19672', hair: '#3b3541' };
  const steward = { x: 692, y: 236, side: -1, shirt: '#849079', light: '#a4ac90', shade: '#606e61', skin: '#945f49', palm: '#ac7659', hair: '#706d63' };

  function shape(data, fill, stroke = null, weight = 1.4) {
    if (!paths.has(data)) paths.set(data, new Path2D(data));
    const p = paths.get(data);
    if (fill) { ctx.fillStyle = fill; ctx.fill(p); }
    if (stroke) { ctx.lineWidth = weight; ctx.strokeStyle = stroke; ctx.stroke(p); }
  }
  function ellipse(x, y, rx, ry, color) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI); ctx.fillStyle = color; ctx.fill();
  }
  function stroke(points, color, weight = 1.4) {
    ctx.beginPath(); ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.lineWidth = weight; ctx.strokeStyle = color; ctx.stroke();
  }
  function ease(t, start, end) {
    const v = Math.max(0, Math.min(1, (t - start) / (end - start)));
    return v * v * (3 - 2 * v);
  }
  function mix(a, b, v) { return a + (b - a) * v; }
  function blend(a, b, v) { return {x: mix(a.x, b.x, v), y: mix(a.y, b.y, v)}; }
  function actorPoint(actor, angle, x, y) {
    return {x: actor.x + actor.side * (x * Math.cos(angle) - y * Math.sin(angle)),
      y: actor.y + x * Math.sin(angle) + y * Math.cos(angle)};
  }

  function backdrop() {
    ctx.fillStyle = paper; ctx.fillRect(0, 0, width, height);
    shape('M0 0H169L137 138L0 182Z', '#e6dcc7');
    shape('M28 0H108L63 131L0 151V95Z', '#f7efdd');
    shape('M810 0H920V139L803 151Z', '#bec7bd');
    shape('M819 0H907V119L813 129Z', '#e8e6d5');
    shape('M815 65L912 53M862 0L856 125M804 140L920 125', null, '#b4b4a4', 4);
    shape('M399 121L464 116L468 218L397 223Z', '#b8baaa', '#a5a593');
    shape('M403 128L459 124L459 158L402 160ZM404 168L460 165L462 200L404 203Z', null, '#a1a593');
    stroke([[424,137],[439,136]], '#8f9385', 2); stroke([[425,178],[439,177]], '#8f9385', 2);
    shape('M420 118L415 101L439 100L436 119Z', '#b49b7e');
    shape('M428 103Q413 91 417 79Q426 84 428 99Q428 79 441 72Q441 86 429 99Q436 87 447 89Q441 100 429 103Z', '#98a18b');
    shape('M0 202L182 180M279 167L381 160M464 153L622 142M759 134L920 121', null, '#d2c7ae', 1);
  }

  function tabletop() {
    shape('M0 213L920 177V320H0Z', '#cdb89a');
    shape('M0 214L920 178L920 185L0 220Z', '#dcc7a7');
    shape('M0 294L920 250V320H0Z', '#b69b79');
    shape('M0 297L920 252M0 303L920 259', null, '#9b8165', 1.1);
    shape('M36 275Q157 267 227 265M563 254Q649 245 724 245M613 274Q735 265 783 266M66 312L165 308M802 224L900 218', null, '#ae9779', .95);
    shape('M719 227L787 219L826 231L754 242Z', '#f2ead9', '#a99a83');
    shape('M740 228L780 223M746 231L785 226M753 234L785 230', null, '#c3b5a0', .9);
  }

  function actorBody(actor, angle, headAngle, gaze) {
    const woman = actor === associate;
    ctx.save(); ctx.translate(actor.x, actor.y); ctx.scale(actor.side, 1); ctx.rotate(angle);
    // Tension folds run to the working shoulder and to the chair, not straight down the torso.
    shape('M-72 35Q-66 -7 -58 -54Q-53 -76 -28 -85L-7 -96L17 -96Q35 -89 46 -75Q57 -52 56 -23L62 31Z', actor.shirt, ink, 2);
    shape('M-65 18Q-42 -11 -48 -56Q-38 -72 -19 -75Q-34 -57 -29 -40Q-22 -12 -36 26Z', actor.shade);
    shape('M-45 -70Q-20 -84 0 -82L23 -70L33 -73Q14 -87 -10 -90Q-29 -84 -45 -70Z', actor.light);
    shape('M-56 9Q-46 -5 -45 -23M-29 -62Q-17 -72 0 -75M-9 5Q0 -10 -1 -18M30 -68Q19 -53 19 -41', null, actor.shade, 1.6);
    shape('M-9 -109L11 -111L20 -89L10 -80L-10 -88Z', actor.skin, ink, 1.3);
    shape('M-11 -91L9 -82L2 -70L-18 -85ZM11 -82L21 -89L30 -79L20 -75Z', woman ? actor.light : '#566a6a', ink, 1.1);
    ctx.translate(9,-98); ctx.rotate(headAngle);
    if (woman) {
      shape('M-30 -12Q-41 -25 -37 -45Q-39 -62 -26 -72Q-7 -83 11 -73Q27 -68 29 -55L21 -22L9 -7L-8 0Z', actor.hair, ink, 1.8);
      shape('M-10 -55Q6 -67 21 -56Q28 -52 25 -37L34 -24Q34 -21 27 -21L26 -14Q25 -4 16 -3L3 -8L-9 -23Z', actor.palm, ink, 1.65);
      shape('M-25 -48Q-25 -69 -6 -73Q14 -77 25 -61Q16 -66 6 -54Q0 -45 -8 -40L-6 -30L-14 -17Q-32 -17 -32 -38Z', actor.hair);
      shape('M-23 -29Q-10 -28 -11 -12Q-14 -1 -28 -2Q-43 -3 -40 -18Q-36 -29 -23 -29Z', actor.hair, ink, 1.6);
      shape('M-30 -45Q-30 -66 -14 -68M-33 -21Q-33 -11 -25 -9M-15 -59Q-4 -69 6 -68', null, '#5c4c50', 1.5);
      shape('M-9 -31Q-17 -38 -19 -30Q-18 -21 -12 -22', actor.palm, ink, 1.1);
      ellipse(-13,-21,1.8,2.6,'#d8bc83');
      shape('M11 -42Q17 -46 22 -43M13 -38Q17 -40 21 -38M21 -15Q25 -14 27 -16', null, ink, 1.45);
      ellipse(17 + gaze,-38,1.45,1.7,ink);
    } else {
      shape('M-25 -61Q-12 -79 9 -75Q27 -72 29 -55Q31 -44 28 -31L33 -23Q33 -21 27 -21L26 -10Q21 0 10 -2L-9 -8L-24 -27Z', actor.palm, ink, 1.7);
      shape('M-29 -29Q-34 -49 -26 -64Q-18 -78 3 -78Q20 -79 28 -64Q11 -71 -1 -65Q-15 -62 -19 -49L-18 -31Z', actor.hair, ink, 1.2);
      shape('M-22 -63Q-8 -76 10 -73M-27 -54Q-23 -66 -16 -67', null, '#b4a99a', 1.7);
      shape('M-21 -31Q-16 -37 -12 -29Q-12 -23 -17 -22', actor.skin, ink, 1.1);
      shape('M-16 -22Q-11 -13 0 -9Q14 -5 22 -12L27 -14Q26 -1 15 1Q-1 2 -11 -8Z', '#827669');
      shape('M10 -18Q17 -21 25 -16M7 -41Q15 -44 21 -42', null, '#554a41', 1.6);
      shape('M-16 -38L0 -38M0 -40Q9 -44 18 -39L17 -32Q13 -26 6 -30Q1 -32 0 -40ZM18 -38L23 -39Q28 -41 30 -38L28 -32Q26 -30 23 -31', null, '#393a35', 1.6);
      ellipse(12 + gaze,-36,1.4,1.6,ink);
    }
    ctx.restore();
  }

  // Solve a two-link arm to an authored wrist target. The elbow stays on the seated side of the reach.
  function solveElbow(shoulder, wrist, side, upper, lower) {
    const dx = wrist.x - shoulder.x, dy = wrist.y - shoulder.y;
    const distance = Math.max(1, Math.hypot(dx,dy));
    const length = Math.min(upper + lower - .1, Math.max(Math.abs(upper - lower) + .1, distance));
    const advance = (upper * upper - lower * lower + length * length) / (2 * length);
    const height = Math.sqrt(Math.max(0, upper * upper - advance * advance));
    return {x: shoulder.x + (advance*dx - side*height*dy)/distance,
      y: shoulder.y + (advance*dy + side*height*dx)/distance};
  }
  function segment(a,b,start,end,color,edge) {
    const dx=b.x-a.x, dy=b.y-a.y, length=Math.hypot(dx,dy);
    ctx.save(); ctx.translate(a.x,a.y); ctx.rotate(Math.atan2(dy,dx));
    ctx.beginPath(); ctx.moveTo(-2,-start);
    ctx.bezierCurveTo(length*.35,-start-2,length*.7,-end-1,length,-end);
    ctx.quadraticCurveTo(length+end*.54,0,length,end);
    ctx.bezierCurveTo(length*.65,end+2,length*.26,start+3,-2,start);
    ctx.quadraticCurveTo(-start*.8,0,-2,-start); ctx.closePath();
    ctx.fillStyle=color; ctx.fill(); ctx.strokeStyle=edge;ctx.lineWidth=1.35;ctx.stroke();ctx.restore();
  }
  function arm(actor, shoulder, wrist, front) {
    const elbow = solveElbow(shoulder,wrist,actor.side,front ? 76 : 67,front ? 93 : 76);
    const cuff = blend(elbow,wrist,front ? .41 : .51);
    segment(shoulder,elbow,front ? 18 : 14,front ? 13 : 10,front ? actor.shirt : actor.shade,ink);
    segment(elbow,wrist,front ? 11 : 8,front ? 6 : 5,actor.palm,ink);
    segment(elbow,cuff,front ? 14 : 11,front ? 12 : 9,actor.shirt,ink);
    segment(blend(elbow,cuff,.72),cuff,front ? 13 : 10,front ? 12 : 9,actor.light,actor.shade);
    const crease=blend(shoulder,elbow,.68);
    stroke([[crease.x-5,crease.y+4],[elbow.x-4,elbow.y-4],[elbow.x+2,elbow.y-5]],actor.shade,1.4);
  }
  function hand(actor, wrist, grip, tilt = 0) {
    ctx.save();ctx.translate(wrist.x,wrist.y);ctx.scale(actor.side,1);ctx.rotate(tilt);
    const bend = 5*grip;
    ctx.beginPath();ctx.moveTo(-4,-5);ctx.quadraticCurveTo(1,-9,8,-7);
    ctx.lineTo(20,-3);ctx.quadraticCurveTo(25,-1,24,2+bend);
    ctx.quadraticCurveTo(23,5+bend,21,3+bend);ctx.lineTo(18,1);
    ctx.lineTo(20,4+bend);ctx.quadraticCurveTo(19,7+bend,17,5+bend);
    ctx.lineTo(13,2);ctx.lineTo(15,5+bend);ctx.quadraticCurveTo(14,8+bend,11,5+bend);
    ctx.lineTo(6,3);ctx.quadraticCurveTo(0,3,-4,4);ctx.closePath();
    ctx.fillStyle=actor.palm;ctx.fill();ctx.strokeStyle=ink;ctx.lineWidth=1.25;ctx.stroke();
    shape('M1 -4Q6 -9 11 -7L16 -5M7 -5L13 -1',null,actor.skin,1.1);ctx.restore();
  }
  function folder(x,y,angle) {
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);
    ellipse(1,11,77,10,'rgba(77,57,42,.22)');
    shape('M-70 -8L-58 -15L-39 -15L-32 -20L57 -20L76 1L64 13L-59 15Z','#ad603c',ink,1.65);
    shape('M-63 -9L55 -17L71 0L62 9L-57 12Z','#e9debe',ink,.9);
    shape('M-69 -12L54 -20L72 -3L63 7L-59 11Z','#cd8251',ink,1.4);
    shape('M-64 -8L52 -15M-52 7L60 3M-40 3L-19 2',null,'#b36c46',.85);
    shape('M-8 -12L39 -15L45 -5L-2 -2Z','#eee1bc');
    ctx.save();ctx.translate(-5,-10);ctx.rotate(-.062);ctx.font='5.4px monospace';ctx.fillStyle=ink;
    ctx.fillText('FW-10129',0,0);ctx.fillText('G-51979',1,5.3);ctx.restore();ctx.restore();
  }

  function render(t) {
    ctx.setTransform(ratio,0,0,ratio,0,0);ctx.lineJoin='round';ctx.lineCap='round';
    const reach=ease(t,.62,2.79), look=ease(t,.12,.88), handover=ease(t,3.62,4.75);
    const catchUp=ease(t,3.85,5.28), settle=ease(t,5.20,5.83), read=ease(t,4.03,5.25);
    const x=343+139*reach+84*catchUp-5*settle, y=228-9*reach-6*catchUp+2*settle;
    const angle=-.073+.065*reach-.041*catchUp+.011*settle;
    const senderLean=.025+.10*reach-.11*handover;
    const receiverLean=.02+.08*ease(t,.9,2.8)-.035*catchUp;
    const paperPoint=(px,py)=>({x:x+px*Math.cos(angle)-py*Math.sin(angle),y:y+px*Math.sin(angle)+py*Math.cos(angle)});
    const leftEdge=paperPoint(-58,5), rightEdge=paperPoint(62,-2);
    const left=blend({x:leftEdge.x-18,y:leftEdge.y-4},{x:273,y:242},handover);
    left.y-=14*Math.sin(handover*Math.PI);
    const accept=ease(t,1.12,2.88);
    const right=blend({x:637,y:222},{x:rightEdge.x+18,y:rightEdge.y-6},accept);
    right.y-=15*Math.sin(accept*Math.PI);
    const note=ease(t,4.2,5.68);
    const pencilTip=blend({x:757+3*Math.sin(t*17)*(1-ease(t,.16,.7)),y:225},{x:x+19,y:y-8},note);
    const pencilWrist={x:pencilTip.x+17,y:pencilTip.y-18};
    const resting={x:185,y:249};
    backdrop();
    actorBody(associate,senderLean,.15-.22*look+.09*handover,1.4*look);
    actorBody(steward,receiverLean,.14-.20*ease(t,.38,1.21)+.25*read,.9-.5*read);
    tabletop();
    arm(associate,actorPoint(associate,senderLean,-35,-60),resting,false);
    hand(associate,resting,.08,.05);
    arm(steward,actorPoint(steward,receiverLean,-34,-65),pencilWrist,false);
    arm(associate,actorPoint(associate,senderLean,37,-71),left,true);
    arm(steward,actorPoint(steward,receiverLean,38,-69),right,true);
    folder(x,y,angle);
    hand(associate,left,1-ease(t,3.60,4),-.04-.12*Math.sin(handover*Math.PI));
    hand(steward,right,ease(t,2.70,3.22),-.02);
    stroke([[pencilTip.x+36,pencilTip.y-43],[pencilTip.x+4,pencilTip.y-5]],'#62574b',3.2);
    stroke([[pencilTip.x+34,pencilTip.y-42],[pencilTip.x+5,pencilTip.y-6]],'#d4ad62',1.7);
    stroke([[pencilTip.x+4,pencilTip.y-5],[pencilTip.x,pencilTip.y]],ink,1.3);
    hand(steward,pencilWrist,.47,-.24);
  }

  let position=0, frame=null, started=0;
  function display(value) {
    position=Math.min(duration,Math.max(0,value));render(position);
    seek.value=String(position);time.value=position.toFixed(1)+' / 6.0 s';
    seek.setAttribute('aria-valuetext',position.toFixed(1)+' seconds of 6');
  }
  function stop() {
    if(frame!==null) cancelAnimationFrame(frame);
    frame=null;button.textContent=position>=duration?'Replay':'Play timing study';
  }
  function tick(now) {
    display((now-started)/1000);
    if(position>=duration) stop();else frame=requestAnimationFrame(tick);
  }
  button.addEventListener('click',()=>{
    if(frame!==null){stop();return;}
    if(position>=duration) display(0);
    started=performance.now()-position*1000;button.textContent='Pause';frame=requestAnimationFrame(tick);
  });
  seek.addEventListener('input',()=>{display(Number(seek.value));stop();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  const preference=window.matchMedia('(prefers-reduced-motion: reduce)');
  preference.addEventListener('change',event=>{if(event.matches)stop();});
  time.setAttribute('aria-live','off');
  display(0);controls.hidden=false;
})();
