// From the project root: node analysis/followup3/water.mjs [zone ...]
// A private Vite server isolates screenshots from development HMR reloads.
import fs from 'node:fs'
import {createServer} from 'vite'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const dir='analysis/followup3/water'
const server=await createServer({server:{host:'127.0.0.1',port:5304,strictPort:true,hmr:false},logLevel:'error'})
await server.listen()
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const issues=[]
const impactCount={valley:6,reservoir:4,citadel:12,pool:3,gallery:8,gorge:1}
const cameras={
  valley:{
    falls:[[-4.7,1.42,.51],[-10,1.98,-12],47],
    crest:[[-6.2,3.8,-7.3],[-9.5,2.14,-11.2],51],
    plunge:[[-7.02,.024,-5.27],[-9.2,-.92,-9.6],46],
    terraces:[[-9.1,4.23,-11.42],[-12.5,4.29,-18.54],48]
  },
  reservoir:{
    bank:[[.21,1.43,13.3],[-1.28,-.028,9.96],52],
    sluice:[[-1.52,1.07,-.67],[0,1.26,-5.85],46],
    crest:[[-1,3.36,-3.48],[.08,2.76,-6.27],44],
    plunge:[[.91,.73,-2.14],[-.08,.16,-5.17],42],
    pipe:[[-1.52,1.14,5.02],[-5.04,.73,1.87],48]
  },
  citadel:{
    falls:[[.15,1.54,3.86],[-2,2.46,-6.3],46],
    crest:[[-.12,4.96,-1.7],[-2.25,3.59,-6.22],49],
    plunge:[[-3.14,1.01,-.33],[-1.93,.32,-4.68],46]
  },
  pool:{
    crest:[[-1,6.84,-4],[-8.36,5.45,-6.35],42],
    falls:[[-1.11,1.64,.27],[-7.11,2.45,-5.79],51],
    plunge:[[-3.4,2.3,-1.62],[-6.91,.31,-3.62],43],
    slide:[[1.13,.91,-.9],[-.26,.15,-4.4],47]
  },
  gallery:{
    crest:[[4.53,4.4,-5.27],[5.38,4.94,-8.04],48],
    side:[[5.66,1.67,-4.41],[11.61,2.31,-3],58],
    back:[[1.69,1.61,-15.9],[5.47,.31,-15.39],53],
    curtain:[[4.32,1.63,-1.63],[5.15,2.53,-7.72],53],
    plunge:[[4.41,1.04,-5.58],[4.77,.195,-7.72],42],
    slide:[[-2.55,1.31,.53],[-1.06,.22,-3.19],44]
  },
  gorge:{
    falls:[[-2,1.65,-1.95],[3.93,2.14,-4.02],48],
    plunge:[[-.58,.85,-2.96],[2.98,.15,-4.02],43]
  }
}
try{
  const args=process.argv.slice(2)
  fs.mkdirSync(dir,{recursive:true})
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  page.on('pageerror',err=>issues.push(err.message))
  page.on('console',m=>{if(['error','warning'].includes(m.type()))issues.push(m.text())})
  await page.goto('http://127.0.0.1:5304/analysis/check.html')
  await page.waitForFunction(()=>window.shot!==undefined)
  for(const [id,views] of Object.entries(cameras)){
    if(args.length&&!args.includes(id))continue
    await page.evaluate(id=>shot(id,1),id)
    const details={}
    for(const [label,pose] of Object.entries({wide:null,...views})){
      const frames=label==='plunge'?[1.02,1.24,1.46]:[1.02]
      for(const [i,t] of frames.entries()){
        const result=await page.evaluate(({pose,t})=>{
          const c=e.camera,w=e.world
          if(pose){
            c.position.set(...pose[0]);c.lookAt(...pose[1]);c.fov=pose[2];c.updateProjectionMatrix()
          }
          e.draw(t,.016);e.draw(t,.016)
          return {time:t,eye:c.position.toArray(),quaternion:c.quaternion.toArray(),fov:c.fov,
            inWalkBounds:!w.blocked(...c.position.toArray()),heightAboveGround:c.position.y-w.floor(c.position.x,c.position.z),
            impacts:w.wakes.uniforms.count.value}
        },{pose,t})
        const file=id+'-'+label+(i?'-'+(i+1):'')
        assert.equal(result.impacts,impactCount[id],file)
        details[file]=result
        await page.screenshot({path:dir+'/'+file+'.jpg',quality:96})
      }
    }
    fs.writeFileSync(dir+'/'+id+'.json',JSON.stringify(details,null,2))
    console.log(id,Object.keys(details).length,'views,',details[id+'-wide'].impacts,'registered impacts')
  }
  assert.deepEqual(issues,[])
} finally {
  await browser.close()
  await server.close()
}
