// The HUD withdraws 30 s after entering; a centre line says how to call it
// back and dissolves 15 s later; H brings the HUD back.
//   [PORT=5193] node analysis/overnight/veil.mjs <folder>
import {chromium} from 'playwright'
const dir='analysis/qa/overnight/'+(process.argv[2]||'veil')
const b=await chromium.launch({channel:'chrome'}),p=await b.newPage({viewport:{width:1280,height:720}})
const errors=[];p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>m.type()==='error'&&errors.push(m.text()))
await p.goto('http://localhost:'+(process.env.PORT||5193)+'/');await p.waitForSelector('#enter:enabled');await p.click('#enter')
const state=()=>p.evaluate(()=>({cls:document.body.className,header:getComputedStyle(document.querySelector('header')).opacity,vis:getComputedStyle(document.querySelector('header')).visibility,hint:getComputedStyle(document.querySelector('#veil')).opacity}))
const t0=Date.now(),at=async(s,name)=>{await p.waitForTimeout(Math.max(0,s*1000-(Date.now()-t0)));console.log(String(s).padStart(3),name.padEnd(10),JSON.stringify(await state()));await p.screenshot({path:`${dir}/${name}.jpg`,quality:85})}
await at(8,'early');await at(28,'before');await at(37,'hint');await at(44,'late-hint');await at(51,'gone')
await p.keyboard.press('h');await at(53,'h-back')
await p.keyboard.press('h');await at(55,'h-hide')
await p.keyboard.press('h');await at(57,'h-again')
await at(89,'reveiled')
await p.mouse.move(640,360);await p.mouse.move(600,300);await at(90,'mid-move')
await p.mouse.move(640,30);await p.mouse.move(600,20);await at(91,'edge-move')
console.log(errors.length?errors:'no errors');await b.close()
