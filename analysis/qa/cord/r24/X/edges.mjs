// The ways in that are not an arch, and what a visitor may do while it waits.
import {open,ticket,travel} from './lib.mjs'
const frames=page=>page.evaluate(()=>__f.filter(x=>x[1]>60).map(x=>Math.round(x[1])).join(' '))
const seen=async(page,ms=4000,file)=>{const t=Date.now(),o=[];let shot=false;while(Date.now()-t<ms){const v=await page.evaluate(()=>{const e=document.getElementById('loading');return e.hidden?0:+getComputedStyle(e).opacity});if(v>.9&&file&&!shot){shot=true;await page.screenshot({path:file})}o.push([Date.now()-t,+v.toFixed(2)]);await page.waitForTimeout(40)}
  const on=o.filter(x=>x[1]>.03);return on.length?`seen ${on[0][0]} to ${on.at(-1)[0]} ms`:'never seen'}
const dir=new URL('.',import.meta.url).pathname
{ // A first night, from the title; then the same browser again.
  const {browser,page,errors}=await open();await page.evaluate(()=>{__f.length=0;document.getElementById('story').click()})
  console.log('first night, from the title:',await seen(page,6000),'| long frames',await frames(page),errors.slice(0,2));await browser.close()}
{ // Continue: a night half way through, on a machine that has never seen the room.
  const {browser,page,errors}=await open();const route=await page.evaluate(async()=>[...(await import('/src/cord/script.ts')).route])
  await ticket(page,route.indexOf('masks'));await page.evaluate(()=>{__f.length=0;document.getElementById('story').click()})
  console.log('continue into masks:',await seen(page,7000),'| long frames',await frames(page),errors.slice(0,2),await page.evaluate(()=>[audit.engine.world.id,document.body.className]));await browser.close()}
{ // Keys, a panel, a photograph and a new window size while it waits.
  const {browser,page,errors}=await open();await page.evaluate(()=>document.getElementById('enter').click());await page.waitForTimeout(1500)
  await page.evaluate(()=>audit.travel('masks'));await page.waitForFunction(()=>audit.engine.world.id==='masks');await page.waitForTimeout(150)
  await page.keyboard.down('KeyW');await page.keyboard.press('KeyP');await page.setViewportSize({width:1000,height:640});await page.keyboard.press('KeyM');await page.waitForTimeout(200);await page.keyboard.press('KeyM')
  await page.waitForFunction(()=>!audit.target,null,{timeout:30000});await page.waitForTimeout(1200)
  console.log('busy hands:',await page.evaluate(()=>({room:audit.engine.world.id,canvas:[document.querySelector('canvas').width,document.querySelector('canvas').height],display:document.getElementById('loading').hidden,z:audit.engine.camera.position.z.toFixed(2)})),errors.slice(0,3));await page.keyboard.up('KeyW')
  // Ascending from a room to the World Disc, never seen.
  await travel(page,'emerge',800);await page.evaluate(()=>{const e=audit.engine;e.camera.position.set(0,1.67,0);e.align();e.arc.invite(e,'resonate')})
  console.log('ascent:',await page.evaluate(()=>audit.engine.arc.active),await seen(page,12000),await page.evaluate(()=>audit.engine.world.id));await browser.close()}
for(const [name,o] of [['phone',{width:390,height:844,context:{hasTouch:true,isMobile:true,deviceScaleFactor:2}}],['phone-wide',{width:844,height:390,context:{hasTouch:true,isMobile:true,deviceScaleFactor:2}}],['calm',{context:{reducedMotion:'reduce'}}]]){
  const {browser,page}=await open(o);await page.evaluate(()=>document.getElementById('enter').click());await page.waitForTimeout(1500);await page.evaluate(()=>audit.travel('masks'))
  console.log(name,await seen(page,6000,dir+'still-'+name+'.png'));await browser.close()}
{ // What asking costs where everything is known, and the page's own thread held for two seconds on purpose.
  const {browser,page}=await open();await page.evaluate(()=>document.getElementById('enter').click());await page.waitForTimeout(1500)
  await page.evaluate(()=>{const m=audit.met;window.__w=[];for(const k of ['waits','learn']){const f=m[k].bind(m);m[k]=()=>{const t=performance.now(),r=f();__w.push(k+' '+(performance.now()-t).toFixed(1));return r}}})
  for(const r of ['masks','gallery','masks','gallery'])await travel(page,r,500)
  console.log('cost, ms:',(await page.evaluate(()=>__w)).join(', '));await browser.close()}
