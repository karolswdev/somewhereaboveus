// Vite on 6114, no live reload. With EFFECT=<worktree of stream E> the files that stream has changed under src/ are read from
// there, so that the car is judged with the new effect before the two are merged; and real.ts gets the line that moves the wipers.
import {createServer} from 'vite'
import {execSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {patch} from './effect.patch.mjs'
const other=process.env.EFFECT,root=process.cwd()
const theirs=other?execSync('git diff --name-only 185e8ee -- src; git ls-files -o --exclude-standard src',{cwd:other,encoding:'utf8'}).trim().split('\n').filter(Boolean):[]
console.log('from E:',theirs.join(' '))
const overlay={name:'overlay',enforce:'pre',load(id){
  const path=id.split('?')[0]
  if(!path.startsWith(root+'/src/'))return
  const rel=path.slice(root.length+1)
  let code=theirs.includes(rel)?readFileSync(`${other}/${rel}`,'utf8'):undefined
  if(['src/cord/leaks/real.ts','src/cord/ghost.ts'].includes(rel))code=patch(rel,code??readFileSync(path,'utf8'))
  return code
}}
const s=await createServer({cacheDir:process.env.CACHE,root,plugins:[overlay],server:{port:6114,strictPort:true,hmr:false,watch:{ignored:['**/*']}}})
await s.listen();s.printUrls()
