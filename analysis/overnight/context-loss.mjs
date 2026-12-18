// Lose and restore the WebGL context in the real app (a GPU reset, or a
// phone taking the context from a background tab) and check the picture
// comes back.   node analysis/overnight/context-loss.mjs   (dev server on 5193)
import {chromium} from 'playwright'
const browser=await chromium.launch({channel:'chrome',args:['--autoplay-policy=no-user-gesture-required']})
try{
  const p=await browser.newPage({viewport:{width:960,height:540}}),errors=[]
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,160))})
  p.on('pageerror',e=>errors.push(e.message.slice(0,160)))
  await p.goto('http://localhost:'+(process.env.PORT||5193)+'/?audit')
  await p.waitForSelector('#enter:enabled');await p.click('#enter');await p.waitForTimeout(5000)
  const mean=()=>p.evaluate(async()=>{
    const c=document.querySelector('canvas'),o=document.createElement('canvas');o.width=96;o.height=54
    await new Promise(r=>requestAnimationFrame(r))
    const g=o.getContext('2d');g.drawImage(c,0,0,96,54)
    const d=g.getImageData(0,0,96,54).data;let s=0;for(let i=0;i<d.length;i+=4)s+=d[i]+d[i+1]+d[i+2]
    return Math.round(s/(d.length/4*3))
  })
  const before=await mean()
  await p.evaluate(()=>{const c=document.querySelector('canvas');window.lose=(c.getContext('webgl2')||c.getContext('webgl')).getExtension('WEBGL_lose_context');lose.loseContext()})
  await p.waitForTimeout(1500)
  const lost=await mean()
  await p.evaluate(()=>lose.restoreContext());await p.waitForTimeout(4000)
  const after=await mean()
  console.log('mean brightness before',before,'| lost',lost,'| restored',after,'| errors',errors.length?errors:'none')
  console.log(Math.abs(after-before)<=6?'ok: the picture comes back':'PROBLEM: the picture did not come back')
}finally{await browser.close()}
