import json,os,subprocess,soundfile as sf
from kokoro_onnx import Kokoro
k=Kokoro(os.environ.get('KOKORO_MODEL','kokoro-v1.0.onnx'),os.environ.get('KOKORO_VOICES','voices-v1.0.bin'))
V={'N':('af_heart',1.0),'P':('af_bella',1.12),'M':('af_sarah',1.0),'W':('am_michael',0.9)}
fix={"A.I.":"AI"}
s=json.load(open('script.json'))
os.makedirs('vo',exist_ok=True)
for f in s:
  for i,(sp,t) in enumerate(f['lines']):
    for a,b in fix.items(): t=t.replace(a,b)
    v,sp_=V[sp]; a,sr=k.create(t,voice=v,speed=sp_,lang='en-us')
    p=f"vo/{f['id']}_{i}_{sp}.wav"; sf.write(p,a,sr)
    if sp=='P':  # Pip +6% pitch, tempo kept
      subprocess.run(['ffmpeg','-y','-v','error','-i',p,'-af',f'asetrate={sr*1.06},aresample={sr},atempo=1/1.06',p+'.tmp.wav'],check=True); os.replace(p+'.tmp.wav',p)
print('ok')
