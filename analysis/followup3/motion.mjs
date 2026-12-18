import {chromium} from 'playwright'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const root='analysis/followup3/'
const browser=await chromium.launch({channel:'chrome'})
const issues=[]
const shots=[
 ['wardrobe',4,0,[-.76,1.64,9.3],[-3,1.59,7.36],57],
 ['mall',3,.5],['park',3,10.57],['valley',3,.44],
 ['ritual',3,1,[.92,7.88,8.35],[0,1.74,0],50],
 ['ritual',3,1,[1.52,3.54,3.39],[0,.66,0],41],
 ['valley',3,1,[-4.7,1.42,.51],[-10,1.98,-12],47],
 ['reservoir',2,1,[-1.52,1.14,5.02],[-5.04,.73,1.87],48],
 ['citadel',2,1,[.15,1.54,3.86],[-2,2.46,-6.3],46],
 ['pool',2,1,[-1.11,1.64,.27],[-7.11,2.45,-5.79],51],
 ['gallery',2,1,[4.32,1.63,-1.63],[5.15,2.53,-7.72],53],
 ['gorge',2,1,[-2,1.65,-1.95],[3.93,2.14,-4.02],46],
 ['bubbles',3,1,'start'],['spores',2,1,'start'],['valley',3,1,'vhs']
]
const fps=24
const movie=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-c:v','mjpeg','-framerate',String(fps),'-i','pipe:0','-c:v','libx264','-preset','veryfast','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',root+'motion.mp4'],{stdio:['pipe','ignore','inherit']})
const exit=once(movie,'exit')
try{
 const p=await browser.newPage({viewport:{width:960,height:540}})
 p.on('pageerror',err=>issues.push(err.message))
 p.on('console',m=>{if(['warning','error'].includes(m.type()))issues.push(m.text())})
 await p.goto('http://localhost:5187/analysis/check.html')
 await p.waitForFunction(()=>window.shot)
 let frames=0
 for(const shot of shots){
   console.log(frames/fps,shot[0])
   await p.evaluate(([id,n,t,eye,look,fov])=>{
     e.deck.film.preset(eye==='vhs'?'Worn VHS':'1970s Print')
     window.shot(id,0)
     for(let q=1/60;q<t;q+=1/60)e.world.update(q,1/60)
     const c=e.camera
     if(Array.isArray(eye)){c.position.set(...eye);c.lookAt(...look);c.fov=fov;c.updateProjectionMatrix()}
     e.draw(t,.016)
   },shot)
   for(let i=0;i<shot[1]*fps;i++){
    const data=await p.evaluate(({shot,i,fps})=>{
      const [id,n,t,eye]=shot,c=e.camera
      const time=t+i/fps
      if(i)e.world.update(time-.5/fps,.5/fps)
      if(!eye){
        e.world.update(time,.5/fps)
        const actor=e.world.actors[id==='mall'?1:0],v=actor.position
        const a=actor.rotation.y+(id==='mall'?1.04:-1.07)
        c.position.set(v.x+2.55*Math.sin(a),v.y+1.05,v.z+2.55*Math.cos(a))
        c.lookAt(v.x,v.y+.9,v.z);c.fov=47;c.updateProjectionMatrix()
      }
      e.draw(time,1/fps)
      if(e.renderer.getContext().getError())throw Error('GL error in '+id)
      return e.renderer.domElement.toDataURL('image/jpeg',.965).split(',')[1]
    },{shot,i,fps})
    if(!movie.stdin.write(Buffer.from(data,'base64')))await once(movie.stdin,'drain')
    frames++
   }
 }
 assert(!issues.length,JSON.stringify(issues))
 fs.writeFileSync(root+'motion.json',JSON.stringify({shots,frames,fps,issues},null,2))
 console.log('PASS',frames,'frames')
}finally{
 movie.stdin.end()
 await browser.close()
 assert.equal((await exit)[0],0)
}
