// What the stage does with a photoreal model's surfaces: the room's own car given clearcoat paint, real glass and chrome,
// or (GLB=url) another model in its place, through the same hands as the game's.   node paint.mjs [room]
import {open,go,face,shot,here} from './lib.mjs'
const id=process.argv[2]||'gallery',glb=process.env.GLB||'',{browser,page,errors,wait}=await open(),out=here+'/paint'
if(glb)await page.route(`**/leak-${id}.glb`,async r=>r.fulfill({path:glb,contentType:'model/gltf-binary'}))
await go(page,id)
if(!glb)await page.evaluate(async()=>{const T=await import('/node_modules/.vite/deps/three.js').catch(()=>0)||0,s=audit.story,g=s.object.group;g.traverse(o=>{const m=o.material;if(!m)return
  const k=m.name;if(/paint|body|blue|coach/i.test(k)&&!/glass/i.test(k)){m.color.set('#1d4f86');m.metalness=.35;m.roughness=.38;m.clearcoat=1;m.clearcoatRoughness=.03}})
  window.names=[];g.traverse(o=>o.material&&names.push([o.material.name,o.material.type,o.material.transparent,o.material.opacity,o.material.transmission]));s.dress(s.w)})
console.log(JSON.stringify(await page.evaluate(()=>window.names||[])))
await page.evaluate(()=>{window.alone=setInterval(()=>{const s=audit.story.listeners.small;if(s)s.visible=false},4)})
const views=id==='gallery'?{front:{at:[3.2,-3.2]},near:{at:[3.3,-5.1]},side:{at:[1.7,-6.2]},behind:{at:[5.05,-10.2]}}:{near:{far:.7},mid:{}}
await page.evaluate(()=>audit.story.strip.stay(true))
for(const [n,v] of Object.entries(views)){await face(page,v);await wait(1400);await shot(page,`${out}/${id}${glb?'-glb':''}-${n}.jpg`)}
console.log(await page.evaluate(()=>{const G=audit.story.strip.ghosts;let tris=0;for(const p of G.pairs){const g=p.twin.geometry;tris+=(g.index?.count??g.attributes.position.count)/3}return {tris,meshes:G.pairs.length,env:G.stage.environmentIntensity,key:G.key.intensity,from:G.from.toArray()}}),errors.join('\n'))
await browser.close()
