// Run against Vite with node analysis/story-hood.mjs. Measure the bow, nod and sideways glance.
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {Matrix3,Vector3} from 'three'

// Find the rigid transform that best matches the hood, using only the top
// of the head. Measuring from a bone here would miss post-skin shader motion.
function centroid(a){
  return a.reduce((v,p)=>v.add(p),new Vector3()).divideScalar(a.length)
}
function bestFit(ref,current){
  const from=centroid(ref),to=centroid(current)
  const cov=new Matrix3().multiplyScalar(0)
  for(const [i,p] of ref.entries()){
    const x=p.clone().sub(from).toArray(),y=current[i].clone().sub(to).toArray()
    for(let j=0;j<9;j++)cov.elements[j]+=x[Math.floor(j/3)]*y[j%3]
  }
  assert(cov.determinant()>0,'Missing or degenerate hood geometry')
  // Polar decomposition of the cross covariance.
  for(let i=0;i<24;i++){
    const it=cov.clone().invert().transpose()
    cov.elements.forEach((v,j)=>{cov.elements[j]=.5*(v+it.elements[j])})
  }
  return p=>p.clone().sub(from).applyMatrix3(cov).add(to)
}
const mm=(a,b)=>1000*Math.sqrt(a.reduce((sum,p,i)=>sum+p.distanceToSquared(b[i]),0)/a.length)
function verify(frames){
  const points=a=>a.map(v=>new Vector3(...v))
  const hood=points(frames[150].hood),band=points(frames[150].band)
  let peak=0,motion=0
  for(const [n,f] of Object.entries(frames)){
    const h=points(f.hood),b=points(f.band)
    assert.equal(h.length,hood.length)
    assert.equal(b.length,band.length)
    const fit=bestFit(hood,h)
    const slip=mm(band.map(fit),b)
    peak=Math.max(peak,slip)
    motion=Math.max(motion,mm(h,hood))
    console.log(n,'hood fit',mm(hood.map(fit),h).toFixed(2),'mm, headset slip',slip.toFixed(2),'mm')
  }
  assert(motion>15,'No head motion during test')
  assert(peak<5,'Headphones slip by '+peak.toFixed(2)+' mm')
}

const root=process.env.SKY_URL||'http://localhost:5187'
const path='analysis/qa/story/hood'
mkdirSync(path,{recursive:true})
const b=await chromium.launch({channel:'chrome'})
const p=await b.newPage({viewport:{width:720,height:540}})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-300))})
try{
  await p.addInitScript(()=>{
    // Capture final clip-space vertex coordinates through the actual vertex shader.
    const proto=WebGL2RenderingContext.prototype,link=proto.linkProgram,arrays=proto.drawArrays
    proto.linkProgram=function(program){
      this.transformFeedbackVaryings(program,['gl_Position'],this.SEPARATE_ATTRIBS)
      return link.call(this,program)
    }
    for(const name of ['drawArrays','drawElements']){
      const orig=proto[name]
      proto[name]=function(...args){
        const o=window.sampleMesh
        if(o){
          window.sampleMesh=null
          const gl=this,n=o.geometry.attributes.position.count
          const buf=gl.createBuffer()
          gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER,buf)
          gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER,n*16,gl.STREAM_READ)
          gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,buf)
          gl.enable(gl.RASTERIZER_DISCARD)
          gl.beginTransformFeedback(gl.POINTS)
          arrays.call(gl,gl.POINTS,0,n)
          gl.endTransformFeedback()
          gl.disable(gl.RASTERIZER_DISCARD)
          const coords=new Float32Array(4*n)
          gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,coords)
          gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,null)
          gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER,null)
          gl.deleteBuffer(buf)
          const out=window.result[o.label]??=[]
          const pos=o.position.clone(),c=window.observer
          for(let i=0;i<n;i+=5){
            if(o.label==='hood'&&o.geometry.attributes.position.getY(i)<1.61)continue
            pos.fromArray(coords,4*i).multiplyScalar(1/coords[4*i+3]).unproject(c)
            out.push(pos.toArray())
          }
        }
        return orig.apply(this,args)
      }
    }
  })
  await p.goto(root+'/analysis/check.html')
  await p.waitForFunction(()=>window.shot!==undefined)
  await p.evaluate(async()=>{
    const {listener}=await import('/src/story/rig.ts')
    e.load('mall')
    const w=e.world,c=e.camera
    c.position.set(9.5,1.67,-12.1);c.lookAt(12.45,1.05,-12.92);e.align()
    const worker=listener(w)
    worker.position.set(11.62,0,-13.36)
    worker.rotation.y=-1.05
    w.scene.add(worker)
    const hood=worker.children[0]
    const phones=worker.getObjectByName('Head socket')
    const view=window.observer=c.clone()
    view.fov=17;view.aspect=4/3;view.updateProjectionMatrix()
    function sample(o,label){
      o.label=label
      const old=o.onBeforeRender
      o.onBeforeRender=function(...a){
        old.apply(this,a)
        if(a[2]===view)window.sampleMesh=o
      }
    }
    sample(hood,'hood')
    phones?.traverse(o=>{if(o.isMesh)sample(o,'band')})
    let frame=0
    window.take=stop=>{
      const dt=1/60
      while(frame<stop){
        frame++
        if(frame===151){w.resonance.origin.copy(c.position);w.resonance.start=frame*dt}
        if(frame===277)worker.nod()
        if(frame===333){w.presence.active=true;w.presence.position.copy(worker.position);w.presence.position.y=1.6;w.presence.position.x+=1}
        if(frame===381)w.presence.active=false
        if(frame===395)worker.nod()
        w.update(frame*dt,dt)
      }
      const a=worker.rotation.y+1.23
      view.position.copy(worker.position);view.position.y+=1.19
      const aim=view.position.clone()
      view.position.x+=1.69*Math.sin(a);view.position.z+=1.69*Math.cos(a)
      view.lookAt(aim);view.updateMatrixWorld()
      window.result={}
      e.renderer.setSize(720,540,false)
      e.renderer.render(w.scene,view)
      window.result.yaw=hood.userData.motion.y
      return {frame:window.result,jpeg:e.renderer.domElement.toDataURL("image/jpeg",.94)}
    }
  })
  const results={}
  for(const n of [150,170,200,215,254,276,283,302,334,355,399,460]){
    const {frame,jpeg}=await p.evaluate(n=>take(n),n)
    assert(Math.abs(frame.yaw)<.5,"Overshoot in sustained glance")
    results[n]=frame
    writeFileSync(path+'/'+n+'.jpg',Buffer.from(jpeg.split(',')[1],'base64'))
  }
  assert(Math.abs(results[355].yaw)>.04,"No sideways glance")
  verify(results)
  assert.deepEqual(errors,[])
}finally{await b.close()}
