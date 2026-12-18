import fs from 'node:fs'
import assert from 'node:assert/strict'
const dir=process.env.METER_DIR||'analysis/followup2/'
const report=JSON.parse(fs.readFileSync(dir+'music.json'))
const peaks=fs.readFileSync(dir+'peaks.csv','utf8').trim().split('\n').slice(1).map(s=>s.split(',').map(Number))
const samples=peaks.filter(([t])=>t>=2)
// Each meter message is produced after precisely rate/10 stereo sample frames.
// Compare cumulative audio time to the expected sample index separately. A
// single render quantum of timestamp jitter must not accumulate or hide gaps.
const offsets=peaks.map(([t],i)=>Math.round((t-peaks[0][0]-i/10)*report.rate))
const timing={windows:peaks.length,framesPerWindow:report.rate/10,
  maxOffsetFrames:Math.max(...offsets.map(Math.abs)),finalOffsetFrames:offsets.at(-1),
  deviations:offsets.flatMap((frames,i)=>frames?[{time:peaks[i][0],frames}]:[])}
assert(timing.maxOffsetFrames<=128&&timing.finalOffsetFrames===0)
assert(report.travel.length===18&&report.travel.filter(x=>x.kind==='atlas').length===5)
for(const x of report.travel){
 assert(x.zone.id===x.to&&x.zone.t>x.start&&x.zone.t<x.arrived)
 for(const [name,start,end] of [['before',x.start-1,x.start],['during',x.start,x.arrived],['firstTwo',x.arrived,x.arrived+2],['twoToFive',x.arrived+2,x.arrived+5]]){
  const range=peaks.filter(([t])=>t>start&&t<=end)
  assert(range.length>=Math.floor(10*(end-start))-1)
  assert(range.length===x[name].count&&Math.min(...range.map(r=>r[1]))===x[name].minPeak&&x[name].minPeak>.005)
 }
}
assert(samples.length>1100&&samples.every(x=>x[1]>.005&&x[2]===0))
assert(!report.all.low.length&&report.bridge.windows>=99&&!report.states.length&&!report.issues.length&&report.gl===0)
assert(report.bakes.length>=5&&report.bakes.every(x=>x.ms<20))
fs.writeFileSync(dir+'timing.json',JSON.stringify(timing,null,2))
console.log('PASS',report.all,report.bridge,timing)
