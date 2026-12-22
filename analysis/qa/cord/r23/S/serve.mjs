// Vite on 5961 with no HMR and no file watching. Two things are put in as the source is served, never on disk:
// the hand-off for scene.ts (scene-handoff.patch, stream L's file), and TEST words for the nine lines still to be
// written (PLAIN=0 leaves the keys, as committed).
import {createServer} from 'vite'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,mkdirSync,copyFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
const root=process.cwd(),tmp=mkdtempSync(tmpdir()+'/cord-');mkdirSync(tmp+'/src/cord',{recursive:true})
copyFileSync(root+'/src/cord/scene.ts',tmp+'/src/cord/scene.ts')
execFileSync('patch',['-p1','-d',tmp,'-i',root+'/analysis/qa/cord/r23/S/scene-handoff.patch'])
const scene=readFileSync(tmp+'/src/cord/scene.ts','utf8')
const handoff={name:'handoff',enforce:'pre',transform(code,id){
  if(id.endsWith('/src/cord/scene.ts'))return scene
  if(id.endsWith('/src/cord/script.ts')&&process.env.PLAIN!=='0')return code.replace(/'\{plain-no:(\w+)\}'/g,"'test: the plain no for $1'")
}}
const s=await createServer({root,plugins:[handoff],server:{port:+(process.env.PORT||5961),strictPort:true,hmr:false,watch:{ignored:['**/*']}}})
await s.listen();s.printUrls()
