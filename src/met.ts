import type * as T from 'three'

// What this machine has already been through. A program that is new to it holds the picture up while the driver makes
// it; one it has met comes straight back, in this sitting or in a later one (the browser and the driver keep them).
// Nothing in the page says which it will be, so it is written down here: every program by its own text, and every room
// by its name.
const key='skymall.met.v1'
/** Fewer new programs than this are over before anything could be shown. */
const few=3
// (Another version of the browser, or a new driver under it, starts with nothing kept.)
const by=navigator.userAgent
type Made=T.WebGLProgram&{program?:unknown}

export class Met{
  private rooms=new Set<string>()
  private marks=new Set<string>()
  /** The programs met in this sitting, by three's own name for them, so that each text is read once. */
  private seen=new Set<string>()
  private fresh:string[]=[]
  /** How many of the last ones asked about were new here. */
  unmet=0
  private keep=0
  constructor(private r:T.WebGLRenderer){
    this.read()
    window.addEventListener('pagehide',()=>{if(this.keep)this.write()})
  }
  // (Another tab may have met others since.)
  private read(){
    try{
      const was=JSON.parse(localStorage.getItem(key)??'null')
      if(was?.by!==by||!Array.isArray(was.rooms)||typeof was.marks!=='string')return
      for(const id of was.rooms)this.rooms.add(id)
      for(const m of was.marks.split(' '))this.marks.add(m)
    }catch{}
  }
  private write(){
    clearTimeout(this.keep);this.keep=0
    this.read()
    try{localStorage.setItem(key,JSON.stringify({by,rooms:[...this.rooms],marks:[...this.marks].join(' ')}))}catch{}
  }
  /** Whether this room, dressed this way, has been drawn here before. */
  room(id:string){return this.rooms.has(id)}
  /** What is standing now has long been made, whenever it came up: called before a room goes. */
  learn(){this.waits();for(const m of this.fresh)this.marks.add(m)}
  /** Programs have been begun (Engine.stage) and nobody has waited for them yet: will that be a wait to be seen? */
  waits(){
    const gl=this.r.getContext()
    this.unmet=0
    this.fresh=[]
    for(const p of (this.r.info.programs??[]) as Made[]){
      if(!p.program||this.seen.has(p.cacheKey))continue
      this.seen.add(p.cacheKey)
      const m=mark(gl.getShaderSource(p.vertexShader)??'',mark(gl.getShaderSource(p.fragmentShader)??'')).toString(36)
      this.fresh.push(m)
      if(!this.marks.has(m))this.unmet++
    }
    return this.unmet>=few
  }
  /** The room has been drawn: it and all it asked for are met. */
  drawn(id:string){
    if(this.r.getContext().isContextLost())return
    if(this.rooms.has(id)&&!this.fresh.length)return
    this.rooms.add(id)
    for(const m of this.fresh)this.marks.add(m)
    this.fresh=[]
    // Written once the room has settled, not on a frame that is already long.
    clearTimeout(this.keep)
    this.keep=window.setTimeout(()=>this.write(),2500)
  }
}
/** A number for a text: all of its beginning, where three writes what makes one program unlike another, and every
 * seventh letter of the rest. */
function mark(text:string,h=0x811c9dc5){
  h=Math.imul(h^text.length,0x01000193)
  for(let i=0;i<text.length;i+=i<5000?1:7)h=Math.imul(h^text.charCodeAt(i),0x01000193)
  return h>>>0
}
