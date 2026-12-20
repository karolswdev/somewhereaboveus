import {route,total,byNumber,main,quiet} from './script'
import {zones} from '../world'

// The second edition. The first edition's ticket (skymall.lastCall.v1)
// belongs to a different story: it is never read as progress and never erased.
const key='skymall.lastCall.v2',earlier='skymall.lastCall.v1'
export const doors=zones.flatMap(z=>[z.next,z.prev,...z.links].map(id=>z.id+'/'+id))
export type Step=[number,number]
export function fresh(){
  return {
    version:2,
    /** Rooms whose kept card is finished: the next one is route[at]. */
    at:0,
    /** Within the current room: 0 card unread, 1 read and waiting on the walker. */
    stage:0,
    takes:[] as number[],
    /** Question by take number: 1 one knock, 2 two, 0 none. Every reply ever heard. */
    answers:{} as Record<string,number>,
    replies:[] as string[],
    notes:'',
    /** Bit 1 clean, bit 2 spoiled. */
    endings:0,last:0,spoiledAt:0,leader:false,
    quiet:[] as string[],
    crossed:[] as string[],
    /** The walk up to a microphone, in decimetres from it, for the takes that are recalled. */
    walks:{} as Record<string,Step[]>,
    /** Controls the walker has already found without being told. */
    known:[] as string[]
  }
}
export type Ticket=ReturnType<typeof fresh>
const int=(n:unknown,max:number)=>Number.isInteger(n)&&(n as number)>=0&&(n as number)<=max
const list=(a:unknown,ok:(v:any)=>boolean)=>Array.isArray(a)&&a.every(ok)&&new Set(a).size===a.length
export function parse(text:string):Ticket{
  const s={...fresh(),...JSON.parse(text)} as Ticket
  const check=(pass:boolean)=>{if(!pass)throw Error('Invalid ticket')}
  check(s.version===2&&int(s.at,route.length)&&int(s.stage,1)&&int(s.endings,3)&&int(s.last,2)&&int(s.spoiledAt,60))
  check(list(s.takes,n=>byNumber.has(n))&&list(s.quiet,id=>id in quiet)&&list(s.crossed,d=>doors.includes(d)))
  check(list(s.replies,r=>/^\d+\/[012]$/.test(r))&&list(s.known,k=>typeof k==='string')&&s.known.length<12)
  check(typeof s.notes==='string'&&/^[1-8]{0,3}$/.test(s.notes)&&typeof s.leader==='boolean')
  check(typeof s.answers==='object'&&!!s.answers&&Object.entries(s.answers).every(([k,v])=>byNumber.get(Number(k))?.ask&&int(v,2)))
  check(typeof s.walks==='object'&&!!s.walks&&Object.values(s.walks).every(w=>Array.isArray(w)&&w.length<=12&&w.every(p=>Array.isArray(p)&&p.length===2&&p.every(v=>Number.isInteger(v)&&Math.abs(v)<400))))
  // A kept card is on the ticket exactly when its room is behind the walker.
  main.forEach((m,i)=>{if(m.n)check(s.takes.includes(m.n)===(i<s.at||i===s.at&&s.stage===1))})
  check(!s.endings||s.at===route.length)
  check(!s.leader||s.takes.length===total&&s.endings>0)
  check(!s.quiet.length||s.endings>0)
  return s
}
export class Progress{
  data=fresh()
  started=false
  warning=''
  /** A first-edition ticket is still in this browser. */
  readonly earlier=(()=>{try{return localStorage.getItem(earlier)!==null}catch{return false}})()
  constructor(){
    try{
      const raw=localStorage.getItem(key)
      if(raw){this.data=parse(raw);this.started=true}
    }catch{this.warning='The saved ticket could not be read. You can load a backup from the take log.'}
  }
  save(){
    this.started=true
    try{localStorage.setItem(key,JSON.stringify(this.data));this.warning=''}
    catch{this.warning='This browser cannot save your place. Download the ticket from the take log before leaving.'}
  }
  erase(){
    this.data=fresh();this.started=false
    try{localStorage.removeItem(key)}catch{}
  }
  get ended(){return this.data.endings>0}
  get counts(){
    const d=this.data
    return {takes:d.takes.length,replies:d.replies.length,quiet:d.quiet.length,doors:d.crossed.length,
      endings:(d.endings&1)+(d.endings>>1),leader:Number(d.leader)}
  }
  get percent(){
    const c=this.counts
    return Math.floor(100*(c.takes+c.replies+c.quiet+c.doors+c.endings+c.leader)/(total+18+34+doors.length+3))
  }
}
