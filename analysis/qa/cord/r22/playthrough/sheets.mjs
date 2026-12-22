// Round 22 merged play-through: contact sheets per act, and of the look-backs and the cord behind, from night/.
// Frames that show the title screen, the ticket panel or the typed word are left out.
//   node analysis/qa/cord/r22/playthrough/sheets.mjs [nightDir]
import {readdirSync,readFileSync,mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const base='analysis/qa/cord/r22/playthrough',dir=process.argv[2]||base+'/night',out=base+'/sheets'
mkdirSync(out,{recursive:true})
const skip=/00-open-01|title|word-typed|start-over|its-word-for-them|black-the-word/
const log=JSON.parse(readFileSync(dir+'/night.json','utf8'))
const stills=readdirSync(dir).filter(f=>f.endsWith('.jpg')&&!skip.test(f)).sort()
const act=f=>{const room=f.split('-')[1];const n=+f.slice(0,2);return log[room]?.act??(n===0?1:n>=33?5:0)}
const sheet=(files,name,label)=>{
  const pick=files.length>30?files.filter((_,i)=>i%Math.ceil(files.length/30)===0):files
  if(!pick.length)return
  execFileSync('montage',['-font','/System/Library/Fonts/Supplemental/Arial.ttf','-pointsize','10','-fill','#ccc','-label','%t',...pick,
    '-tile','6x','-geometry','320x180+2+12','-background','#111','-title',label,`${out}/${name}.jpg`])
  console.log(name,pick.length,'of',files.length)
}
for(const a of [1,2,3,4,5])sheet(stills.filter(f=>act(f)===a).map(f=>dir+'/'+f),'act'+a,'Silver Cord r22 · act '+a)
const seq=readdirSync(dir+'/seq').sort()
for(const a of [1,2,3,4]){
  sheet(seq.filter(f=>f.includes('lookback')&&act(f)===a&&/lookback-(0|2|4)/.test(f)).map(f=>dir+'/seq/'+f),'lookback-act'+a,'look-backs on arrival · act '+a)
  sheet(seq.filter(f=>f.includes('cord-behind')&&act(f)===a&&/(near-1|far-4)/.test(f)).map(f=>dir+'/seq/'+f),'cord-behind-act'+a,'the cord behind, near and far · act '+a)
}
