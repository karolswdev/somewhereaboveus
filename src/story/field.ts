import * as T from 'three'
import type {Engine} from '../engine'
import type {World} from '../world'

// These are encounters in passing. The worker keeps the object, the room
// itself receives the last cut, and no transaction interrupts the walk.
export const passing=new Set([
  'sanctum','arcade','procession','organ','ritual','gallery','reservoir','citadel',
  'bubbles','spores','park','pyramids','canal','spires','masks','terrace'
])

// These actions end where they happen. No backtracking to the entrance
// after a ride or searching for an extra trigger after playing a phrase.
export const onLocation=new Set(['organ','park','spires','bubbles','ritual','reservoir','gallery','masks'])

// Middle scenes use the instrument, landscape or ride at that address.
export const tasks:Record<string,string>={
  mall:'Go up the right escalator. Step onto the upper gallery.',
  emerge:'Look up into the vault from the light. Let the light answer.',
  sanctum:'At the lamp, levitate beneath the beams.',
  arcade:'Sound the vault with {act} under the coloured glass.',
  lobby:'Look down into the pool from the light. Let the light answer.',
  suite:'Slow the tape with Dream Time by the light.',
  wardrobe:'Brush past the coats to reach the next lamp.',
  procession:'Stand still on the light. Let the shadows pass.',
  curtain:'Look up from the lamp at the hanging moons.',
  organ:'Face the organ on the left. Play 1, 3, 5, 8 in order.',
  cathedral:'Use {act} at the light to send a note down the cable.',
  ritual:'At the lamp, levitate over the ring.',
  pool:'Look down into the water from the light.',
  gallery:'Walk under the waterfall on the right.',
  valley:'Follow the procession to the light and look back at the entrance.',
  reservoir:'Slow the rain with Dream Time at the lamp.',
  citadel:'Look up at the rising water from the light.',
  bubbles:'Tap a low bubble nearby or sprint into one to pop it.',
  spores:'At the lamp, levitate into the mist.',
  desert:'Walk to the light. Look down at the foundations.',
  park:'Climb the left stairs by the loop. Board with {act} and ride a full circuit.',
  gorge:'Go to the light and turn back to face the way you came.',
  pyramids:'Stand still at the light or sound the beams with {act}.',
  forest:'At the light, use {act} to knock on the door.',
  temple:'At the light, levitate beside the towers.',
  canal:'Look down from the lamp to read the bill.',
  villa:'Slow the recording with Dream Time at the lamp.',
  cloud:'At the light, use {act} to close the circuit.',
  spires:'Walk straight into the orange chute. Ride it to the bottom.',
  masks:'Approach the fountain and sound the masks with {act}.',
  apex:'At the light, look towards the ceiling.',
  terrace:'Look down at the tiles from the light.',
  disc:'Cross the bridge and use {act} at the lamp to mend the contact.',
  maze:'At the light, look up after the guide.'
}

export function station(e:Engine,page:number){
  const w=e.world
  if(w.id==='apex'&&page===0)return new T.Vector3(1.4,1.55,-13)
  if(w.id==='gallery'&&page===2)return new T.Vector3(4.53,w.floor(4.53,-9.6)+1.55,-9.6)
  if(w.id==='desert'&&page===2)return new T.Vector3(-1.6,w.floor(-1.6,-9)+1.55,-9)
  if(w.id==='mall'&&page===0)return new T.Vector3(12.7,1.55,-12.65)
  if(w.id==='mall'&&page===2)return new T.Vector3(1.05,6.75,-29.65)
  if(w.id==='spires'&&page===0)return new T.Vector3(-3.1,41.55,19.5)
  if(w.id==='spires')return page===2?new T.Vector3(5,41.5,20.86):new T.Vector3(0,41.5,17.4)
  if(page===1){
    const fixed:Record<string,number[]>={
      mall:[6.37,6.87,-28],organ:[-5.7,1.67,9.7],gallery:[4.53,1.67,-7.91],
      park:[-10.5,2.7,3.3],masks:[0,1.67,6],disc:[0,1.67,11]
    }
    const p=fixed[w.id]
    if(p)return new T.Vector3(p[0],p[1],p[2])
  }
  const p=e.track.getPointAt([.17,.48,.8][page])
  p.y=w.floor(p.x,p.z)+1.55
  return p
}

export function instrument(id:string){
  if(['sanctum','ritual','spores','temple'].includes(id))return 'Levitate'
  if(['suite','reservoir','villa'].includes(id))return 'Dream Time'
}

// An exposed filament in the air with a little pool of dust caught in its light.
export function makeLamp(w:World,answers:number[]){
  const g=new T.Group()
  g.name='Listening light'
  const cool=w.id==='disc'&&answers[4]===1
  const gold=new T.MeshBasicMaterial({color:cool?0x88baff:0xffcc75,toneMapped:false})
  const glass=new T.MeshBasicMaterial({color:0xfff6cf,toneMapped:false})
  const heart=new T.Mesh(new T.SphereGeometry(.075,16,12),glass)
  heart.scale.y=1.94
  g.add(heart)
  const ink=new T.Color(cool?0x8dbbff:0xffce81)
  const dust=new T.BufferGeometry()
  const motes=new Float32Array(72*3)
  for(let i=0;i<72;i++){
    const r=.55*Math.sqrt(i/72)
    motes[i*3]=r*Math.sin(i*2.4)
    motes[i*3+1]=1.7*((i*.317)%1)-.85
    motes[i*3+2]=r*Math.cos(i*2.4)
  }
  dust.setAttribute('position',new T.BufferAttribute(motes,3))
  const motesLight=new T.Points(dust,new T.PointsMaterial({color:ink,size:.032,transparent:true,opacity:.77,blending:T.AdditiveBlending,depthWrite:false}))
  g.add(motesLight)
  const halo=new T.Mesh(new T.PlaneGeometry(1.95,2.52),new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms:{ink:{value:ink}},
    vertexShader:`varying vec2 p;
      void main(){
        p=uv-.5;
        gl_Position=projectionMatrix*(modelViewMatrix*vec4(0.,0.,0.,1.)+vec4(position.xy,0.,0.));
      }`,
    fragmentShader:`varying vec2 p;uniform vec3 ink;
      void main(){
        float light=pow(max(0.,1.-length(p)*2.),3.);
        light+=.8*pow(max(0.,1.-length(vec2(p.x*11.,p.y))*2.),2.);
        gl_FragColor=vec4(ink,light);
      }`
  }))
  g.add(halo)
  if(w.id==='cloud'){
    // The break in the shell admits a piece of either sky or street.
    const sky=answers[3]===1
    const token=new T.Mesh(sky?new T.OctahedronGeometry(.2):new T.SphereGeometry(.18,20,10),sky?glass:gold)
    token.scale.set(sky?.65:1.55,sky?1.7:.7,1)
    token.position.y=.99
    g.add(token)
    w.tick(t=>{token.rotation.y=t*.66})
  }
  if(w.id==='villa'){
    const cloth=new T.Mesh(new T.PlaneGeometry(1.3,.52,16,6),new T.MeshBasicMaterial({color:0xe47752,side:T.DoubleSide}))
    cloth.position.y=-.91
    g.add(cloth)
    const points=cloth.geometry.attributes.position
    w.tick(t=>{
      for(let j=0;j<points.count;j++)points.setZ(j,.11*Math.sin(t*1.6+points.getX(j)*5))
      points.needsUpdate=true
    })
    if(answers[2])for(let i=0;i<17;i++){
      const reed=new T.Mesh(new T.ConeGeometry(.026,.26,5),gold)
      reed.position.set((i-8)*.071,-.64,.09)
      reed.rotation.z=Math.sin(i)*.27
      g.add(reed)
    }
  }
  w.scene.add(g)
  w.tick(t=>{
    if(!g.visible)return
    motesLight.rotation.y=t*.22
    motesLight.position.y=.14*Math.sin(t*.86)
    halo.position.y=heart.position.y=.054*Math.sin(t*1.74)
    heart.rotation.y=t
  })
  return g
}

export function direction(e:Engine,point:T.Vector3){
  const p=e.camera.position,dx=point.x-p.x,dz=point.z-p.z
  const turn=Math.atan2(dx,-dz)+e.yaw
  const side=Math.cos(turn)<-.78?'Behind you':Math.abs(Math.sin(turn))<.25?'Ahead':Math.sin(turn)>0?'Right':'Left'
  return side+' · '+Math.ceil(Math.hypot(dx,dz))+' m'+(point.y>p.y+3?' · above':point.y<p.y-3?' · below':'')
}
