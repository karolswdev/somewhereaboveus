import * as T from 'three'

// A room kept as one small still, to come back over a later room as a second
// exposure. The stills stay in this browser beside the ticket and are never
// part of it: a ticket carried to another machine recalls in words alone.
const key='skymall.silverCord.memories'
/** Seconds a second exposure stands, and how long it takes to go. */
const stay=9,out=2.5
// The small one, painted out of the stills kept at its questions (`Album.figure`): about so many places on each piece of
// it, and the metres round each that are taken with it (its lace drifts, and no outline of it is to be left), and round the
// light in its hood, so high up: all of it, and as far as it shines on the air.
const places=110,round=.2,glow=.34,shine=.75,lit=1.12
/** The size a still is kept at. */
const wide=640,high=360
const spot=new T.Vector3()

export class Album{
  private stills:Record<string,string>={}
  private age=-1
  /** What was in the picture as each question was asked (by its id), kept only for as long as the page is open. */
  private moments=new Map<string,HTMLCanvasElement>()
  /** Bumped by each still taken, and when a ticket is let go: one still to be packed may no longer be wanted. */
  private taken=0;private latest=new Map<string,number>()
  /** The small one and the camera it is seen by, while it is in the room, and how high a floor lies that shows it again
   * upside down (`glass`), if one does. The one who asks is not part of what is
   * remembered: laid over a room it is standing in, there would be two of it. */
  figure?:()=>{actor:T.Object3D,camera:T.PerspectiveCamera,glass?:number}|undefined
  constructor(private picture:HTMLElement,private snap:()=>string){
    try{
      const kept=JSON.parse(localStorage.getItem(key)??'{}')
      if(kept&&typeof kept==='object')for(const [room,still] of Object.entries(kept))
        if(typeof still==='string'&&still.startsWith('data:image/'))this.stills[room]=still
    }catch{}
  }
  has(room:string){return !!this.stills[room]}
  /** The still kept of a room, if there is one. */
  still(room:string):string|undefined{return this.stills[room]}
  /** Keep the room as it looks this frame. Once is enough: the first sight is the one remembered. */
  keep(room:string){
    if(this.stills[room])return
    try{
      this.stills[room]=this.snap()
      localStorage.setItem(key,JSON.stringify(this.stills))
    }catch{}
  }
  /** The picture as a question was asked, if this night has it. */
  moment(id:string):HTMLCanvasElement|undefined{return this.moments.get(id)}
  /** Keep the frame about to be drawn, for the way home. It is copied after the frame has been drawn and before it is
   * given up (the drawing ends the same task this is called in), so nothing is drawn twice; and it stays a picture, never
   * packed into a file: that would have the main thread wait for the frame to be read back. The whole picture, whatever its
   * shape, squeezed to one size: it is spread over the same picture again. Asked again (they left it and came back), it is
   * the last time that is kept. */
  mark(id:string,canvas:HTMLCanvasElement){
    const n=++this.taken,{width,height}=canvas
    this.latest.set(id,n)
    queueMicrotask(()=>{
      // Resized after it was drawn, the canvas is empty until the next frame has been (its own turn comes before this one's).
      if(canvas.width===width&&canvas.height===height)this.pack(id,n,canvas)
      else requestAnimationFrame(()=>this.pack(id,n,canvas))
    })
  }
  private pack(id:string,n:number,canvas:HTMLCanvasElement){
    if(this.latest.get(id)!==n)return
    try{
      const still=document.createElement('canvas')
      still.width=wide;still.height=high
      still.getContext('2d')!.drawImage(canvas,0,0,wide,high)
      this.alone(still)
      this.moments.set(id,still)
    }catch{}
  }
  // Take the small one out of a still: it is cut out softly, along its own outline, and what stands round it is drawn in
  // over the place. The picture is halved until the hole is gone, and each size laid under the next one up, so that the
  // nearest colours come from nearest by. A few small draws and nothing read back: nothing waits for it.
  private alone(still:HTMLCanvasElement){
    const seen=this.figure?.()
    if(!seen||!seen.actor.visible)return
    const {actor,camera,glass}=seen,sheet=(w:number,h:number)=>{
      const n=document.createElement('canvas');n.width=w;n.height=h
      const c=n.getContext('2d')!;c.imageSmoothingQuality='high'
      return [n,c] as const
    }
    // Its outline, small, so that spread over the still again it has a soft edge.
    const w=wide/4,h=high/4,[cut,c]=sheet(w,h),[soft,s]=sheet(w/4,Math.ceil(h/4)),at=camera.projectionMatrix.elements,tall=at[5]*h/2
    // (Squeezed to this one shape, a round is wider or narrower than it is high.)
    const lean=at[0]*w/(at[5]*h)
    // Where `spot` falls on it: across, down, and how many of its dots a metre is there.
    const seat=()=>{
      const far=-spot.applyMatrix4(camera.matrixWorldInverse).z
      if(far<.2)return 0
      spot.applyMatrix4(camera.projectionMatrix)
      spot.set((spot.x+1)*w/2,(1-spot.y)*h/2,0)
      return tall/far
    }
    c.beginPath()
    actor.traverseVisible(o=>{
      const m=o as T.Mesh,at=m.isMesh&&!(m.material as T.ShaderMaterial).isShaderMaterial?m.geometry.getAttribute('position'):undefined
      if(at)for(let i=0,step=Math.max(1,Math.floor(at.count/places));i<at.count;i+=step)for(const over of glass===undefined?[true]:[true,false]){
        spot.fromBufferAttribute(at,i).applyMatrix4(m.matrixWorld)
        if(!over)spot.y=2*glass!-spot.y
        const q=seat()*round
        if(q){c.moveTo(spot.x+q*lean,spot.y);c.ellipse(spot.x,spot.y,q*lean,q,0,0,Math.PI*2)}
      }
    })
    c.fill()
    for(const y of [actor.position.y+lit,...glass===undefined?[]:[2*glass-actor.position.y-lit]]){
      spot.copy(actor.position).y=y
      const m=seat()
      if(!m)continue
      const g=c.createRadialGradient(0,0,glow*m,0,0,shine*m)
      g.addColorStop(0,'#000');g.addColorStop(1,'#0000')
      c.fillStyle=g;c.setTransform(lean,0,0,1,spot.x,spot.y);c.fillRect(-shine*m,-shine*m,2*shine*m,2*shine*m)
    }
    s.drawImage(cut,0,0,soft.width,soft.height)
    const d=still.getContext('2d')!
    d.globalCompositeOperation='destination-out'
    // (Twice: nothing of it may be left where it is all but gone.)
    d.drawImage(soft,0,0,wide,high);d.drawImage(soft,0,0,wide,high)
    const sizes=[[still,d] as const]
    for(let w=wide,h=high;h>3;){
      w=Math.ceil(w/2);h=Math.ceil(h/2)
      const less=sheet(w,h)
      less[1].drawImage(sizes[sizes.length-1][0],0,0,w,h)
      sizes.push(less)
    }
    // (The least of them is laid under itself first, until there is nothing of the hole in it to darken the rest.)
    const last=sizes.length-1
    for(let i=last+3;i>=0;i--){
      const [to,t]=sizes[Math.min(i,last)]
      t.globalCompositeOperation='destination-over'
      t.drawImage(sizes[Math.min(i+1,last)][0],0,0,to.width,to.height)
    }
  }
  /** Another ticket: what was seen while its questions were asked is not this browser's to show. */
  forget(){
    this.latest.clear();this.moments.clear()
  }
  /** Lay an earlier room over this one. Without its still there is only what is said. */
  show(room:string){
    const still=this.stills[room],p=this.picture
    this.age=0
    if(!still)return
    p.style.backgroundImage='url('+still+')'
    p.classList.remove('run')
    void p.offsetWidth
    p.classList.add('run')
  }
  get showing(){return this.age>=0}
  /** How strongly the earlier room stands over this one, 0..1: the film's own echo follows it. */
  update(dt:number){
    if(this.age<0)return 0
    this.age+=dt
    const k=T.MathUtils.smoothstep(this.age,0,2.2)*(1-T.MathUtils.smoothstep(this.age,stay,stay+out))
    this.picture.style.opacity=String(.62*k)
    if(this.age>stay+out)this.clear()
    return k
  }
  clear(){
    this.age=-1
    this.picture.classList.remove('run')
    this.picture.style.opacity='0'
  }
  /** A new ticket remembers nothing. */
  erase(){
    this.clear();this.forget();this.stills={}
    try{localStorage.removeItem(key)}catch{}
  }
}
