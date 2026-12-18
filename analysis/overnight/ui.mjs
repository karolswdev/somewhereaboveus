// The page itself at three viewports: title card, in world, Atlas (M), Deck (F).
//   node analysis/overnight/ui.mjs <folder>     (dev server on 5193)
import {chromium} from 'playwright'
import fs from 'node:fs'
const folder='analysis/qa/overnight/'+(process.argv[2]||'ui')
fs.mkdirSync(folder,{recursive:true})
const sizes={ultrawide:[2560,1080],laptop:[1366,768],narrow:[390,844]}
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--autoplay-policy=no-user-gesture-required']})
const problems=[]
try{
  for(const [name,[width,height]] of Object.entries(sizes)){
    const page=await browser.newPage({viewport:{width,height}})
    page.on('pageerror',e=>problems.push(name+' page: '+e.message))
    page.on('console',m=>{if(m.type()==='error')problems.push(name+' console: '+m.text().slice(0,200))})
    await page.goto('http://localhost:'+(process.env.PORT||5193)+'/?audit')
    await page.waitForSelector('#enter:enabled')
    await page.waitForTimeout(600)
    const shot=n=>page.screenshot({path:`${folder}/${name}-${n}.jpg`,quality:80})
    await shot('1-title')
    await page.click('#enter')
    await page.waitForTimeout(5200)
    await shot('2-world')
    await page.keyboard.press('m');await page.waitForTimeout(900);await shot('3-atlas')
    await page.keyboard.press('m');await page.waitForTimeout(500)
    await page.keyboard.press('f');await page.waitForTimeout(900);await shot('4-deck')
    const overflow=await page.evaluate(()=>[...document.querySelectorAll('body *')].filter(el=>{
      const r=el.getBoundingClientRect(),s=getComputedStyle(el)
      return s.display!=='none'&&s.visibility!=='hidden'&&+s.opacity>0&&r.width>0&&el.tagName!=='CANVAS'&&(r.right>innerWidth+1||r.left<-1)
    }).map(el=>(el.id||el.className||el.tagName)+' '+Math.round(el.getBoundingClientRect().left)+'..'+Math.round(el.getBoundingClientRect().right)).slice(0,8))
    console.log(name,width+'x'+height,'overflowing:',overflow.length?overflow:'none')
    await page.close()
  }
}finally{await browser.close()}
if(problems.length)console.log('PROBLEMS',[...new Set(problems)])
