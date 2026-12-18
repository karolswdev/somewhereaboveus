// ASCII plan of one patch of a realm: '#' blocked, 'X' walkable but with
// geometry between knee and eye height (raycast), '.' clear.
//   node analysis/overnight/slice.mjs <id> <x0> <x1> <z0> <z1> [step]
import {chromium} from 'playwright'
const [id,x0,x1,z0,z1,step=.5]=process.argv.slice(2).map((v,i)=>i?+v:v)
const browser=await chromium.launch({channel:'chrome'})
try{
  const p=await browser.newPage()
  await p.goto('http://localhost:'+(process.env.PORT||5193)+'/analysis/check.html')
  await p.waitForFunction(()=>window.shot)
  console.log(await p.evaluate(async({id,x0,x1,z0,z1,step})=>{
    const T=await import('/node_modules/.vite/deps/three.js')
    shot(id);const w=e.world;w.scene.updateMatrixWorld(true)
    const actors=new Set();for(const a of w.actors)a.traverse(o=>actors.add(o))
    const targets=[];w.scene.traverse(o=>{const m=o.material;if(o.isMesh&&o.visible&&!actors.has(o)&&m&&!m.transparent&&!m.isShaderMaterial)targets.push(o)})
    const rc=new T.Raycaster();rc.camera=e.camera;let out=''
    for(let z=z1;z>=z0-1e-6;z-=step){
      for(let x=x0;x<=x1+1e-6;x+=step){
        const y=w.floor(x,z)+1.67;e.camera.position.set(x,y,z)
        if(w.blocked(x,y,z)){out+='#';continue}
        rc.set(new T.Vector3(x,y+.03,z),new T.Vector3(0,-1,0));rc.far=1.2
        out+=rc.intersectObjects(targets,false).length?'X':'.'
      }
      out+=' '+z.toFixed(1)+'\n'
    }
    return out
  },{id,x0,x1,z0,z1,step}))
}finally{await browser.close()}
