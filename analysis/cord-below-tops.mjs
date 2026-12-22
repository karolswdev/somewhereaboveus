import {chromium} from 'playwright'
const root='http://localhost:5641'
const order=['mall','emerge','sanctum','arcade','lobby','suite','wardrobe','procession','curtain','organ','cathedral','ritual','pool','gallery','valley','reservoir','citadel','bubbles','spores','desert','park','gorge','pyramids','forest','temple','canal','villa','cloud','spires','masks','apex','terrace','disc','maze']
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
for(const id of process.argv.slice(2)){
  const page=await (await browser.newContext({viewport:{width:800,height:600}})).newPage()
  await page.goto(root+'/?audit');await page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled)
  await page.evaluate(at=>{const s=audit.story;Object.assign(s.data,{at,stage:0,known:['cord','pulse','rise','slow','strip','turn']});s.save()},order.indexOf(id))
  await page.click('#story');await page.waitForFunction(id=>!audit.target&&audit.engine.world.id===id,id,{timeout:30000});await page.waitForTimeout(1500)
  const out=await page.evaluate(async()=>{
    const T=await import('/node_modules/.vite/deps/three.js'),w=audit.engine.world,[l,r,b,f]=w.bounds,rc=new T.Raycaster(),rows=[]
    const meshes=[];w.scene.traverse(o=>{if(o.isMesh&&!o.material.transparent&&o.visible)meshes.push(o)})
    const step=Math.max(1,Math.round((r-l)/28))
    for(let z=b;z<=f;z+=step){let row='';for(let x=l;x<=r;x+=step){
      rc.set(new T.Vector3(x,80,z),new T.Vector3(0,-1,0));const h=rc.intersectObjects(meshes,false)[0]
      const top=h?h.point.y:-99,fl=w.floor(x,z),bl=w.blocked(x,fl+1.67,z)
      row+=(bl?'#':'.')+String(Math.max(-9,Math.min(99,Math.round(top)))).padStart(3)+' '}
      rows.push(String(z).padStart(4)+': '+row)}
    return 'x from '+l+' step '+step+'\n'+rows.join('\n')
  })
  console.log(id+'\n'+out)
  await page.context().close()
}
await browser.close()
