import json,soundfile as sf
from kokoro_onnx import Kokoro
k=Kokoro('kokoro-v1.0.onnx','voices-v1.0.bin')
V={'N':('af_heart',1.0),'P':('af_bella',1.12),'M':('af_sarah',1.0),'W':('am_michael',0.9)}
fix={"A.I.":"AI"}
s=json.load(open('script.json'))
import os;os.makedirs('vo',exist_ok=True)
for f in s:
  for i,(sp,t) in enumerate(f['lines']):
    for a,b in fix.items(): t=t.replace(a,b)
    v,sp_=V[sp]; a,sr=k.create(t,voice=v,speed=sp_,lang='en-us')
    sf.write(f"vo/{f['id']}_{i}_{sp}.wav",a,sr)
print('ok')
