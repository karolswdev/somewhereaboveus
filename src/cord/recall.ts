import * as T from 'three'

// A room kept as one small still, to come back over a later room as a second
// exposure. The stills stay in this browser beside the ticket and are never
// part of it: a ticket carried to another machine recalls in words alone.
const key='skymall.silverCord.memories'
/** Seconds a second exposure stands, and how long it takes to go. */
const stay=9,out=2.5

export class Album{
  private stills:Record<string,string>={}
  private age=-1
  /** What was in the picture as each question was asked (by its id), kept only for as long as the page is open. */
  private moments=new Map<string,string>()
  /** Bumped by each still taken, and when a ticket is let go: one still being packed may no longer be wanted. */
  private taken=0;private latest=new Map<string,number>()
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
  moment(id:string):string|undefined{return this.moments.get(id)}
  /** Keep the frame about to be drawn, for the way home. It is copied after the frame has been drawn and before it is
   * given up (the drawing ends the same task this is called in), so nothing is drawn twice; and packed off the main
   * thread. The whole picture, whatever its shape, squeezed to one size: it is spread over the same picture again.
   * Asked again (they left it and came back), it is the last time that is kept. */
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
    try{
      const still=document.createElement('canvas')
      still.width=640;still.height=360
      still.getContext('2d')!.drawImage(canvas,0,0,640,360)
      still.toBlob(b=>{
        if(!b||this.latest.get(id)!==n)return
        const was=this.moments.get(id)
        if(was)URL.revokeObjectURL(was)
        this.moments.set(id,URL.createObjectURL(b))
      },'image/jpeg',.8)
    }catch{}
  }
  /** Another ticket: what was seen while its questions were asked is not this browser's to show. */
  forget(){
    this.latest.clear()
    for(const url of this.moments.values())URL.revokeObjectURL(url)
    this.moments.clear()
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
