// Vite on 6021 with no HMR and no file watching (round 24, stream L). GLIDE=<file> serves stream H's glide.ts (its `regard`)
// in place of this branch's, as the merge will have it.
import {createServer} from 'vite'
import {readFileSync} from 'node:fs'
const glide=process.env.GLIDE&&readFileSync(process.env.GLIDE,'utf8')
const plugins=glide?[{name:'glide-of-H',enforce:'pre',load(id){if(id.split('?')[0].endsWith('/src/cord/glide.ts'))return glide}}]:[]
const s=await createServer({plugins,cacheDir:process.env.CACHE||'/private/tmp/claude-501/s/994263197868/scratchpad/vite',root:process.cwd(),server:{port:+(process.env.PORT||6021),strictPort:true,hmr:false,watch:{ignored:['**/*']}}})
await s.listen();s.printUrls()
