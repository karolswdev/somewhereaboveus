import * as T from 'three'
import type {Engine} from '../engine'
import {zones,type World,type Gate} from '../world'
import type {Soundtrack,SoundKind} from '../audio'
import {Progress} from './state'
import {Strip} from './strip'
import {Thread,burden} from './thread'
import {Listeners,type Crossing} from './listeners'
import {Footing} from './footing'
import {Below} from './below'
import {Slate} from './slate'
import {Stops} from './stops'
import {Album} from './recall'
import {Ways,archTo,archFrom,eyeFor} from './ways'
import {Ground} from './trail'
import {Plan} from './plan'
import {Passage,span} from './passage'
import {Scene,patience,type Device} from './scene'
import {Hold} from './hold'
import {leakObject,ahead} from './leaks'
import {release} from './real'
import {roomBelow,said,vantage} from './disc'
import {passer,spiral} from './rounds'
import {rail} from './rail'
import {Pull} from './pull'
import {Wonder} from './wonder'
import {Speech,heard} from './speech'
import {Overlook} from './overlook'
import {Elder} from './lamp'
import {Welcome} from './welcome'
import {shed,stub} from './shed'
import {route,beats,beatOf,titles,mode,passage as lines,type Beat,type RoomId} from './script'

// SILVER CORD, the story. This is the only module that knows about the
// others. It dresses each room as it is built (the cord at the arch, who
// listens, what is under the picture), and gives the pulse its meaning. What
// the small one says and asks in the room the night has reached is scene.ts;
// the last room is passage.ts. Nothing here gates a door but one thing (hold.ts):
// a question the visitor has not answered. Every other word may be walked past.
const {clamp,smoothstep}=T.MathUtils
const title=(id:string)=>zones.find(z=>z.id===id)!.title.split(' & ')[0]
/** Where the tall one has just been, and how near it lets anyone come. In the observatory it stays. */
const tall:Record<string,number>={valley:7,gorge:7,forest:3.2,canal:7,apex:0}
/** Metres per second the cord draws a walker back by, for the act the night has reached. */
const draw=[0,0,.1,.17,.25,.32]
/** Rooms that come back later as a second exposure. */
const remembered=new Set(beats.flatMap(b=>b.recall?[b.recall.room]:[]))
/** Somebody stayed, on a ticket since erased. It is all that is kept of them. */
const stayed='skymall.silverCord.stayed'
/** Where the tall one stands when it is not at an arch, the way it faces and how far its head is back. In the
 * observatory: at the mouth of the gap in the glass, its back to the room, where it is seen from the door against
 * the mist and passed on the way to the next arch. */
type Stand=[x:number,z:number,yaw:number,up:number]
const observatory:Stand=[-3.2,-5.2,Math.PI,.55]
/** Metres short of the far arch of the Spectrum Arcade that it stands while the night is young. */
const glimpsed=4.8
/** Milliseconds: the least between two pulses that are both heard while a question stands, 80 (a quick double-tap is
 * 100 to 250 ms). Otherwise 300, so that one press is never taken for two. */
const pair=79.5
/** The World Disc. Metres from the last of the gold within which whoever stands and looks for the room below is taken
 * to be at the edge, and how much higher their eye is taken to be: a step short, the turf still hides the near side of
 * the floor down there, and once they have been borne up it does not. */
const brink=1.02,tiptoe=.25

/** One more hood in the Skymall, on a night begun after somebody stayed: a few steps in, beside the first of the gold
 * that leads to `to`, facing the way the gold goes. Whoever comes in sees its back. */
function stayer(w:World,to?:Gate){
  const [sx,,sz]=w.start,foot=new Footing(w)
  const line=to&&new Ground(w).path(sx,sz,to.x+Math.sin(to.yaw)*1.3,to.z+Math.cos(to.yaw)*1.3)
  let spot:[x:number,z:number,yaw:number]|undefined
  for(let i=1,walked=0;line&&!spot&&i<line.length-1;i++){
    const a=line[i-1],b=line[i],c=line[i+1],n=Math.hypot(c.x-a.x,c.z-a.z)||1,ux=(c.x-a.x)/n,uz=(c.z-a.z)/n
    if((walked+=Math.hypot(b.x-a.x,b.z-a.z))<6.5)continue
    for(const side of [1.25,-1.25,1.6,-1.6]){
      const x=b.x+uz*side,z=b.z-ux*side
      if(!spot&&foot.clear(x,z,.6)&&foot.bare(x,z)&&!foot.doorway(x,z))spot=[x,z,Math.atan2(ux,uz)]
    }
    if(walked>16)break
  }
  spot??=foot.stations(1)[0]
  if(!spot)return
  // A little taller than whoever comes in, and holding its head as the tall one does: up, the way the gold goes.
  const actor=w.figure(spot[0],w.floor(spot[0],spot[1]),spot[1],'#d9cdbd',spot[2],undefined,1.16)
  actor.userData.deaf=true;actor.userData.up=.2
  return actor
}

/** After staying, the arch from the maze is a wall: its surround still stands and the opening is filled with the
 * hall's own wall. Nothing can be walked into, nothing calls. `landing`: the visitor has this moment come through it,
 * and stands a few steps inside looking back at it (welcome.ts fills it with light, and turns them to the hall).
 * Returns where the tall one stands, a little way in, the arch, and where the hall is looked down. */
function shut(w:World,e:Engine,landing:boolean):{stand:Stand,arch:Gate,hall:T.Vector3}|undefined{
  const g=archTo(w,w.prev)
  if(!g)return
  const sin=Math.sin(g.yaw),cos=Math.cos(g.yaw),r=g.width/2
  // A place by the arch: so far into the room, so far to the side the room's middle is on.
  const side=Math.sign(g.z*sin-g.x*cos)||1,at=(into:number,aside:number)=>[g.x+sin*into+cos*aside*side,g.z+cos*into-sin*aside*side] as const
  for(const o of w.scene.children){
    if(!(o instanceof T.Mesh||o instanceof T.Points)||Math.abs(o.position.y-g.y)>.3)continue
    const dx=o.position.x-g.x,dz=o.position.z-g.z,into=dx*sin+dz*cos
    if(Math.abs(dx*cos-dz*sin)>.02||into<-2.6||into>.3)continue
    // What it is built of is kept: the surround, and the body of the passage behind.
    if(o instanceof T.Mesh&&o.geometry instanceof T.ExtrudeGeometry)continue
    // The picture at its end, its sill, its own glow and the air it draws are not.
    if(o instanceof T.Points)(o.material as T.Material).visible=false
    else o.visible=false
  }
  // What the hall's wall is made of, where it runs on behind the arch: the opening is filled with that, and nothing
  // else. (Failing that, the hall's own plaster.)
  let wall:T.Material|undefined
  const ray=new T.Raycaster(new T.Vector3(g.x+sin*.6,g.y+1.5,g.z+cos*.6),new T.Vector3(-sin,0,-cos),0,4)
  for(const hit of ray.intersectObjects(w.scene.children,false)){
    const o=hit.object,m=(o as T.Mesh).material
    if(!wall&&o.visible&&o instanceof T.Mesh&&!(o.geometry instanceof T.ExtrudeGeometry)&&m instanceof T.MeshStandardMaterial&&!m.transparent)wall=m
  }
  // Filled a hand's depth back from the face of the surround. Nothing is cut out of the room here any more.
  const fill=new T.Shape()
  fill.moveTo(-r,0);fill.lineTo(-r,g.height-r);fill.absarc(0,g.height-r,r,Math.PI,0,true);fill.lineTo(r,0);fill.closePath()
  w.openings.value[w.gates.indexOf(g)].w=1e-4
  const blind=w.mesh(new T.ExtrudeGeometry(fill,{depth:.4,bevelEnabled:false}),wall??w.mat('#573836'),g.x+sin*.12,g.y,g.z+cos*.12)
  blind.rotation.y=g.yaw+Math.PI
  // The whole of it is solid, from its face to the wall behind.
  w.solid(g.x-sin*1.05,g.z-cos*1.05,Math.abs(cos)*g.width*1.3+Math.abs(sin)*3.1,Math.abs(sin)*g.width*1.3+Math.abs(cos)*3.1)
  w.gates.splice(w.gates.indexOf(g),1)
  const play=w.play
  w.play=(kind,p,value)=>{if(kind!=='threshold'||Math.hypot(p.x-g.x,p.z-g.z)>1)play(kind,p,value)}
  const [lx,lz]=at(12,1.5),hall=new T.Vector3(lx,g.y+2.75,lz)
  if(landing){
    // A few steps inside it, looking back at it.
    const [x,z]=at(3.6,0)
    w.start=[x,g.y+1.67,z];w.look=[g.x,g.y+1.9,g.z]
    e.camera.position.set(...w.start);e.camera.lookAt(...w.look)
    e.align()
  }
  return {stand:[...at(9.4,2.8),g.yaw,.5],arch:g,hall}
}

export class Story extends Progress{
  active=false
  /** A second exposure stands, and the hour slows under it. */
  slow=false
  /** Something is being said or asked: the instruments step back. */
  listening=false
  /** The touch control this room would like to offer. */
  tool:''|'Levitate'|'Dream Time'=''
  wantsNotes=false
  readonly slate:Slate
  readonly strip:Strip
  readonly thread:Thread
  readonly listeners:Listeners
  readonly below:Below
  readonly stops:Stops
  readonly album:Album
  readonly passage:Passage
  /** The place offers what the waking world holds back (a sky to look up at, a table to sit at). */
  readonly pull:Pull
  readonly wonder:Wonder
  /** Staying: the arch behind them full of light, becoming the hall's wall. */
  readonly welcome:Welcome
  /** The small one's voice: every line it says is heard as well, where there is a take of it. */
  readonly speech:Speech
  ways?:Ways
  private lay?:()=>Ways
  w?:World
  beat?:Beat
  /** This room is where the night has got to. */
  here=false
  clock=0;age=0;still=0
  /** Pulses given in this room, and whether one of them turned a hood; and when something first came through (-9: nothing has).
   * At Vesper Falls, when the bell was first heard, or failing that when it was first known that it would not be (`unheard`). */
  pulses=0;turned=false;leaked=-9;private rang=false;private unheard=-9
  /** At the World Disc: seconds the room below has been looked at since it came near enough to be made out, and when a
   * pulse was last given down to it (-9: none). scene.ts asks only once it has been looked at, and has answered. */
  watched=0;sent=-9
  /** The picture is being held off: beside the one who turns, by a slowed hour, behind the water, over the edge. */
  holding=false;lasting=false;veiled=false;down=-1
  /** The arch, while the room still wants an answer. */
  readonly hold:Hold
  private scene:Scene
  /** The arch just gone through and how the small one was going through it with the visitor: kept from `crossed`
   * until the next room is dressed (`loaded`), then let go. Nothing else knows where a room was come in from. */
  private crossing?:Crossing
  /** The first night's picture has opened, and the arrival breath waits for the small one to be in the room. */
  private uncover=false
  /** (`pressed`: when the last pulse was heard, in real milliseconds, not the frame clock: a quick pair can fall
   * within one long frame.) */
  private frames=0;private pressed=-Infinity
  /** The room's floor has been read; and how much of the gold is down (1 the way on, 2 the trail to somebody's feet). */
  private read=true;private laid=0
  /** Puts the rail of the Vestments back as the room hung it. */
  private hung?:()=>void
  private opening=-1;private toned=-1;private clunked=false
  /** Seconds until the instruments are let back onto a first night's picture. */
  private bare=0
  private object?:{group:T.Group,at:T.Vector3,pivot:T.Vector3,span:T.Box3,grow:number,grown:boolean,seen?:boolean}
  private under?:ReturnType<typeof roomBelow>
  /** Where the gold that leads to the edge of the World Disc ends. */
  private lip?:T.Vector3
  /** A high place off the gold that looks down on the room below; the tall one's lamp; a cord that was let go. */
  private over?:Overlook;private elder?:Elder;private shed?:()=>void
  /** The long open rooms of the country each do one thing as the visitor comes in, unasked (`arrive`); and until when
   * the hour hangs by itself in Cascade Gardens. */
  private arrived=false;private hangs=0
  private swell=0;private swelled=false;private waved=-9;private was=NaN;private wasAt=0;private found=0;private gaze=0;private retone=0;private away=0
  private look=new T.Vector3();private aim=new T.Vector3()
  constructor(readonly e:Engine,readonly audio:Soundtrack,root:HTMLElement,readonly device:()=>Device,picture:HTMLElement,snap:()=>string,go:(room:string)=>void){
    super()
    this.slate=new Slate(root)
    this.strip=new Strip(e);this.thread=new Thread(e);this.thread.tape=()=>audio.tape();this.listeners=new Listeners(e)
    this.below=new Below(audio);this.stops=new Stops(audio)
    this.album=new Album(picture,snap)
    this.passage=new Passage(e,this,this.strip,this.thread,this.below,this.slate,this.listeners,this.album)
    this.hold=new Hold(e,(level,seconds)=>this.below.quiet(level,seconds),()=>this.scene.holds&&!this.passage.carries)
    this.scene=new Scene(this)
    this.pull=new Pull(e,this.slate,this.below,this.listeners,this.strip,()=>this.relay(),
      ()=>!this.scene.asking&&!this.scene.calling&&!this.scene.due&&!this.slate.busy&&!this.album.showing)
    this.wonder=new Wonder(this.strip,this.below)
    this.welcome=new Welcome(e,this.strip)
    // Let go, and shown it: then on through the arch, as a step through it would have taken them.
    this.passage.onward=to=>{this.crossed('maze',to);go(to)}
    this.speech=new Speech(audio,this.below)
    this.slate.voice=(text,near)=>{
      this.speech.say(text,near?this.listeners.small:undefined)
      // What was in the picture as they were asked is what comes back with the answer, on the way home (passage.ts).
      const q=this.scene.beat?.ask
      if(q&&(this.here||this.scene.away)&&text===q.q)this.album.mark(q.id,e.renderer.domElement)
    }
  }
  get label(){return this.started?mode.again:mode.label}
  get destination():string{return this.ended?'mall':route[Math.min(this.data.at,route.length-1)]}
  /** Under the button. After an ending it is the name alone: what the night came to is said once, under the title (line). */
  get summary(){const d=this.data;return d.ending?mode.name:this.started?mode.name+' · '+title(this.destination):mode.fresh}
  /** The line under the name on the title. */
  get line(){return titles[this.data.ending??'fresh']}
  /** After staying, the floor no longer hears the visitor. */
  get silent(){return this.active&&this.data.ending==='stayed'}
  /** Drawn home, or in the last black: the visitor's own steps count for nothing. */
  get carried(){return this.active&&(this.passage.carries||this.passage.guides||this.welcome.guiding)}
  /** How heavy the cord is tonight. It holds, lightly, for anyone who went back; whoever stayed has none. */
  get heft(){const d=this.data;return d.ending==='stayed'?0:d.ending?.2:this.weight}
  /** A ride or an instrument names its control only to someone who has never used one, and only once they have
   * waited: a long while in the room, or a moment standing at the thing itself. */
  offers(what:'ride'|'notes'){return !this.data.known.includes(what)&&(this.age>patience||this.still>2.2)}
  /** The first night's picture has opened, and the instruments are back on it. */
  get bloomed(){return this.opening<0&&this.bare<=0}
  private get act(){return this.ended?1:beatOf[route[Math.min(this.data.at,route.length-1)]].act}

  begin(){
    // A first night opens on black.
    if(!this.started)this.opening=0
    this.active=true
    this.slate.mount(true)
    this.save()
  }
  leave(){
    this.forget()
    if(!this.active)return
    this.unloaded()
    this.active=false
    this.passage.phase='';this.passage.cancel()
    this.opening=-1
    this.bare=0;this.instruments(true)
    this.strip.clear();this.below.silence()
    this.slate.clear();this.slate.room('');this.slate.dark(false,0);this.slate.mount(false);this.speech.silence()
    this.e.flight.sink=this.e.flight.low=0
    this.save()
  }
  /** Start over. A night that ended in staying leaves somebody behind in the Skymall. */
  restart(){
    const on=this.active,left=this.data.ending==='stayed'
    this.leave()
    try{if(left)localStorage.setItem(stayed,'1')}catch{}
    this.erase();this.album.erase()
    this.active=on
    this.slate.mount(on)
  }
  /** A ticket from a file takes this one's place. Whatever tonight had standing (a question, the way home, the last
   * black) was the old ticket's, and is let go before the new one is played. */
  override restore(text:string){
    if(!super.restore(text))return false
    this.forget();this.album.forget();this.thread.forgive()
    const on=this.active
    this.leave()
    this.active=on
    this.slate.mount(on)
    return true
  }
  /** The ticket is erased: no crossing is carried over into whatever room comes next. */
  override erase(){
    super.erase()
    this.forget();this.thread.forgive()
  }
  /** The visitor is going through an arch: `gate`, in the room they are leaving (found by `to` if not given). */
  crossed(from:string,to:string,gate?:Gate){
    const g=gate??(this.w&&archTo(this.w,to))
    this.crossing=g?{from,gate:{x:g.x,y:g.y,z:g.z,yaw:g.yaw,width:g.width},...this.listeners.carry()}:undefined
    // (Only with nothing here left to answer, or back the way they came: a question still standing stays open.)
    this.scene.walked()
    if(this.w&&from==='maze'&&to===this.w.next&&this.passage.phase==='open')this.passage.stay()
  }
  /** The arch to `to` does not take them: the room the night has reached still wants an answer (main.ts asks, of a step
   * into an arch and of the key that goes on by itself). */
  refuses(to:string){return this.active&&!!this.w&&this.hold.bars(to,this.scene.holds)}
  /** Whatever crossing was being carried is let go: the next room is reached some other way (a checkpoint, the
   * atlas, a restart, a ticket restored or erased, leaving the mode). */
  forget(){this.crossing=undefined}
  /** Every frame of the second half of a crossing, once the next room is up: the only story work while it dissolves in. */
  between(dt:number){
    if(!this.active||!this.w||this.w!==this.e.world)return
    this.thread.update(dt,this.heft)
    this.listeners.entering(dt)
  }
  unloaded(){
    const w=this.w
    if(!w)return
    this.listeners.detach();this.thread.detach();this.stops.detach();this.passage.detach();this.pull.detach();this.hold.detach()
    this.below.unring()
    this.album.clear();this.slate.clear();this.slate.hint('');this.speech.hush()
    if(this.holding||this.lasting||this.veiled||this.down>=0)this.below.hush()
    // What was through this room's picture goes with the room: the next one's is not shown until it is asked for.
    this.strip.drop()
    this.strip.keep=0
    // Whatever the edge put out is lit again: Story Mode may be left with the room still standing.
    this.under?.dispose()
    this.over?.dispose();this.elder?.dispose();this.shed?.()
    this.over=this.elder=this.shed=undefined
    this.hung?.();this.hung=undefined
    this.wonder.detach();this.welcome.dispose(true)
    this.w=this.ways=this.lay=this.object=this.under=this.lip=undefined
    this.uncover=false
    this.slow=this.listening=this.holding=this.lasting=this.veiled=this.turned=false
    this.tool=''
    w.recall=0
  }
  /** A room has been built. Everything the story stands in it is stood now, before its first frame. */
  loaded(){
    if(!this.active)return
    const w=this.w=this.e.world,d=this.data,id=w.id as RoomId,i=route.indexOf(id)
    // (Sent past an arch that was held for a question, the night does not go on with them. The question does: Scene.away.)
    if(!d.ending&&i===d.at+1&&!this.scene.open){d.at=i;d.stage=0;this.save()}
    const beat=this.beat=beatOf[id]
    this.here=!d.ending&&i===d.at
    this.clock=this.age=this.frames=this.still=this.pulses=this.gaze=this.retone=this.found=this.hangs=0;this.arrived=false
    this.down=-1;this.pressed=-Infinity;this.laid=0;this.leaked=this.sent=-9;this.watched=0;this.rang=false;this.unheard=-9
    this.scene.enter()
    this.strip.keep=id==='park'?1:0
    this.strip.gild(d.ending==='stayed'?.35*(1-this.fade):0)
    this.wantsNotes=beat.verb==='notes'
    // After staying, on the day nothing answers any more, the counter has lost the hour and is blank.
    this.slate.timeless=d.ending==='stayed'&&this.fade>=1
    if(this.passage.carries){
      // Drawn home, the picture is no one room's: nothing names it.
      this.strip.attach(w);this.thread.attach(w,archFrom(w,''));this.slate.room('')
      this.forget()
      return
    }
    // Whoever stayed came out of the arch from the maze, and it is a wall behind them.
    const sealed=id==='mall'&&d.ending==='stayed'?shut(w,this.e,this.passage.landing):undefined,inside=sealed?.stand,gone=!!inside
    // Just come through it: it is full of light, and the light becomes the wall.
    if(sealed&&this.passage.landing)this.welcome.begin(w,sealed.arch,sealed.hall,.35*(1-this.fade))
    this.passage.landing=false
    // The bell of Vesper Falls is spoken of: it is fetched before anything else is, in case this is where the page was opened.
    if(id==='citadel')this.below.preload('bell')
    if(beat.stops)this.stops.attach(w,d.at>i||this.here&&d.stage>0)
    // What is under the picture here is not the dream's to dim: marked before the strip reads the room.
    const group=d.at>=7&&this.fade<.6&&beat.leak?.object?leakObject(id,w):undefined
    if(group){
      const box=new T.Box3().setFromObject(group),size=box.getSize(new T.Vector3()),[l,r,b,f]=w.bounds
      group.userData.plain=true
      // Unseen until it is itself: never its primitives in place of the real thing, unless the real thing cannot be had.
      group.visible=false
      w.scene.add(group)
      this.object={group,at:group.position.clone(),pivot:new T.Vector3((box.min.x+box.max.x)/2,box.min.y,(box.min.z+box.max.z)/2),span:box,
        grow:clamp(.3*Math.min(r-l,f-b)/Math.max(size.x,size.y,size.z,.1),2,12),grown:false}
      // Its photograph comes after it (leaks/real.ts), into the same group and box: the strip is told again.
      // Come after its room has gone, it is let go at once.
      ;(group.userData.ready as Promise<boolean>|undefined)?.then(real=>{
        group.userData.settled=true
        if(this.object?.group===group&&this.w===w)this.dress(w)
        else if(real&&this.e.world!==w)release(group)
        // The next room's is fetched now, quietly, so that it is here before its pulse is.
        if(real)ahead(route[i+1])
      })
    }
    // On the screen down there: the Skymall as this visitor first saw it.
    if(id==='disc'&&d.at>=7)this.under=roomBelow(w,this.album.still('mall'),this.device()==='keys',said(d.answers))
    let left=false
    try{left=id==='mall'&&!d.ending&&!!localStorage.getItem(stayed)}catch{}
    // One more hood, on a night begun after somebody stayed. It answers nothing.
    const pale=left?stayer(w,archTo(w,route[i+1]??w.next)):undefined
    // Two who keep a line of their own: one in the glass of the Skymall while the night is young, one in the Ochre Basin.
    if(id==='mall'&&!d.ending&&d.at<7)passer(w,this.e,this.thread)
    if(id==='desert')spiral(w)
    if(id==='wardrobe')this.hung=rail(w)
    // Where nobody grieves, the dream itself is what answers.
    // The Spore Metropolis is lit mostly by its own colours, not its lamps: its bend is given more, to bloom as the causeway's does.
    if(beat.wonder)this.wonder.attach(w,d.ending==='stayed'?.35*(1-this.fade):0,id==='spores'?1:0)
    this.swelled=false
    // While the night is young it is seen once, a long way off, against the far arch of the Spectrum Arcade: gone
    // through it before anyone is half way there.
    const glimpse=id==='arcade'&&!d.ending&&d.at<7
    this.listeners.shy=gone?0:glimpse?25:tall[id]??7
    this.listeners.by=this.object?.pivot;this.listeners.span=this.object?.span
    // Serene while the night is young, longing later; and the cord with them.
    this.listeners.act=this.thread.act=d.ending?0:beat.act
    // Where the small one keeps that it has met the visitor ('met'), with the rest of what the ticket knows.
    this.listeners.known=d.known
    this.listeners.attach(w,{turns:beat.turns&&d.at>=7&&d.ending!=='stayed',small:d.at>=7&&d.ending!=='stayed',tall:gone||glimpse||id in tall&&d.at>=14,fade:this.fade})
    // The tall one, where it is not at an arch: just inside the wall that was one, where the hall opens over it; and in
    // the observatory under the open roof, where it is come right up to and does not know.
    if(inside)this.listeners.stand(...inside)
    else if(id==='apex')this.listeners.stand(...observatory)
    else if(glimpse){
      // At the head of the stair, small against the light of the arch behind it, its back to the room.
      const g=archTo(w,route[i+1]??w.next)
      if(g)this.listeners.stand(g.x+Math.sin(g.yaw)*glimpsed,g.z+Math.cos(g.yaw)*glimpsed,g.yaw+Math.PI)
    }
    // The room below, from a high place off the gold; the one ghost the tall one answers to; a cord let go, and the
    // small one's own, dead where the visitor's glows.
    if(beat.overlook&&Overlook.at(id)&&d.ending!=='stayed')this.over=new Overlook(this,w,beat.overlook.stage,beat.overlook.line,this.audio)
    if(beat.tall&&id==='apex'&&this.listeners.tall&&d.ending!=='stayed')this.elder=new Elder(this,beat.tall,observatory)
    if(id==='forest')this.shed=shed(w)
    if(this.listeners.small)stub(this.listeners.small)
    // The prints are laid once the residents are standing, so that no trail runs through anybody.
    // At the World Disc the gold leads to the edge until the edge has been looked over.
    // Under the open sky of the city it ends in the middle of the avenue, until the sky has been looked at.
    if(d.ending!=='stayed')this.pull.attach(w,beat,this.object?.group,!!d.ending)
    const to=()=>id==='disc'&&this.here&&d.stage<4?new T.Vector3(vantage[0],0,vantage[2]):this.pull.end?.clone()??archTo(w,route[i+1]??w.next)
    this.lay=()=>new Ways(w,to(),d.ending==='returned')
    // The floor is read once for everyone who is stood on it and everything laid across it, a little each frame
    // from here on (always): as the visitor finds it, and as it is from a landing the gold has to climb to.
    Plan.of(w,eyeFor(w,to()));this.read=false
    this.thread.route=(ax,az,bx,bz)=>this.ways?.ground.path(ax,az,bx,bz)
    this.listeners.route=()=>this.ways?.line
    this.dress(w)
    // The cord and the small one take the same arch; the crossing that led here is spent on them.
    const crossing=this.crossing,arch=archFrom(w,crossing?.from??'')
    if(d.ending!=='stayed')this.thread.attach(w,arch)
    this.listeners.arrive(crossing,arch)
    this.forget()
    this.hold.attach(w,archTo(w,route[i+1]??w.next))
    if(id==='maze'&&d.at>=route.length-1&&d.ending!=='stayed')this.passage.attach(w)
    // What the small one may say here is fetched a moment after the room is up. The time away is said to the minute.
    const last=id==='maze'&&d.at>=route.length-1
    if(d.at>=7&&d.ending!=='stayed'&&(this.here||last||this.scene.away))
      this.speech.learn(heard(this.scene.beat??beat,d.answers,last?[0,1,2,3,4].map(k=>lines.gone.replace('{span}',span(d.awayMs+k*6e4))):[]))
    if(this.opening>=0)w.arrival?.hold()
    else this.slate.room(title(id))
  }
  /** The gold is worn again, to wherever it leads now: on the World Disc, from the edge on to the arch once the word has been given. */
  relay(){
    if(!this.ways||!this.lay)return
    this.ways.dispose()
    this.ways=this.lay()
  }
  private learn(control:string){
    const k=this.data.known
    if(!k.includes(control))k.push(control)
  }
  /** The strip reads the room as it now stands, and is told what belongs to below. */
  private dress(w:World){
    this.strip.attach(w)
    if(this.object?.group.userData.settled)this.strip.reveal(this.object.group)
    if(this.elder)this.strip.reveal(this.elder.group)
  }
  /** The room's own sounds, as main hears them played. */
  heard(kind:SoundKind,_value:number){
    if(!this.active||!this.w||this.passage.carries)return
    if(kind==='organ'){
      this.scene.notes++
      this.learn('notes')
      if(this.listeners.pulse(this.e.camera.position))this.turned=true
    }else if(kind==='bubble'){
      // Each one that bursts lets a little through.
      this.scene.popped++
      this.leak(.45,.6)
    }
  }
  /** The pulse. False lets the room's own resonance go out as it always has. */
  press(){
    const w=this.w
    if(!this.active||!w)return false
    // In the last black a pad has no key to press: its pulse is the one thing that can end it.
    if(this.passage.phase==='woke')this.passage.rouse()
    if(this.opening>=0||this.passage.carries||this.passage.guides||this.welcome.guiding)return true
    const r=w.rides,chute=r.chute,d=this.data
    // The same control boards a ride. That is not a pulse. But a question is answered wherever it is asked:
    // on a platform the pulse is kept from the ride, and the room's own ring is sent from here.
    const boards=r.onCoaster||r.canBoard()||!!chute&&(chute.crest||chute.padDistance<4.8),kept=boards&&!r.onCoaster&&this.scene.asking
    if(boards&&!kept)return false
    // Two pulses close together are one, except while a question stands: then the second of a quick pair is the no.
    const now=performance.now()
    if(now-this.pressed<(this.scene.asking?pair:300))return true
    this.pressed=now;this.pulses++
    // The first pulse of the night: one bead runs down the cord to the arch.
    if(!d.known.includes('pulse'))this.thread.kick()
    this.learn('pulse')
    // (While a question stands the letters are its own, and go down under the visitor's hand: scene.ts.)
    if(!this.scene.asking)this.slate.hint('')
    // The heart is what the pulse is made of.
    this.swell=Math.max(this.swell,.7)
    // Nothing in the Ochre Basin answers at all.
    // Where nobody grieves nobody turns, and nothing comes through: the dream bends to the visitor and holds its breath.
    if(this.beat?.wonder&&!this.scene.asking){this.wonder.bend(w,this.e.camera.position);return true}
    // Nothing in the Ochre Basin answers but the sea it was: one slow wave, and it does not keep anyone.
    if(w.id==='desert'&&!this.scene.asking){if(this.clock-this.waved>9){this.waved=this.clock;this.below.swell()}return false}
    // (An answer to what another room asked turns a hood, and asks nothing of whoever stands here.)
    if(w.id!=='desert'&&this.listeners.pulse(this.e.camera.position)&&!(this.scene.away&&(this.scene.asking||this.hold.taut)))this.turned=true
    // Given at the edge, it goes all the way down.
    if(this.down>=0){this.under?.pulse();this.sent=this.clock}
    if(this.scene.knock()||this.passage.phase==='open'||this.holding||this.veiled||this.down>=0||this.lasting){
      if(kept)w.resonance.send()
      return kept
    }
    // Beside the tall one, in the observatory only: the one ghost it answers to.
    if(this.elder?.pulse())return false
    // The first pulse that could let the older recording through only turns a hood. It is the second that does.
    // Except at Vesper Falls: its first pulse always brings the bicycle and its bell, whatever was learnt before it.
    const falls=w.id==='citadel'&&this.leaked<0
    if(!falls&&d.at>=7&&!d.known.includes('strip')&&!d.known.includes('turn')){this.learn('turn');return false}
    // A leak pulsed while the hour is slow lasts for as long as the hour stays slow.
    if(w.timeScale<.6&&!this.slow)this.lasting=this.leak(40,1,true)
    else this.leak(1.9)
    return false
  }
  /** The room gives back what it lost: for a moment, or `held` until it is let go. False where nothing answers. */
  leak(seconds:number,depth=1,held=false){
    const w=this.w!,d=this.data,l=this.beat!.leak,fade=this.fade
    // In Act I the cord is too light to be felt. After staying, one thing less comes back on each later day:
    // first the sound of it is gone (gain), then whatever came through and only the tear is left, then nothing.
    if(d.at<7||!l||fade>=1)return false
    if(fade>.6){this.strip.rip();return true}
    const first=!d.known.includes('strip'),gain=1-smoothstep(fade,0,.3),light=depth
    if(first)d.known.push('strip')
    if(!d.leaks.includes(w.id)){d.leaks.push(w.id);this.save()}
    if(w.id==='apex'){
      // Built by the one who remembers nothing: there is no picture under this one.
      this.strip.dead(seconds);this.below.through(l.sound,seconds+.5,gain)
      return true
    }
    // The first time, it is the hum of the room the night began in. (Not at Vesper Falls: there it is the bell.)
    const span=held?45:seconds+.7
    // At Vesper Falls what is said next is about the bell: it is counted from when the bell is really heard, and only
    // where it cannot be heard, from when that was first known (asked for again and not heard again, it is no later; a
    // bell heard after that is counted from again).
    if(w.id==='citadel'){
      if(!this.rang)this.leaked=-9
      this.below.ring(l.sound,span,gain,.32,heard=>{
        if(this.w!==w||this.rang)return
        if(heard)this.leaked=this.clock
        else{if(this.unheard<0)this.unheard=this.clock;this.leaked=this.unheard}
        this.rang=heard
      })
    }
    else{
      if(this.leaked<0)this.leaked=this.clock
      this.below.through(first?'room':l.sound,span,gain,w.id==='park'?.8:.32)
    }
    if(held)this.strip.hold(light)
    else this.strip.pulse(seconds,light)
    const o=this.object
    if(o&&w.altitude>1.4&&!o.grown&&this.strip.level<.02){
      // From the air it is the size of the room. (Already there to be seen, it stays the size it is.)
      o.grown=true
      o.group.scale.setScalar(o.grow)
      o.group.position.copy(o.at).sub(o.pivot).multiplyScalar(o.grow).add(o.pivot)
    }
    return true
  }
  /** What was being held off comes back, unless something else is still holding it. */
  release(){
    if(this.holding||this.lasting||this.veiled||this.down>=0)return
    this.strip.hold(0);this.below.hush()
  }

  /** Every frame Story Mode is on, crossings and panels included. `ms` is the frame's real length. */
  always(dt:number,ms:number){
    this.tick(ms)
    if(this.opening>=0)this.first(dt)
    else if(this.bare>0&&(this.bare-=dt)<=0)this.instruments(true)
    this.passage.always(dt)
    // The arrival breath lifts only once the small one is in the room (or there is no room dressed to wait on).
    if(this.uncover&&(this.listeners.shown||!this.w)){
      this.uncover=false
      const w=this.e.world
      w.arrival?.begin()
      if(w.arrival)w.play('arrival',{x:0,y:6,z:-6},1)
    }
    // A room that has just been built is still being read: a few milliseconds of it a frame, while it dissolves in.
    if(!this.read&&this.w)this.read=Plan.warm(this.w,14)
    this.welcome.update(dt)
    this.strip.update(dt);this.slate.update(dt);this.below.update(dt);this.speech.update()
  }
  // The first thirty seconds: black, the room the visitor is really sitting in, a deck taking the tape, the gold.
  private first(dt:number){
    const w=this.e.world,slate=this.slate
    if(!this.opening){slate.dark(true);slate.room('');w.arrival?.hold();this.toned=-1;this.clunked=false;this.instruments(false)}
    this.opening+=dt
    // Sound waits for a first touch. Without one the black is only black.
    if(this.toned<0&&(this.below.ready||this.opening>1.2)){this.toned=this.opening;this.below.leak('room',3.5,1,0)}
    if(this.toned<0)return
    const t=this.opening-this.toned
    if(t>3.05&&!this.clunked){this.clunked=true;this.below.clunk()}
    if(t<3.4)return
    this.opening=-1
    // The picture has the frame to itself while it opens, and for a breath after.
    this.bare=5.2
    slate.dark(false,2.6);slate.room(title(w.id))
    this.uncover=true
  }
  // Nothing of the interface lies on the black or on the bloom (slate.css). It comes back slowly, and then is itself again.
  private instruments(on:boolean){
    const c=document.body.classList
    if(on===!c.contains('cord-opening'))return
    c.toggle('cord-opening',!on);c.toggle('cord-opened',on)
    if(on)setTimeout(()=>c.remove('cord-opened'),3200)
  }
  // The middle of what is looked at is inside the picture (a zoomed lens narrows it).
  private inPicture(at:T.Vector3){
    const q=this.aim.copy(at).project(this.e.camera)
    return q.z<1&&Math.abs(q.x)<.8&&Math.abs(q.y)<.8
  }
  /** Every frame the visitor is in a room and free to move. `speed` is their own. */
  frame(dt:number,speed:number){
    const w=this.w,e=this.e
    if(!w||w!==e.world)return
    const p=e.camera.position,moving=speed>.25||w.rides.active
    this.clock+=dt;this.age+=dt
    this.still=moving?0:this.still+dt
    // (On a ride nobody takes a step, and nothing holds them.)
    if(w.rides.active)this.hold.frame(dt,p,false)
    // The cord let go of, held and going dark, and the visitor shown it: on the same clock as the cord itself.
    this.passage.after(dt)
    if(moving)this.slate.stir()
    if(this.passage.carries){
      // Whoever is left standing in the room is still standing in it.
      this.passage.frame(dt);this.listeners.update(dt,p);this.thread.update(dt,1)
      return
    }
    // A room shows who stands in it once its floor has been read. Then a frame each: the gold, and the one
    // trail that ends at somebody's feet.
    if(this.laid<2&&++this.frames>1&&this.listeners.present)this.laid++?this.lead(w):this.people(w)
    // Whatever it says, it comes round to say.
    this.listeners.speaking=this.listening||this.scene.calling||this.pull.calling||!!this.over?.calling||!!this.elder?.calling
    // And where what it has to say waits on nothing, it goes before whoever walks straight in, along the gold.
    this.listeners.leads=this.scene.pending
    // What it will say next, so that it can come round in front of a walking visitor for it.
    this.listeners.due=this.scene.due||(this.pull.calling?'line':'')
    this.listeners.stands=this.hold.near;this.listeners.between=this.hold.line
    this.listeners.update(dt,p)
    this.ways?.update(dt,p,this.clock,this.opening<0?1:0)
    this.gifts(w,p)
    this.stand(w,p)
    this.stops.update(dt)
    this.wonder.update(dt)
    // A short pause on the beach: standing a while gets the one wave, as a pulse does.
    if(w.id==='desert'&&this.still>5&&!this.swelled){this.swelled=true;if(this.clock-this.waved>9){this.waved=this.clock;this.below.swell()}}
    if(!this.arrived&&this.age>1.6&&this.opening<0)this.arrive(w,p)
    if(this.listeners.marvel)this.listeners.marvel=this.age>8.5?0:Math.max(.001,smoothstep(this.age,2,3.4)*(1-smoothstep(this.age,6.4,8.5)))
    if(this.under)this.beneath(dt,w,p)
    if(this.passage.phase==='open')this.passage.frame(dt)
    else this.cord(dt,speed)
    this.converse(dt,w,p)
    const heft=this.heft
    this.thread.update(dt,heft)
    burden(e,w,heft)
    // Over the edge nothing weighs: whoever is looking down is held there.
    if(this.down>=0)e.flight.sink=0
    this.over?.update(dt,p);this.elder?.update(dt)
    if(this.over?.near)e.flight.sink=0
    w.recall=this.album.update(dt)
    this.pull.frame(dt,p)
    this.slow=this.album.showing||this.pull.holds||this.passage.slows||this.age<this.hangs
    this.listening=this.slate.busy||this.scene.asking
    // Whoever has never given a pulse is asked for one without a word, where one would be answered: from the room's
    // line on, and while a question stands. Each time it looks at where the cord leaves them, the heart says so.
    const d=this.data
    this.listeners.coax=this.here&&d.at>=7&&!d.known.includes('pulse')&&!!this.beat?.leak&&!this.album.showing&&!this.scene.asking&&d.stage>0
    if(this.listeners.pleading)this.swell=Math.max(this.swell,.5)
    // Kept as first seen, for the room that will remember it.
    if(remembered.has(w.id as RoomId)&&this.age>6&&this.opening<0&&!this.strip.level&&!this.album.has(w.id))this.album.keep(w.id)
  }
  // The room's exchange (scene.ts). And the one thing that is said behind a visitor's back: at the Violet Rift, asked
  // whether they are putting something off, they walk away from the question, and that is the answer. The exchange has
  // been let go of there without a word, the small one not being in the picture; its line is said to them as they go.
  // Once, and not to somebody already through the arch (`walked`).
  private converse(dt:number,w:World,p:T.Vector3){
    const s=this.scene,ask=this.here||s.away?s.beat?.ask:undefined,q=ask?.id==='off'&&s.asking?ask:undefined
    s.frame(dt,w,p)
    const left=!!q&&!s.asking&&s.unsaid
    if(left&&!this.slate.busy)void this.slate.say(q!.none)
    // For as long as it stands unanswered and they walk off from it, and until that has been said, it does not come
    // round in front of them. (Answered on the way, it does, as for any reply.)
    this.listeners.lets=this.hold.left>1.5&&(!!q&&s.asking&&!this.data.answers[q.id]||(left||this.listeners.lets&&!s.asking&&!s.due)&&this.slate.busy)
  }
  /** Answered in the room after its own, where they had been sent (Scene.away): the night has come on to where they are, at
   * once, and what this room wants is what holds its arch. */
  advance(){
    const d=this.data,w=this.w,i=w?route.indexOf(w.id as RoomId):-1
    if(!w||this.here||d.ending||i!==d.at+1)return
    d.at=i;d.stage=0;this.here=true
    this.save()
    // (The gold of the World Disc leads to the edge first.)
    if(w.id==='disc'){this.relay();this.lip=this.ways?.line?.at(-1)?.clone()}
    this.speech.learn(heard(this.beat!,d.answers))
  }
  // Rooms 16 to 20 are long, open and say little. Each does one thing as the visitor comes in, without a pulse.
  private arrive(w:World,p:T.Vector3){
    this.arrived=true
    if(this.data.ending==='stayed')return
    switch(w.id){
      // Cascade Gardens: the hour hangs by itself for a breath, the water with it, and the room's sound holds.
      case 'reservoir':this.hangs=this.age+3.6;this.below.quiet(.4,3.2);break
      // Vesper Falls: whoever stands here turns to the one who has just come in, and back.
      case 'citadel':this.listeners.heed(p,26,3);break
      // The wonder rooms: the small one stops to look up at what is over the room; in the Spore Metropolis a breath
      // of it goes through every robe as well.
      case 'bubbles':this.listeners.marvel=.001;break
      case 'spores':this.listeners.marvel=.001;this.listeners.stir(3.2);break
      // The Ochre Basin: the sea it was comes in once, unasked.
      case 'desert':if(this.clock-this.waved>9){this.waved=this.clock;this.below.swell()}break
    }
  }
  private people(w:World){
    this.ways=this.lay?.()
    if(w.id==='disc'&&this.here&&this.data.stage<4)this.lip=this.ways?.line?.at(-1)?.clone()
    // Residents stood here on the first frame are the dream's, like the gold: the strip has to know them.
    this.dress(w)
    const gold=this.ways
    if(this.data.at>=7&&w.id!=='maze'&&gold)this.listeners.aside((x,z)=>gold.off(x,z))
  }
  private lead(w:World){
    if(this.data.at<7||w.id==='maze'||!this.ways||this.beat?.wonder||w.id==='desert')return
    // From the Processional Way on, one trail ends at somebody's feet. Nothing leads to the small one.
    const [sx,,sz]=w.start,far=(a:T.Object3D)=>Math.hypot(a.position.x-sx,a.position.z-sz)
    const bowed=w.actors.filter(a=>a.userData.home&&a!==this.listeners.small&&a!==this.listeners.tall).sort((a,b)=>far(b)-far(a))
    for(const actor of [this.listeners.one,...bowed])if(actor&&this.ways.toward(actor))break
  }
  // What only a body does is what the hoods turn toward, and what the realm gives is what makes a leak last.
  private gifts(w:World,p:T.Vector3){
    const body=w.presence,k=this.data.known,o=this.object
    if(body.wet&&body.active&&body.speed>.3)this.listeners.heed(p,16)
    // A ride is the one thing here that actually goes somewhere, and they follow it.
    if(w.rides.active){
      this.learn('ride')
      // Evapopark: the fair was kept right, and nobody looks up for it. Only their robes stir as the car drops.
      if(w.id==='park'){
        const y=p.y,dt=this.clock-this.wasAt
        if(dt>0&&(this.was-y)/dt>3.2)this.listeners.stir(2.6)
        this.was=y;this.wasAt=this.clock
      }else this.listeners.heed(p,120)
    }else this.was=NaN
    if(this.e.flight.active)this.learn('rise')
    if(w.timeScale<.6&&!this.slow&&!k.includes('slow')){
      k.push('slow')
      // The hour slows. The clock in the corner does not.
      this.slate.room(title(w.id))
    }
    if(this.lasting&&w.timeScale>=.6){this.lasting=false;this.release()}
    // Grown from the air, it is its own size again once it has been through and gone: not in the breath between
    // the pulse and the tear, when nothing is through yet.
    if(o?.grown){
      if(this.strip.level>.05)o.seen=true
      else if(o.seen&&this.strip.level<.02){o.grown=o.seen=false;o.group.scale.setScalar(1);o.group.position.copy(o.at)}
    }
    // Silver Pools: behind the water it never comes out the other side.
    const behind=w.id==='gallery'&&p.x>3.32&&p.x<5.85&&p.z< -7.76&&p.z> -10.38
    if(behind&&!this.veiled)this.veiled=this.leak(40,1,true)
    else if(!behind&&this.veiled){this.veiled=false;this.release()}
  }
  // Standing still beside the one who turned: its hood comes down, and the leak holds for as long as the visitor stays.
  private stand(w:World,p:T.Vector3){
    const one=this.turned?this.listeners.one:undefined,near=one?Math.hypot(one.position.x-p.x,one.position.z-p.z):Infinity,d=this.data
    if(!this.holding&&one&&near<2.8&&this.still>1.2&&this.down<0&&this.leak(45,1,true)){
      this.holding=true
      this.listeners.lower(one,1)
      if(!d.met.includes(w.id)){d.met.push(w.id);this.save()}
    }else if(this.holding&&near>3.8){
      this.holding=false
      if(one)this.listeners.lower(one,0)
      this.release()
    }
  }
  // The weight: a pull back toward the arch, felt only against a step, and the heart.
  private cord(dt:number,speed:number){
    const d=this.data,t=this.thread,heft=this.heft
    t.drag=d.ending?0:draw[this.act]*smoothstep(speed,.4,2.2)
    t.taut=Math.max(this.hold.strain,clamp(heft*.45+smoothstep(t.paid,14,48)*(.25+.5*heft),0,1))
    // At its end, the heart comes up with it.
    if(this.hold.strain>.2)this.swell=Math.max(this.swell,0.7*this.hold.strain)
    // It is not seen while walking forward. It is found by turning round, and the heart says so.
    if(!d.known.includes('cord')&&this.age>5&&t.paid>4){
      this.e.camera.getWorldDirection(this.look)
      if(this.look.dot(t.home(this.aim))<.55)this.found=0
      else if((this.found+=dt)>.7){d.known.push('cord');this.swell=4;this.save()}
    }
    this.swell=Math.max(0,this.swell-dt)
    this.below.heart(d.ending==='stayed'?-1:heft+.45*smoothstep(this.swell,0,1.2))
  }
  // The World Disc. Nothing of the dream is taken away here. Under the horizon, where the firmament has no stars,
  // there is one gold light. Looked at from the edge it is the place the visitor is really sitting, at the real hour,
  // very far down and in the same film. Everyone in the room comes to the edge to look at it with them.
  private beneath(dt:number,w:World,p:T.Vector3){
    const u=this.under!,d=this.data,now=new Date(),set=(globalThis as {__cordHour?:unknown}).__cordHour
    // The checks set __cordHour to see the window at another time of day.
    const hour=typeof set==='number'?set:now.getHours()+now.getMinutes()/60
    this.e.camera.getWorldDirection(this.look)
    // At that stretch of the edge, on foot or risen over it, with the disc not in the way; and they must be looking.
    // From the stair it is only a light a long way off.
    const open=Math.hypot(p.x-vantage[0],p.z-vantage[2])<13&&u.seen(p),facing=this.look.dot(this.aim.copy(u.aim).sub(p).normalize())>.92
    // A step or so short of where the gold ends, standing, is at the edge as well: they are borne up from there, and
    // from then on it is really seen or it is not.
    const lip=this.lip,short=!!lip&&this.down<0&&!this.e.flight.active&&w.altitude<.05&&Math.hypot(p.x-lip.x,p.z-lip.z)<=brink&&u.seen(p,tiptoe)
    this.gaze=clamp(this.gaze+((open||short)&&facing?dt:-2*dt),0,2)
    // Once it has come near enough to be made out, the seconds it is really looked at: nothing is asked before five.
    if(this.down>=0&&u.near>=.95&&open&&facing&&this.inPicture(u.aim))this.watched+=dt
    if(this.down<0&&this.gaze>.7){
      this.down=this.away=this.retone=0
      // The ground falls away: whoever looks over is borne up a little, as the place has always let them be.
      if(!this.e.flight.active&&!w.rides.active)this.e.flight.toggle(w)
      this.listeners.gather(u.aim)
      if(!d.leaks.includes(w.id)){d.leaks.push(w.id);this.save()}
    }
    // It comes up out of the dark for as long as it is looked at; only its window keeps the time.
    u.update(dt,this.down>=0,hour)
    if(this.down<0)return
    this.down+=dt
    // The small one turns from the edge to say what it has to say.
    this.listeners.speaking=this.listening
    // Walked back from the edge, and nothing being asked: it sinks into the dark again. Those who came stay where they are.
    this.away=open||this.scene.asking?0:this.away+dt
    if(this.away>2){
      this.down=-1;this.gaze=this.watched=0
      this.listeners.leave()
      this.below.hush()
      return
    }
    // The room the night began in, for as long as they look.
    if(this.down>this.retone){this.retone=this.down+50;this.below.leak('room',52,1-smoothstep(this.fade,0,.34),.14)}
  }
}
