// One line of the take log at a time, low on the picture. Nothing here is
// a button and nothing appears at once: a slate, then her pencil.
type Item={slate?:string,text:string,memory?:boolean,then?:()=>void}
export class Words{
  private queue:Item[]=[]
  private current?:Item
  private t=0
  private hold=0
  private reduced=matchMedia('(prefers-reduced-motion: reduce)')
  constructor(private slate:HTMLElement,private line:HTMLElement,private hintEl:HTMLElement){}
  get busy(){return !!this.current||this.queue.length>0}
  say(lines:string[],slate?:string,then?:()=>void,memory=false){
    lines.forEach((text,i)=>this.queue.push({text,slate,memory,then:i===lines.length-1?then:undefined}))
    if(!lines.length)then?.()
  }
  /** Run something when everything queued so far has been read. */
  after(fn:()=>void){
    if(!this.busy)fn()
    else this.queue.push({text:'',then:fn})
  }
  private pinned=false
  /** Hold the slate on its own, with no line under it. null lets it go. */
  pin(text:string|null){
    this.pinned=text!==null
    this.slate.classList.toggle('memory',this.pinned)
    this.setSlate(text??'')
  }
  private setSlate(text:string){
    if(this.slate.textContent!==text)this.slate.textContent=text
    this.slate.style.opacity=text?'1':'0'
  }
  hint(text:string){
    if(this.hintEl.textContent!==text&&text)this.hintEl.textContent=text
    this.hintEl.style.opacity=text?'1':'0'
  }
  clear(){
    this.queue.length=0;this.current=undefined
    this.line.style.opacity='0';this.setSlate('');this.hint('')
  }
  /** Drop what is queued but let pending consequences happen. */
  flush(){
    const pending=[this.current,...this.queue].filter(i=>i?.then) as Item[]
    this.clear()
    for(const i of pending)i.then!()
  }
  update(dt:number){
    if(!this.current){
      const next=this.queue.shift()
      if(!next){if(!this.pinned&&this.slate.textContent&&this.t>1.2)this.setSlate('');this.t+=dt;return}
      if(!next.text){next.then?.();return}
      this.current=next;this.t=0
      this.hold=1.5+next.text.split(/\s+/).length*.34
      this.line.textContent=next.text
      this.line.classList.toggle('memory',!!next.memory)
      this.slate.classList.toggle('memory',!!next.memory)
      if(next.slate!==undefined)this.setSlate(next.slate)
      this.line.style.transitionDuration=this.reduced.matches?'0s':'1s'
      this.line.style.opacity='1'
      return
    }
    this.t+=dt
    if(this.t>1+this.hold&&this.line.style.opacity==='1'){
      this.line.style.transitionDuration=this.reduced.matches?'0s':'.7s'
      this.line.style.opacity='0'
    }
    if(this.t>1+this.hold+.95){
      const done=this.current
      this.current=undefined;this.t=0
      done.then?.()
    }
  }
}
