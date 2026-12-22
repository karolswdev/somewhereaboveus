import './slate.css'
import {passage} from './script'

// Words on the picture. A tape counter in the corner that keeps the visitor's
// own clock, one lower-case line low down, a question that waits, one word
// typed, one control letter, and the last black. Nothing here is a panel or
// a button, and what is typed goes nowhere but back to whoever asked.
type Line={text:string,hold:number,dim:boolean,mute:boolean,done:()=>void}
const el=<K extends keyof HTMLElementTagNameMap>(to:HTMLElement,tag:K,cls='')=>{
  const node=document.createElement(tag)
  if(cls)node.className=cls
  to.append(node)
  return node
}
const two=(n:number)=>String(n).padStart(2,'0')
const coarse=matchMedia('(pointer: coarse)')
// Seconds. A line coming up and going down, and the breath between two lines.
const IN=1.4,OUT=1.1,GAP=.35
// The counter's stay, and how long standing still earns it again.
const STAY=6,STILL=20
// How long the word waits for a key, and how long a kept word lingers.
const WAIT=40,KEPT=1.5
// Into the last black: the time, the line, the word.
const WAKE=[3.2,8.4,14]
const watched=['keydown','keyup','pointerdown','pointerup','pointercancel','pointermove','wheel','blur']

export class Slate{
  private el:HTMLElement
  private counter:HTMLElement
  private clock:HTMLElement
  private place:HTMLElement
  private line:HTMLElement
  private question:HTMLElement
  private field:HTMLElement
  private input:HTMLInputElement
  private key:HTMLElement
  private black:HTMLElement
  private shade:HTMLElement
  private parts:HTMLElement[]
  private queue:Line[]=[]
  private now?:Line
  private t=0
  private gap=0
  private title=''
  private second=0
  private left=-9
  private still=0
  private moved=false
  private held=new Set<string>()
  /** Keys that were already down when the word opened: they were steps and pulses, and their repeats are not letters. */
  private carried=new Set<string>()
  private typed?:(word:string)=>void
  private kept?:string
  private idle=0
  private keyboard=0
  private woke=-1
  // The hour has stopped (`stop`), and the seconds the stopped hour is still shown when it comes back.
  private stopped=false;private resume=0;private fading=0
  constructor(private root:HTMLElement){
    // Made here and put in the page only for a night (mount): with Story Mode off the document holds none of it.
    const s=this.el=document.createElement('div')
    s.className='slate'
    this.counter=el(s,'div','counter')
    this.counter.setAttribute('aria-hidden','true')
    this.clock=el(this.counter,'time')
    this.place=el(this.counter,'span')
    const low=el(s,'div','low')
    this.line=el(low,'p','line')
    this.question=el(low,'p','ask')
    el(this.question,'span')
    for(const p of [this.line,this.question])p.setAttribute('role','status')
    this.field=el(low,'div','word')
    const i=this.input=el(this.field,'input')
    el(this.field,'i')
    this.key=el(s,'span','hint')
    this.shade=el(s,'div','dark')
    this.black=el(s,'div','wake')
    this.black.setAttribute('aria-live','polite')
    this.parts=[el(this.black,'time'),el(this.black,'p'),el(this.black,'p')]
    i.type='text';i.maxLength=24;i.disabled=true
    i.autocomplete='off';i.autocapitalize='none';i.spellcheck=false;i.enterKeyHint='done'
    // No corrections, and no password manager's badge in the picture.
    for(const [k,v] of Object.entries({autocorrect:'off','aria-label':'one word','data-1p-ignore':'','data-lpignore':'true','data-form-type':'other'}))
      i.setAttribute(k,v)
    // While the word is open the keys are the visitor's own. A release still
    // reaches the game, so a key held on the way in is let go.
    i.onkeydown=e=>{
      e.stopPropagation()
      this.idle=0
      if(e.repeat&&this.carried.has(e.code)){e.preventDefault();return}
      this.carried.delete(e.code)
      if(e.isComposing)return
      if(e.key==='Enter')this.keep(i.value)
      else if(e.key==='Escape')this.keep('')
      if([' ','Tab','Enter','Escape'].includes(e.key))e.preventDefault()
    }
    i.onkeypress=e=>e.stopPropagation()
    i.oninput=e=>{
      this.idle=0
      if(!(e as InputEvent).isComposing&&/\s/.test(i.value))i.value=i.value.replace(/\s+/g,'')
      this.field.classList.toggle('empty',!i.value)
    }
    // On glass the whole picture is the field (slate.css): a touch anywhere raises the keys.
    s.onmousedown=e=>{if(this.open&&e.target!==i)e.preventDefault()}
    s.onclick=()=>{
      if(!this.open)return
      // A field that already has the focus will not raise them a second time.
      if(document.activeElement===i&&!this.keyboard)i.blur()
      i.focus({preventScroll:true})
    }
  }
  get busy(){return !!this.now||this.queue.length>0||!!this.typed}
  /** Nothing is up or waiting, and the breath after the last of it is over: what is said now comes up now. Whoever must be
   * seen saying it asks this, so that where they stand is where they are when the words are read. */
  get ready(){return !this.busy&&this.gap<=0}
  private get open(){return !!this.typed&&this.kept===undefined}
  /** The counter has lost the hour and is blank: no time, and never a room's name. Set before `room`. */
  timeless=false
  /** The tape counter: real local time, running, and nothing else: no room is named on it. An empty title puts it
   * away for good. */
  room(title:string){
    const on=!!title,was=!!this.title
    this.title=title
    this.counter.classList.toggle('timeless',this.timeless)
    this.place.textContent=''
    if(on!==was)for(const name of watched)
      on?window.addEventListener(name,this,{capture:true,passive:true}):window.removeEventListener(name,this,{capture:true})
    this.still=0
    if(on)this.show()
    else{this.held.clear();this.left=Math.min(this.left,0);this.stopped=false;this.resume=0;this.counter.classList.remove('on','stopped')}
  }
  /** The visitor moved by some means the slate cannot see: a pad, a ride, the pull home. */
  stir(){this.still=0;this.moved=true}
  handleEvent(e:Event){
    if(e.type==='blur'){this.held.clear();return}
    // The system swallows the release of a key pressed under Command.
    const id=e instanceof KeyboardEvent?(e.metaKey?'':e.code):e instanceof PointerEvent&&e.pointerType!=='mouse'?'p'+e.pointerId:''
    if(e.type.endsWith('down')){if(id)this.held.add(id)}
    else if(e.type!=='pointermove'&&e.type!=='wheel')this.held.delete(id)
    this.stir()
  }
  private show(){
    this.moved=false
    this.left=STAY
    this.tick()
    this.counter.classList.add('on')
  }
  /** The place has offered what the waking world holds back: the hour stops where it is and fades. Let go, it comes
   * back as it was for a moment, then jumps on to the real time. */
  stop(on:boolean){
    if(on===this.stopped||!this.title)return
    // (What it says when it stops is the time it stopped at.)
    if(on){this.resume=0;this.tick();this.stopped=true;this.show();this.fading=1.8;return}
    this.stopped=false
    this.fading=0;this.counter.classList.remove('stopped');this.resume=.9;this.show()
  }
  private tick(){
    if(this.stopped||this.resume>0)return
    const s=Math.floor(Date.now()/1000)
    if(s===this.second)return
    this.second=s
    const d=new Date()
    this.clock.textContent=two(d.getHours())+':'+two(d.getMinutes())+':'+two(d.getSeconds())
  }
  /** Whoever says the words aloud (speech.ts): called as a line or a question comes up. `near` is false for the last
   * black, where nobody is standing. */
  voice?:(text:string,near:boolean)=>void
  /** `mute`: read and never heard (what the visitor typed). */
  say(text:string,options:{hold?:number,dim?:boolean,mute?:boolean}={}){
    return new Promise<void>(done=>{
      const words=text.trim().split(/\s+/)
      if(!words[0])return done()
      this.queue.push({text,hold:options.hold??2+words.length*.4,dim:!!options.dim,mute:!!options.mute,done})
    })
  }
  ask(text:string){
    const q=this.question
    q.classList.remove('on')
    if(!text)return
    q.firstElementChild!.textContent=text
    // Asked again, it comes up again.
    void q.offsetWidth
    q.classList.add('on')
    this.voice?.(text,true)
  }
  /** The one word. Resolves '' if the visitor leaves it. */
  word(){
    this.shut()
    const i=this.input,v=window.visualViewport
    i.value='';i.disabled=false
    this.idle=0
    this.carried=new Set(this.held)
    this.field.classList.add('on','empty')
    this.el.classList.add('typing')
    v?.addEventListener('resize',this.lift)
    v?.addEventListener('scroll',this.lift)
    document.addEventListener('pointerlockchange',this.unlocked)
    return new Promise<string>(done=>{
      this.typed=done
      i.focus({preventScroll:true})
    })
  }
  private keep(value:string){
    if(!this.open)return
    // Nothing a ticket would refuse: one control character kept here, and no save after it would ever be written.
    this.kept=[...value.replace(/[\s\u0000-\u001f\u007f]+/g,'')].slice(0,24).join('').toLocaleLowerCase()
    this.idle=0
    this.input.disabled=true
    this.field.classList.replace('on','kept')
    this.el.classList.remove('typing')
  }
  // Answer whoever asked: with what was kept, or with nothing.
  private shut(){
    const done=this.typed,word=this.kept??'',v=window.visualViewport
    if(!done)return
    this.typed=this.kept=undefined
    this.input.disabled=true
    this.field.classList.remove('on','kept')
    this.el.classList.remove('typing')
    v?.removeEventListener('resize',this.lift)
    v?.removeEventListener('scroll',this.lift)
    document.removeEventListener('pointerlockchange',this.unlocked)
    this.keyboard=0
    this.el.style.removeProperty('--keys')
    done(word)
  }
  // The keys cover the bottom of a phone. The question and the word stand on top of them.
  private lift=()=>{
    const v=window.visualViewport!
    this.keyboard=Math.abs(v.scale-1)<.01?Math.max(0,this.el.clientHeight-v.height-v.offsetTop):0
    this.el.style.setProperty('--keys',this.keyboard+'px')
  }
  // Under a locked cursor the browser keeps Escape for itself. Losing the lock
  // is how it reaches us. Losing the window as well is only someone looking
  // away, and a panel that took the cursor took the focus with it.
  private unlocked=()=>{
    if(document.pointerLockElement||this.idle<.3)return
    setTimeout(()=>{if(document.hasFocus()&&!document.pointerLockElement&&document.activeElement===this.input)this.keep('')},150)
  }
  /** In the page while a night is on, and out of it the rest of the time. */
  mount(on:boolean){
    if(on===this.el.isConnected)return
    if(on)this.root.append(this.el)
    else this.el.remove()
  }
  /** A control, and the one lower-case word for what it does (`word`, optional). A short key is drawn as a key cap.
   * `times`: how often it is pressed, one cap for each: an answer (scene.ts). */
  hint(key:string,word='',times=1){
    clearTimeout(this.off)
    if(key){
      const what=document.createElement('i'),caps=Array.from({length:times},()=>{const b=document.createElement('b');b.textContent=key;return b})
      what.textContent=word
      this.key.replaceChildren(...caps,...word?[what]:[])
      this.key.classList.toggle('cap',key.length<3)
      this.key.classList.toggle('answer',false)
    }
    this.key.classList.toggle('on',!!key)
  }
  private off=0
  /** The same letter as an answer: one cap is yes, two are no. Up at once, and each goes down in its turn, `after`
   * seconds from now and `apart` from the one before: with the small one's head. `stay`: seconds before it goes again
   * (0: it stays until `hint('')`). */
  answer(key:string,word:string,times:1|2,after:number,apart:number,stay=0){
    this.hint(key,word,times)
    this.key.classList.add('answer')
    this.caps.forEach((b,i)=>this.down(b,(after+apart*i)*1000))
    if(stay)this.off=window.setTimeout(()=>this.hint(''),stay*1000)
  }
  /** How many caps are up as an answer: 0, 1 or 2. */
  get answers(){return this.key.matches('.on.answer')?this.caps.length:0}
  /** The visitor's own pulse, the `n`th of an answer: that cap goes down under it, and stays lit. */
  pressed(n:number){const b=this.answers?this.caps[Math.min(n,this.answers)-1]:undefined;if(b){this.down(b,0);b.classList.add('given')}}
  /** Not that: the caps are as they were. */
  unpressed(){for(const b of this.caps)b.classList.remove('given')}
  private get caps(){return [...this.key.querySelectorAll('b')]}
  private down(b:HTMLElement,ms:number){
    b.animate([{translate:'0 0',scale:'1',background:'#0b071c38',borderColor:'#fff6e36b',color:'#fff8e9'},
      {translate:'0 3px',scale:'.94',background:'#fff3d6d9',borderColor:'#fff3d6',color:'#1a1230',textShadow:'none',offset:.22},
      {translate:'0 3px',scale:'.94',background:'#fff3d6d9',borderColor:'#fff3d6',color:'#1a1230',textShadow:'none',offset:.5},
      {translate:'0 0',scale:'1',background:'#0b071c38',borderColor:'#fff6e36b',color:'#fff8e9'}],{duration:430,delay:ms,easing:'ease-out'})
  }
  /** Black over the picture: at once when it comes, and lifting over `seconds` when it goes. Not undone by clear(). */
  dark(on:boolean,seconds=1.6){
    this.shade.style.transition=on?'none':`opacity ${seconds}s ease-out,visibility 0s ${seconds}s`
    this.shade.classList.toggle('on',on)
  }
  /** The last black: the time, then the two words, then theirs. It stays until clear(). */
  wake(time:string,word:string|null){
    this.clear()
    const [clock,line,theirs]=this.parts
    clock.textContent=time
    line.textContent=passage.wake
    theirs.textContent=word??''
    this.black.classList.add('on')
    this.woke=0
  }
  /** Everything but the counter goes. Whoever was waiting on a line or the word is answered. */
  clear(){
    const waiting=this.queue
    if(this.now)waiting.unshift(this.now)
    // Whatever is said next waits for what was standing here to go.
    this.gap=this.now||this.question.classList.contains('on')?OUT:0
    this.queue=[];this.now=undefined
    this.woke=-1
    this.el.classList.remove('saying')
    for(const node of [this.line,this.question,this.key,this.black,...this.parts])node.classList.remove('on')
    this.shut()
    for(const l of waiting)l.done()
  }
  /** dt is the frame's own seconds, not dream time: reading takes as long as it takes. */
  update(dt:number){
    const l=this.now
    if(l){
      this.t+=dt
      if(this.t>IN+l.hold)this.line.classList.remove('on')
      if(this.t>IN+l.hold+OUT){
        this.now=undefined;this.gap=GAP
        this.el.classList.remove('saying')
        l.done()
      }
    }else if((this.gap-=dt)<=0){
      const next=this.queue.shift()
      if(next){
        this.now=next;this.t=0
        this.line.textContent=next.text
        this.line.classList.toggle('dim',next.dim)
        this.line.classList.add('on')
        // A standing question steps back while something is said, and returns.
        this.el.classList.add('saying')
        if(!next.mute)this.voice?.(next.text,true)
      }
    }
    // The clock is the wall's. It runs for as long as it can be seen, and a little into the fade.
    if(this.resume>0&&(this.resume-=dt)<=0)this.tick()
    // Seen stopped a moment, then going.
    if(this.fading>0&&(this.fading-=dt)<=0&&this.stopped)this.counter.classList.add('stopped')
    if(this.left>-3){
      this.tick()
      if(!this.stopped&&(this.left-=dt)<=0)this.counter.classList.remove('on')
    }
    if(this.title){
      if(this.held.size)this.still=0
      else if((this.still+=dt)>STILL&&this.moved)this.show()
    }
    if(this.typed){
      this.idle+=dt
      if(this.kept!==undefined){if(this.idle>KEPT)this.shut()}
      else{
        // A click on the room, or a panel closing, leaves the keys with the game. With a mouse they come straight back.
        if(!coarse.matches&&document.activeElement!==this.input)this.input.focus({preventScroll:true})
        // A word typed and then left alone is still a word.
        if(this.idle>WAIT)this.keep(this.input.value)
      }
    }
    if(this.woke>=0&&this.woke<WAKE[2]+1){
      const was=this.woke
      this.woke+=dt
      this.parts.forEach((p,i)=>p.classList.toggle('on',this.woke>WAKE[i]))
      if(was<=WAKE[1]&&this.woke>WAKE[1])this.voice?.(passage.wake,false)
    }
  }
}
