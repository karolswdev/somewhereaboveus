import {open,cast,travel} from '/Users/karol/dev/my-world/.claude/worktrees/silver-cord-S/analysis/qa/cord/r25/S/loading/lib.mjs'
import {writeFileSync} from 'node:fs'
const {browser,page}=await open();await page.evaluate(()=>document.getElementById('enter').click());await page.waitForTimeout(1500)
const c=await cast(page,{width:640,height:360});await travel(page,'pool',2500);await c.stop();const t0=await page.evaluate(()=>__loads.at(-1)[1])
let n=0;for(const f of c.frames){const t=Math.round(f.t-t0);if(t>200&&t<2800&&n<200){writeFileSync(process.argv[2]+'/g'+String(n++).padStart(3,'0')+'_'+t+'.jpg',Buffer.from(f.data,'base64'))}}
console.log(n);await browser.close()
