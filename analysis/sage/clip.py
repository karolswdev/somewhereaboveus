"""Export the response from the Chrome tour using the timestamps of its cuts."""
from pathlib import Path
import json,subprocess
here=Path(__file__).parent
reel=here.parent/'followup6'/'reel'
shots=json.loads((reel/'audit.json').read_text())['shots']
start=shots[1]['at']+.11
duration=shots[2]['at']-start-.075
subprocess.run(['ffmpeg','-loglevel','error','-y','-ss',str(start),'-i',str(reel/'tour.mp4'),'-t',str(duration),'-c:v','libx264','-crf','16','-af',f'afade=t=in:d=0.11,afade=t=out:st={duration-.22}:d=0.2','-c:a','aac','-b:a','192k','-movflags','+faststart',str(here/'bow.mp4')],check=True)
