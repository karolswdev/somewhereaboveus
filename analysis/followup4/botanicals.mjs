// From the project root: node analysis/followup4/botanicals.mjs [zone ...]
import fs from 'node:fs'
import {createServer} from 'vite'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const dir='analysis/followup4/botanicals'
const server=await createServer({server:{host:'127.0.0.1',port:5404,strictPort:true,hmr:false,watch:null},logLevel:'error'})
await server.listen()
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const issues=[]
const cameras={
  valley:{
    shade:[[-4.67,2.38,1.04],[-11,3.98,-12],49,[1,7,13,19]],
    meadow:[[-.77,2.35,5.75],[-7.74,.35,3.54],48,[1,7,13,19]]
  },
  reservoir:{shade:[[3.9,1.71,10],[8.46,2.47,-1.69],53,[1,9,17]]},
  pyramids:{
    fir:[[2.1,6.27,20.36],[-5.3,9.32,14.4],58,[1,3.3]],
    meteor:[[0,2.85,22],[.06,5.75,16],42,[11.92,12.24,12.46,12.78]]
  },
  forest:{fir:[[.38,3.54,16],[-6.3,6.7,4.15],58,[1,3.3]]},
  villa:{fir:[[3.31,7.47,12.39],[16.4,8.19,7],47,[1,3.3]]},
  canal:{},cloud:{},gorge:{},
  mall:{urn:[[4.41,1.54,-4.28],[7.78,1.39,-6],53,[1,3.3]]},
  lobby:{urn:[[-2.64,1.7,-3.04],[-6,1.64,-5.25],57,[1,3.3]]},
  suite:{},arcade:{},
  park:{
    plaza:[[-.64,1.94,5.42],[-3.4,2.21,-1],49,[2.45]],
    parade:[[2.14,1.71,2.33],[-14.8,5.84,1.03],55,[1.93,2.55,3.15]],
    bather:[[1.27,2.64,2.9],[-3,1.91,-1],48],
    coaster:[[-17.63,7.85,19.66],[-15,6.8,4],51,[1.9,2.3,2.8,3.26]],
    ride:[[-14.64,9.1,14.1],[-15,11.3,4.2],45,[2.44]]
  }
}
try{
  const args=process.argv.slice(2)
  fs.mkdirSync(dir,{recursive:true})
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  page.on('pageerror',err=>{issues.push(err.message);console.log(err.message)})
  page.on('console',m=>{if(['error','warning'].includes(m.type())){issues.push(m.text());console.log(m.text())}})
  await page.goto('http://127.0.0.1:5404/analysis/check.html')
  await page.waitForFunction(()=>window.shot!==undefined)
  for(const [id,views] of Object.entries(cameras)){
    if(args.length&&!args.includes(id))continue
    await page.evaluate(id=>shot(id,1),id)
    const details=await page.evaluate(()=>{
      const actors={}
      for(const obj of e.world.scene.children.filter(c=>c.isInstancedMesh&&c.name)){
        actors[obj.name]={count:obj.count,triangles:obj.geometry.index.count/3}
      }
      return {actors,frames:{}}
    })
    if(['pyramids','forest','villa','reservoir','canal','cloud','park'].includes(id)){
      const trees=Object.values(details.actors)
      assert.ok(trees.length>0&&trees.length<=3,id)
      for(const tree of trees)assert.ok(tree.count>0&&tree.triangles<=900&&tree.triangles>=500,id)
    }
    if(['mall','lobby','suite','arcade'].includes(id)){
      assert.ok(details.actors.Canna||details.actors.Calathea,id)
    }
    for(const [label,pose] of Object.entries({wide:null,...views})){
      const frames=pose?.[3]??(label==='wide'&&id==='valley'?[1,10,19]:[1])
      for(const [i,t] of frames.entries()){
        const result=await page.evaluate(({pose,t})=>{
          const c=e.camera,w=e.world
          if(pose){
            c.position.set(...pose[0]);c.lookAt(...pose[1]);c.fov=pose[2];c.updateProjectionMatrix()
          }
          e.draw(t,.016);e.draw(t,.016)
          return {time:t,eye:c.position.toArray(),quaternion:c.quaternion.toArray(),fov:c.fov,
            train:w.scene.children.filter(m=>m.name.startsWith('Coaster')).map(m=>m.position.toArray())}
        },{pose,t})
        const file=id+'-'+label+(i?'-'+(i+1):'')
        if(id==='park'){
          assert.equal(result.train.length,4)
          if(label==='coaster'&&i>0){
            const [a,b]=[result.train[0],details.frames['park-coaster'].train[0]]
            assert.ok(Math.hypot(...a.map((v,j)=>v-b[j]))>1.8)
          }
        }
        details.frames[file]=result
        await page.screenshot({path:dir+'/'+file+'.jpg',quality:96})
      }
    }
    fs.writeFileSync(dir+'/'+id+'.json',JSON.stringify(details,null,2))
    console.log(id,details.actors)
  }
  assert.deepEqual(issues,[])
} finally {
  await browser.close()
  await server.close()
}
