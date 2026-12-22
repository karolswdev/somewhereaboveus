// One pulse in each room named, with the game's own sound, and stills through it.
//   OUT=before node look.mjs valley citadel masks       (VIDEO=0 stills only; HOLD=1 held through)
import {open,go,face,record,shot,here} from './lib.mjs'
import {execFileSync} from 'node:child_process'
const out=`${here}/${process.env.OUT||'now'}`,rooms=process.argv.slice(2),video=process.env.VIDEO!=='0'
export const at=JSON.parse(process.env.AT||'{}')
const {browser,page,errors,wait}=await open()
const glb=process.env.GLB // another model in place of the car: a path
if(glb)await page.route('**/leak-gallery.glb',r=>r.fulfill({path:glb,contentType:'model/gltf-binary'}))
for(const id of rooms){
  await go(page,id);console.log(id,JSON.stringify(await face(page,at[id]??{})))
  // (The thing alone: the small one kept out of the picture.)
  if(process.env.ALONE)await page.evaluate(()=>{clearInterval(window.alone);window.alone=setInterval(()=>{const s=audit.story.listeners.small;if(s)s.visible=false},4)})
  await wait(1800)
  await shot(page,`${out}/${id}-0.jpg`)
  const pulse=()=>process.env.HOLD?page.evaluate(()=>audit.story.strip.hold(1)):page.keyboard.press('KeyE')
  if(video)await record(page,`${out}/${id}.mp4`,6500,async()=>{await wait(1200);await pulse()})
  if(video){
    execFileSync('ffmpeg',['-y','-loglevel','error','-ss','1.1','-i',`${out}/${id}.mp4`,'-vf','fps=5,scale=480:-1,tile=5x5','-frames:v','1','-q:v','3',`${out}/${id}-strip.jpg`])
    execFileSync('ffmpeg',['-y','-loglevel','error','-ss','3.3','-i',`${out}/${id}.mp4`,'-frames:v','1','-q:v','2',`${out}/${id}-hold.jpg`])
    execFileSync('ffmpeg',['-y','-loglevel','error','-i',`${out}/${id}.mp4`,'-lavfi','showspectrumpic=s=900x360:legend=1:scale=log:fscale=log','-frames:v','1',`${out}/${id}-sound.png`])
  }else{await page.evaluate(()=>audit.story.strip.hold(1));await wait(2000);await shot(page,`${out}/${id}-hold.jpg`);await page.evaluate(()=>audit.story.strip.hold(0));await wait(1500)}
}
if(errors.length)console.log('ERRORS',[...new Set(errors)].join('\n'))
await browser.close()
