// Lose and restore the WebGL context in the real app (what a phone does to a
// backgrounded tab) and compare the frame before with the frames after.
//   [PORT=5193] node analysis/overnight/context-loss.mjs <folder>
import {chromium} from 'playwright'
const [folder='ctx']=process.argv.slice(2),dir='analysis/qa/overnight/'+folder
const b=await chromium.launch({channel:'chrome',args:['--autoplay-policy=no-user-gesture-required']}),p=await b.newPage({viewport:{width:960,height:540}})
const errors=[];p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errors.push(m.text().slice(0,160))});p.on('pageerror',x=>errors.push(String(x).slice(0,160)))
await p.goto('http://localhost:'+(process.env.PORT||5193)+'/');await p.waitForFunction(()=>!document.querySelector('#enter').disabled)
await p.click('#enter');await p.waitForTimeout(5000)
await p.screenshot({path:`${dir}/app-before.jpg`,quality:90})
const lost=await p.evaluate(async()=>{const c=document.querySelector('canvas'),gl=c.getContext('webgl2'),x=gl.getExtension('WEBGL_lose_context');if(!x)return 'no extension';x.loseContext();await new Promise(f=>setTimeout(f,1200));const was=gl.isContextLost();x.restoreContext();await new Promise(f=>setTimeout(f,2500));return was+' -> '+gl.isContextLost()})
await p.screenshot({path:`${dir}/app-after.jpg`,quality:90})
console.log('lost',lost);console.log([...new Set(errors)].join('\n'))
errors.length=0
// walk on and change realm afterwards
await p.keyboard.press('m');await p.waitForTimeout(800);await p.screenshot({path:`${dir}/app-atlas.jpg`,quality:90});await p.keyboard.press('Escape')
await p.keyboard.down('w');await p.waitForTimeout(2500);await p.keyboard.up('w');await p.screenshot({path:`${dir}/app-walk.jpg`,quality:90})
console.log('later:',[...new Set(errors)].join('\n'))
errors.length=0;await p.keyboard.press('m');await p.waitForTimeout(600);await p.locator('#atlas button, [role=dialog] button').filter({hasText:'Cloud'}).first().click();await p.waitForTimeout(6000);await p.screenshot({path:`${dir}/app-realm.jpg`,quality:90});console.log('next realm:',[...new Set(errors)].join(' ; '))
await b.close()
