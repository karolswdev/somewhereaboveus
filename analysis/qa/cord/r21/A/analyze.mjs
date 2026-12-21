// Reads a per-frame log (route.mjs, rooms.mjs) and says whether Verify A holds.
//   node analysis/qa/cord/r21/A/analyze.mjs analysis/qa/cord/r21/A/route
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
const dir=process.argv[2],log=JSON.parse(readFileSync(dir+'/frames.json','utf8'))
const said=existsSync(dir+'/said.json')?JSON.parse(readFileSync(dir+'/said.json','utf8')):[]
const first=process.env.FIRST||'procession'
const jumps=log.filter(r=>r.jump>.3).map(r=>({t:r.t,room:r.room,jump:r.jump,dt:r.dt,mps:+(r.jump/Math.max(r.dt,1e-3)).toFixed(1),inView:r.inView}))
// A jump is a jump if it is more than the 7 m/s it may go out of sight (plus a little) could cover in that frame.
const teleports=jumps.filter(j=>j.jump>7.3*j.dt+.02)
const ahead=log.filter(r=>r.since<1.5&&r.room!==first&&r.room!=='apex'&&r.vis&&r.inView&&r.fore>.5).map(r=>({t:r.t,room:r.room,since:r.since,fore:r.fore,gap:r.gap}))
// A steady walk: the visitor has been walking (3 to 4.2 m/s) for the last 1.5 s, and the small one follows (behind them).
const steady=log.map((r,i)=>{let t=r.t;for(let j=i;j>=0&&log[j].room===r.room&&r.t-log[j].t<1.5;j--)if(!(log[j].speed>3&&log[j].speed<4.2))return false;return r.t-log.find(x=>x.room===r.room&&x.t>=r.t-1.5).t>1.4})
const walking=log.filter((r,i)=>steady[i]&&r.vis&&!r.inbound&&r.fore<0&&r.since>2&&!r.target&&r.room!==first)
const gaps=walking.map(r=>r.gap).sort((a,b)=>a-b),q=k=>gaps[Math.min(gaps.length-1,Math.floor(k*gaps.length))]
const appear=log.filter(r=>r.event?.startsWith('APPEARS')).map(r=>({t:r.t,room:r.room,since:r.since,event:r.event,fore:r.fore,gap:r.gap,inbound:r.inbound,s:r.s}))
const lines=said.map(s=>({t:s.t,room:s.room,kind:s.kind,text:s.text,framed:s.framed,inView:s.inView,fore:s.fore,gap:s.gap}))
const out={frames:log.length,meanDt:+(log.reduce((a,r)=>a+r.dt,0)/log.length).toFixed(3),
  jumpsOver03:jumps.length,teleports:teleports.length,jumps:jumps.slice(0,30),
  aheadInFirst1_5s:ahead.length,aheadRooms:[...new Set(ahead.map(a=>a.room))],ahead:ahead.slice(0,10),
  walkGap:{n:gaps.length,median:q(.5),p95:q(.95),max:gaps.at(-1)},appear,lines}
writeFileSync(dir+'/verify.json',JSON.stringify(out,null,1))
console.log(JSON.stringify({...out,jumps:out.jumps.slice(0,8),appear:out.appear},null,1))
