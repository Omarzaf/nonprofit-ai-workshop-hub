const {chromium}=require('playwright');const fs=require('fs');
(async()=>{
 const mode=process.argv[2]||'stills';
 const T=JSON.parse(fs.readFileSync(__dirname+'/timing.json'));
 const b=await chromium.launch({channel:process.env.PW_CHANNEL});const p=await b.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1});
 await p.addInitScript(`window.TIMING=${JSON.stringify(T)}`);
 p.on('pageerror',e=>console.error('ERR',e.message));
 await p.goto('file://'+__dirname+'/scenes.html');await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(800);
 if(mode==='stills'){
  fs.mkdirSync(__dirname+'/stills',{recursive:true});let s=0;
  for(const k of Object.keys(T).sort()){const pts=process.argv[3]?[parseFloat(process.argv[3])]:[T[k].dur*0.82];
   for(const f of pts){await p.evaluate(g=>render(g),s+f);await p.screenshot({path:`${__dirname}/stills/${k}.png`});}
   s+=T[k].dur;}
 } else {
  const fps=24,total=await p.evaluate(()=>TOTAL);const n=Math.ceil(total*fps);
  const {spawn}=require('child_process');
  const ff=spawn('ffmpeg',['-y','-v','error','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','-','-i',__dirname+'/vo.wav','-c:v','libx264','-preset','medium','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',__dirname+'/out.mp4'],{stdio:['pipe','inherit','inherit']});
  for(let i=0;i<n;i++){await p.evaluate(g=>render(g),i/fps);const buf=await p.screenshot({type:'jpeg',quality:92});if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r));if(i%240==0)console.log(i,'/',n);}
  ff.stdin.end();await new Promise(r=>ff.on('close',r));
 }
 await b.close();})();
