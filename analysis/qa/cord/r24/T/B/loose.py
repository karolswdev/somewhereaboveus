# r24 stream T: runs of the drawn cord that the room itself hides from the eye, in each still's json: from where to where
# along it (m), how long, how far apart its two loose ends are in the picture (px of 1280x720). Runs whose ends lie under
# 4 px apart cannot be seen as a cut. Points out of the picture are left out.
import json,glob,sys,math
for f in sorted(glob.glob(sys.argv[1]+'/seq/*'+(sys.argv[2] if len(sys.argv)>2 else 'cord-behind')+'*.json')):
    d=json.load(open(f));h=d.get('hid') or [];runs=[];i=0
    while i<len(h):
        if h[i][1] and h[i][2]:
            j=i
            while j+1<len(h) and h[j+1][1] and h[j+1][2]:j+=1
            a=h[max(0,i-1)];b=h[min(len(h)-1,j+1)];gap=math.hypot(a[3]-b[3],a[4]-b[4]);
            if gap>=4:runs.append('%.2f-%.2f m gap %.0f px at (%d,%d)'%(h[i][0],h[j][0],gap,a[3],a[4]))
            i=j+1
        else:i+=1
    print(f.split('/')[-1][:-5],'LOOSE '+'; '.join(runs) if runs else 'whole')
