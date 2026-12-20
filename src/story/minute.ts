import {walk,beats,type Print} from './prints'
import {leader} from './book'
import {exchanges} from './choices'

// Source numbers identify a performance, never a choice on the screen.
// The morning insert leaves the visitor's original ending audible.
type Cut={at:number,file?:string,caption:string,seconds:number}
export function editList(answers:number[],morning:boolean){
  const cuts:Cut[]=[
    {at:.86,caption:'[Two knocks. Water under the escalators.]',seconds:3.3},
    {at:10,caption:'[The organ, backwards.]',seconds:2.7},
    {at:18.4,caption:'[Two sets of footsteps. One stops.]',seconds:3.3},
    {at:29,caption:'[A pear rolls along the counter.]',seconds:3.4},
    {at:46.1,caption:morning?'[The service bell. Wheels over tile.]':'[The knocking comes from this side.]',seconds:3.7}
  ]
  for(const [i,at] of [5,14,24,33.8,41].entries()){
    const k=answers[i]
    cuts.push({at,file:String(111+3*i+k),caption:exchanges[i].replies[k],seconds:3.8})
  }
  cuts.push(answers[5]
    ?{at:50,file:'train',caption:'[The last train. The click of the stop key.]',seconds:8.7}
    :{at:52,file:'000',caption:leader[0],seconds:6.1})
  return cuts.sort((a,b)=>a.at-b.at)
}

export async function assemble(cuts:Cut[],morning:boolean,prints:Print[]=[]){
  const rate=24000
  const decoder=new OfflineAudioContext(2,1,rate)
  const mix=decoder.createBuffer(2,rate*60,rate)
  async function lay(file:string,at:number,gain:number,pan:number){
    const res=await fetch('/tape/'+file+'.mp3')
    if(!res.ok)throw Error('Missing recording '+file)
    const source=await decoder.decodeAudioData(await res.arrayBuffer())
    const offset=Math.round(at*rate)
    for(let i=0;i<2;i++){
      const channel=mix.getChannelData(i)
      const pcm=source.getChannelData(i%source.numberOfChannels)
      const scale=gain*(1+(i?pan:-pan))
      const len=Math.min(pcm.length,channel.length-offset)
      for(let j=0;j<len;j++)channel[offset+j]+=scale*pcm[j]
    }
  }
  await Promise.all([
    lay('room',0,1,0),
    morning?lay('day',44,1,0):null,
    ...cuts.map(({file,at},j)=>file?lay(file,at,at>=50?1:.64,at>=50?0:.38*Math.cos(j*2.6)):null)
  ])
  // Print the original cadence into the gap before the third witness.
  // One track doubles back and stops. The other crosses alone.
  const path=walk(prints),times=beats(path)
  const scale=Math.min(1,5.25/Math.max(.1,times.at(-1)!))
  for(let ear=0;ear<2;ear++){
    const pcm=mix.getChannelData(ear)
    for(const [i,t] of times.entries()){
      const x=path[i][0]/165
      const start=Math.round((18+t*scale+.085*ear)*rate)
      if(ear&&t*scale>2.64)break
      for(let j=0;j<rate*.21;j++){
        const u=j/rate
        const heel=Math.sin(u*999)*Math.exp(-27*u)+.56*Math.sin(1742*u)*Math.exp(-98*u)
        pcm[start+j]+=heel*(.103+(ear?x:-x)*.053)
      }
    }
  }
  return mix
}
