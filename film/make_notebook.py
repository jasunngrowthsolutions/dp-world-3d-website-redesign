# Packs the film scripts into one Colab notebook.
import json,os
H=os.path.dirname(os.path.abspath(__file__)); files={f:open(f'{H}/{f}').read() for f in('film_args.py','film_lib.py','film.py','foam.py','encode.sh')}
md=lambda t:dict(cell_type='markdown',metadata={},source=t); code=lambda t:dict(cell_type='code',metadata={'cellView':'form'},execution_count=None,outputs=[],source=t)
setup='''#@title 1. Set up (about 2 minutes)
import subprocess,os,json
gpu=subprocess.run("nvidia-smi --query-gpu=name,memory.total --format=csv,noheader",shell=True,capture_output=True,text=True).stdout.strip()
assert gpu,"No GPU. Open Runtime > Change runtime type, choose a GPU, then run this again."
print("GPU:",gpu)
from google.colab import drive; drive.mount("/content/drive")
OUT="/content/drive/MyDrive/journey-film"; os.makedirs(OUT,exist_ok=True); os.makedirs("/content/film",exist_ok=True)
FILES=json.loads(r"""__FILES__""")
for n,t in FILES.items(): open("/content/film/"+n,"w").write(t)
!apt-get -qq install -y ffmpeg libegl1 libxi6 libxkbcommon0 libsm6 libxxf86vm1 libxfixes3 libgl1 > /dev/null
!pip -q install uv && uv venv -q --clear --python 3.13 /content/bl && uv pip install -q --python /content/bl/bin/python bpy==5.3.1
!/content/bl/bin/python -c "import bpy;print('Blender',bpy.app.version_string,'ready')"
'''
test='''#@title 2. Test picture (1 frame)
!cd /content/film && /content/bl/bin/python film.py clear --frames 13 --only 5 --w 1920 --h 1080 --samples 96 --gpu --out /content/test 2>&1 | grep "GPU:\\|^DONE\\|Error"
from IPython.display import Image,display
display(Image("/content/test/clear/005.png",width=960))
'''
run='''#@title 3. Render everything (safe to stop and run again)
FRAMES=121 #@param {type:"integer"}
SAMPLES=96 #@param {type:"integer"}
WIDTH=1920 #@param {type:"integer"}
import time
for s in "hero lift pack rail ocean arrive yard clear ware deliver".split():
    t=time.time()
    !cd /content/film && /content/bl/bin/python film.py {s} --frames {FRAMES} --w {WIDTH} --h {WIDTH*9//16} --samples {SAMPLES} --gpu --out "{OUT}/frames-v2" 2>&1 | grep --line-buffered "^DONE\\|Error:" | awk "NR%10==1||/Error/{{print;fflush()}}"
    n=len(os.listdir(f"{OUT}/frames-v2/{s}")) if os.path.exists(f"{OUT}/frames-v2/{s}") else 0
    print(s,n,"of",FRAMES,"frames,",round((time.time()-t)/60,1),"min")
'''
enc='''#@title 4. Make the website files and download them
!NOWEBM=1 CRF=26 bash /content/film/encode.sh "{OUT}/frames-v2" /content/site
!cp -r /content/site/film "{OUT}/send" && cd /content/site && zip -q -r "{OUT}/journey-film.zip" film && ls -lh "{OUT}/journey-film.zip" "{OUT}/send"
from google.colab import files; files.download(OUT+"/journey-film.zip")
'''
nb=dict(nbformat=4,nbformat_minor=0,metadata=dict(accelerator='GPU',colab=dict(name='journey-film-v2.ipynb',provenance=[]),kernelspec=dict(name='python3',display_name='Python 3')),cells=[
 md('# Journey film render, version 2\n1. **Runtime > Change runtime type**: choose the best GPU offered.\n2. Run the four cells from top to bottom. Allow Google Drive when asked.\n3. Send the downloaded `journey-film.zip` back in the chat. If it is too big, send the 10 video files from the Drive folder `journey-film/send` instead.\n\nFrames are saved in your Drive folder `journey-film`. If Colab stops, run all cells again and it continues.'),
 code(setup.replace('__FILES__',json.dumps(files).replace('"""','\\u0022\\u0022\\u0022'))),code(test),code(run),code(enc)])
json.dump(nb,open(f'{H}/../journey-film-v2.ipynb','w'),indent=1)
