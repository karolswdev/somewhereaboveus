import {route,asks,beatOf,type RoomId} from './script'

// The ticket: one visitor's night, kept in this browser and nowhere else.
// The tickets of the story this replaces (skymall.lastCall.v1 and .v2) are
// never read here and never written.
const key='skymall.silverCord.v1'
/** A stage is the director's own count within a room. The bound only refuses nonsense. */
const stages=99
/** Eleven years of visits. Only the three after an ending are ever counted. */
const days=4000
/** The time away is kept this often while the story runs, so closing the tab loses seconds of it, not the night. */
const flush=15000

export type Ending='returned'|'stayed'
export interface Ticket{
  v:1,
  /** The room the story has reached, as an index into route: 0 the Skymall, 33 the maze. */
  at:number,
  /** How far the visitor is into that room. */
  stage:number,
  /** Rooms where the visitor has stood with the one who turns. */
  met:string[],
  /** Rooms whose leak has been seen. */
  leaks:string[],
  /** By question id: 1 one pulse, 2 two. Nothing else is an answer (`open`). */
  answers:Record<string,0|1|2>,
  /** What has been asked and not answered yet, by question id ('teach' and 'no' are the two lessons): how many times it
   * has been left alone since. It is asked again until it is answered. (On an older ticket a 0 in `answers` is a
   * question let go of for good; none is written any more.) */
  open:Record<string,number>,
  /** What the visitor typed at the World Disc. '' if they left it; null until the small one has asked. */
  word:string|null,
  /** Rooms whose second exposure has played. */
  recalls:string[],
  /** Controls the visitor found without being told. Their letters are never shown. */
  known:string[],
  ending?:Ending,
  /** The local date the ending was reached on. Present exactly when there is an ending. */
  endedOn?:string,
  /** Every local date the game was opened on with this ticket, oldest first, each once. */
  visits:string[],
  /** When the ticket was first kept, and the real time spent in the story since. */
  startedAt:number,awayMs:number
}

const two=(n:number)=>String(n).padStart(2,'0')
const stamp=(d:Date)=>d.getFullYear()+'-'+two(d.getMonth()+1)+'-'+two(d.getDate())
/** A date that exists, written YYYY-MM-DD: these compare as text. */
const dated=(s:unknown):s is string=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&
  stamp(new Date(+s.slice(0,4),+s.slice(5,7)-1,+s.slice(8)))===s
/** Today where the visitor is, not in UTC: coming back after midnight is coming back on another day.
 *  The checks set __cordToday to live through a later one. */
export function today(){
  const set=(globalThis as {__cordToday?:unknown}).__cordToday
  return dated(set)?set:stamp(new Date())
}
export function fresh():Ticket{
  return {v:1,at:0,stage:0,met:[],leaks:[],answers:{},open:{},word:null,recalls:[],known:[],visits:[today()],startedAt:0,awayMs:0}
}
/** Only what a ticket holds, in one order: a loaded file brings nothing else in with it. */
const copy=(t:Ticket):Ticket=>({v:1,at:t.at,stage:t.stage,met:[...t.met],leaks:[...t.leaks],answers:{...t.answers},open:{...t.open},word:t.word,
  recalls:[...t.recalls],known:[...t.known],ending:t.ending,endedOn:t.endedOn,visits:[...t.visits].sort(),
  startedAt:t.startedAt,awayMs:Math.round(t.awayMs)})

const int=(n:unknown,max:number)=>Number.isInteger(n)&&(n as number)>=0&&(n as number)<=max
const list=(a:unknown,ok:(v:unknown)=>boolean,max:number)=>Array.isArray(a)&&a.length<=max&&a.every(ok)&&new Set(a).size===a.length
const room=(id:unknown)=>route.includes(id as RoomId)
const asked=new Set(asks.map(a=>a.id))
/** Reads a ticket from text, or throws naming the first field that is wrong. */
export function parse(text:string):Ticket{
  const check=(pass:unknown,what:string)=>{if(!pass)throw Error('Invalid ticket: '+what)}
  check(typeof text==='string'&&text.length<1e5,'size')
  const raw=JSON.parse(text)
  // The version has to be in the file itself: a ticket from the other story, or any stray object, is refused.
  check(raw&&typeof raw==='object'&&!Array.isArray(raw)&&raw.v===1,'v')
  const s={...fresh(),...raw} as Ticket
  check(int(s.at,route.length-1),'at')
  check(int(s.stage,stages),'stage')
  check(list(s.met,room,route.length),'met')
  check(list(s.leaks,room,route.length),'leaks')
  check(list(s.recalls,room,route.length),'recalls')
  check(list(s.known,k=>typeof k==='string'&&k.length<=24,24),'known')
  check(s.answers&&typeof s.answers==='object'&&!Array.isArray(s.answers)&&
    Object.entries(s.answers).every(([k,v])=>asked.has(k)&&int(v,2)),'answers')
  check(s.open&&typeof s.open==='object'&&!Array.isArray(s.open)&&
    Object.entries(s.open).every(([k,v])=>(asked.has(k)||k==='teach'||k==='no')&&int(v,stages)),'open')
  check(s.word===null||typeof s.word==='string'&&s.word.length<=64&&!/[\u0000-\u001f\u007f]/.test(s.word),'word')
  check(s.ending===undefined?s.endedOn===undefined:(s.ending==='returned'||s.ending==='stayed')&&dated(s.endedOn),'ending')
  check(list(s.visits,dated,days),'visits')
  check(int(s.startedAt,8.64e15)&&Number.isFinite(s.awayMs)&&s.awayMs>=0,'time')
  // Only what the room the night has reached can still want is open, and then that room is not done with. (A file may say
  // anything.) And on a ticket from before questions stayed open, a no may be one the small one gave itself.
  const b=beatOf[route[s.at]],taught=b.teach&&!s.ending
  const wants=(k:string)=>!s.ending&&(k===b.ask?.id?!s.answers[k]:!!taught&&(k==='teach'||k==='no')&&!s.known.includes(k==='teach'?'yes':'no'))
  s.open=Object.fromEntries(Object.entries(s.open).filter(([k])=>wants(k)))
  if(Object.keys(s.open).length)s.stage=Math.min(s.stage,2)
  if(!raw.open&&taught)s.known=s.known.filter(k=>k!=='no')
  return copy(s)
}

export class Progress{
  data=fresh()
  /** 'unread': a stored ticket was there and could not be read. 'unsaved': this browser is not keeping the ticket.
   *  Whoever draws the title words it; an export is the way out of both. */
  warning:''|'unread'|'unsaved'=''
  private kept=false
  /** The ending and its date as last kept, to tell a new ending from an old one. */
  private sealed:[Ending?,string?]=[]
  /** Milliseconds of story since the ticket was last kept. */
  private since=0
  constructor(){
    let raw:string|null=null
    try{raw=localStorage.getItem(key)}catch{}
    if(raw)try{this.adopt(parse(raw));this.kept=true}catch{this.warning='unread'}
  }
  private adopt(t:Ticket){this.data=t;this.sealed=[t.ending,t.endedOn]}
  /** A ticket has been begun and not erased. */
  get started(){return this.kept}
  get ended(){return !!this.data.ending}
  /** 0 at the first room, 1 at the maze: how heavy the cord is. */
  get weight(){return Math.min(1,Math.max(0,this.data.at/(route.length-1)))}
  /** After staying: 0 on the day of the ending, rising to 1 over three later calendar days on which the game was
   * opened. Each of the three takes one thing from the pulse (director.leak): its sound, what came through, the tear. */
  get fade(){
    const d=this.data,on=d.endedOn
    if(d.ending!=='stayed'||!on)return 0
    // Called every frame, so nothing is allocated. Visits hold each date once.
    let later=0
    for(const day of d.visits)if(day>on)later++
    return Math.min(1,later/3)
  }
  save(){
    const d=this.data,[how,on]=this.sealed
    d.startedAt||=Date.now()
    // An ending is dated on the day it is first kept. Staying after having returned is a new ending and a new date,
    // unless the story dated it itself.
    if(d.ending!==how&&d.endedOn===on)d.endedOn=d.ending&&today()
    this.sealed=[d.ending,d.endedOn]
    this.kept=true;this.since=0
    let text:string
    // Nothing is written that could not be read back: the last good ticket stays in the browser instead.
    try{text=this.export();parse(text)}
    catch(e){console.warn('Silver Cord: the ticket was not kept.',e);this.warning='unsaved';return}
    try{localStorage.setItem(key,text);this.warning=''}catch{this.warning='unsaved'}
  }
  erase(){
    this.adopt(fresh());this.kept=false;this.since=0;this.warning=''
    try{localStorage.removeItem(key)}catch{}
  }
  /** The ticket as text, for a file the visitor keeps. */
  export(){return JSON.stringify(copy(this.data))}
  /** Replaces the ticket with one from a file. False, and nothing changed, if the text is not a ticket. */
  restore(text:string){
    let next:Ticket
    try{next=parse(text)}catch{return false}
    this.adopt(next);this.visit();this.save()
    return true
  }
  /** Call once per launch: records today's local date in visits. */
  open(){if(this.visit()&&this.kept)this.save()}
  private visit(){
    const v=this.data.visits,day=today()
    if(v.includes(day))return false
    v.push(day);v.sort()
    if(v.length>days)v.splice(0,v.length-days)
    return true
  }
  /** Call every frame the story runs, with the real milliseconds since the last one: not the clamped step,
   *  and not the slowed hour. A gap longer than a second is a tab put away, and counts as one second. */
  tick(dtMs:number){
    if(!(dtMs>0))return
    const ms=Math.min(dtMs,1000)
    this.data.awayMs+=ms
    if(this.kept&&(this.since+=ms)>=flush)this.save()
  }
}
