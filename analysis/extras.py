import subprocess
for t,label in [(21,'08a'),(27.5,'08b'),(36,'10a'),(44,'10b'),(57,'13a'),(60,'13b'),(67,'13c'),(70,'14a'),(74,'14b'),(108,'23a'),(127,'31a'),(138,'33a'),(143,'33b'),(241,'51a'),(429,'86a')]:
 subprocess.run(['ffmpeg','-loglevel','error','-y','-ss',str(t),'-i','inputs/World-Input.webm','-frames:v','1','-q:v','2','analysis/frames/'+label+'.jpg'],check=True)
