import {addresses} from './other-ear'
import {limit,type Print} from './prints'
import {jobRoom} from './rounds'
import {book} from './book'
import {exchanges} from './choices'
import {lamp,rotate} from './lamps'
import {zones} from '../world'

const key='skymall.lastCall.v1'
export const exits=(i:number)=>[zones[i].next,zones[i].prev,...zones[i].links]
export const doors=zones.flatMap((z,i)=>exits(i).map(id=>z.id+'/'+id))
export const prologue=['call','cross','rise','reply','home'] as const
const total=prologue.length+book.length*3
export const nightNames=['Postcard','Lost property','Close the line','Mirror','Moon','Afterimage','Relay']

// A relay follows five real thresholds. Prefer cross-cuts and never immediately
// turn back. Each footstep is a checkpoint, even if the player takes a detour.
export function route(i:number){
  const path=[book[i].room]
  for(let k=0;k<5;k++){
    const at=zones.findIndex(z=>z.id===path[k])
    const options=exits(at).filter(id=>id!==path[k-1])
    path.push(options[(i*7+k*3+1)%options.length])
  }
  return path
}
export function fresh(){
  return {
    version:1,reverse:0,heard:0,prints:[] as Print[],stroke:0,step:0,load:0,job:-1,contacts:book.map(()=>0),answers:[] as number[],crossed:[] as string[],
    nights:book.map(()=>0),legs:book.map(()=>0),relay:-1,
    moves:{} as Record<string,number[]>,ready:false
  }
}
export type Ticket=ReturnType<typeof fresh>
const integer=(n:number,max:number)=>Number.isInteger(n)&&n>=0&&n<=max
export function parse(text:string){
  const s:Ticket=JSON.parse(text)
  const check=(pass:boolean)=>{if(!pass)throw Error('Invalid ticket')}
  // The first edition of Last Call had no electrical load.
  if(s.reverse===undefined)s.reverse=0
  check(integer(s.reverse,63)&&addresses.every((room,i)=>!(s.reverse&(1<<i))||s.step>prologue.length+3*room))
  if(s.heard===undefined)s.heard=0
  check(integer(s.heard,127)&&(s.heard&63&~s.reverse)===0&&(!(s.heard&64)||s.reverse===63))
  if(s.prints===undefined)s.prints=[]
  check(Array.isArray(s.prints)&&s.prints.length<=limit&&s.prints.every((v,i)=>
    Array.isArray(v)&&v.length===3&&integer(Math.abs(v[0]),170)&&integer(Math.abs(v[1]),370)&&integer(v[2],200)&&(!i||v[2]>=20)))
  if(s.stroke===undefined)s.stroke=0
  check(integer(s.stroke,4))
  if(s.load===undefined)s.load=0
  if(s.job===undefined)s.job=-1
  if(s.contacts===undefined)s.contacts=book.map(()=>0)
  check(integer(s.load,6))
  check(Array.isArray(s.contacts)&&s.contacts.length===book.length&&s.contacts.every(n=>integer(n,2)))
  check(s.version===1&&integer(s.step,total)&&typeof s.ready==='boolean')
  check(Array.isArray(s.answers)&&s.answers.every(x=>integer(x,1)))
  check(s.answers.length===exchanges.filter(e=>s.step>choiceStep(e.room)).length)
  check(Array.isArray(s.crossed)&&s.crossed.every(id=>doors.includes(id))&&new Set(s.crossed).size===s.crossed.length)
  check([s.legs,s.nights].every(a=>Array.isArray(a)&&a.length===book.length))
  const complete=Math.floor((s.step-prologue.length)/3)
  check(s.nights.every((v,i)=>integer(v,i<complete?63:0)))
  check(s.legs.every((v,i)=>integer(v,i<complete?5:0)))
  if(s.job!==-1){
    const i=s.job%book.length
    check(s.relay===-1&&integer(s.job,2*book.length-1)&&i<complete&&!(s.nights[i]&(s.job<book.length?2:4)))
  }
  check(s.relay===-1||integer(s.relay,complete-1)&&s.legs[s.relay]<5)
  check(typeof s.moves==='object'&&s.moves!==null&&!Array.isArray(s.moves))
  for(const [id,cells] of Object.entries(s.moves)){
    const [i,slot]=id.split('/').map(Number)
    check(id===i+'/'+slot&&integer(i,book.length-1)&&(slot===2||integer(slot-3,5)))
    const board=lamp(i,slot)
    check(Array.isArray(cells)&&cells.length===board.initial.length&&cells.every((v,j)=>{
      if(board.kind!==0)return integer(v,board.kind===1?2:1)
      const t=board.initial[j]
      return [t,rotate(t),rotate(rotate(t)),rotate(rotate(rotate(t)))].includes(v)
    }))
  }
  return s
}
export function choiceStep(room:string){
  return prologue.length+book.findIndex(b=>b.room===room)*3+(room==='maze'?2:room==='curtain'?1:0)
}
export class Progress {
  data=fresh()
  started=false
  warning=''
  constructor(){
    try{
      const raw=localStorage.getItem(key)
      if(raw){this.data=parse(raw);this.started=true}
    }catch{this.warning='The saved ticket could not be read. You can load a backup in the journal.'}
  }
  save(){
    this.started=true
    try{localStorage.setItem(key,JSON.stringify(this.data));this.warning=''}
    catch{this.warning='This browser cannot save your place. Download a ticket in the journal before leaving.'}
  }
  get index(){return Math.floor((this.data.step-prologue.length)/3)}
  get page(){return (this.data.step-prologue.length)%3}
  get done(){return this.index>=book.length}
  get nightCount(){return this.data.nights.reduce((n,v,i)=>n+v.toString(2).split('1').length-1+Number(this.data.legs[i]===5),0)}
  get percent(){
    return Math.floor(100*(this.data.step+this.data.crossed.length+this.nightCount)/(total+doors.length+7*book.length))
  }
  get nextRoom(){
    if(this.data.job>=0)return jobRoom(this.data.job)
    const {relay,legs}=this.data
    if(relay>=0)return route(relay)[legs[relay]]
    return book[this.index]?.room??'mall'
  }
  crossing(room:string,id:string,grounded=false){
    const s=this.data,door=room+'/'+id
    if(!doors.includes(door))return
    if(!s.crossed.includes(door))s.crossed.push(door)
    s.load=this.done?0:Math.min(6,s.load+Number(!grounded))
    const i=s.relay
    if(i>=0&&room===this.nextRoom&&route(i)[s.legs[i]+1]===id){
      if(++s.legs[i]===5)s.relay=-1
    }
    this.save()
  }
}
