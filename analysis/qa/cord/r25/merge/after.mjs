// On the last code: the bell at Vesper Falls rung, then the room left at once (nothing of it goes along); a carried question
// answered beside somebody (no encounter); Story Mode left with the car through; page errors.
import {open,go,face} from './e-lib.mjs'
const {browser,page,errors,wait}=await open(),snd=()=>page.evaluate(()=>{const b=audit.story.below,c=b.chain;return {through:b.turned?.through?.name??null,leaning:+(b.leaning-c.c.currentTime).toFixed(2),ducked:b.ducked?+(b.ducked-c.c.currentTime).toFixed(2):0}})
await go(page,'citadel');await face(page);await page.keyboard.press('KeyE');await wait(900);console.log('bell',await snd(),'rang',await page.evaluate(()=>audit.story.rang))
await page.evaluate(()=>audit.travel('villa'));await page.waitForFunction(()=>audit.engine.world.id==='villa'&&!audit.target);await wait(400);console.log('left',await snd())
await go(page,'gallery');await page.evaluate(()=>{const p=audit.engine.camera.position;p.x=5.7;p.z=-3.4});await wait(500);await page.keyboard.press('KeyE');await wait(1500)
const falls=()=>page.evaluate(()=>{let n=0;audit.engine.world.scene.traverse(o=>{if(o.renderOrder===-2.05)n++});return n})
console.log('water drawn first',await falls());await wait(3500);console.log('after',await falls())
await page.keyboard.press('KeyE');await wait(1200);await page.evaluate(()=>document.getElementById('switchMode').click());await wait(1500);console.log('left the story',await falls(),await page.evaluate(()=>audit.story.active))
console.log('ERRORS',errors);await browser.close()
