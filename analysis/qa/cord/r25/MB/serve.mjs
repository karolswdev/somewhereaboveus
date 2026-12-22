// Vite on 6202, no live reload. node serve.mjs (from the root of the worktree); CACHE: where vite keeps its own.
import {createServer} from 'vite'
const s=await createServer({cacheDir:process.env.CACHE,root:process.cwd(),server:{port:6202,strictPort:true,hmr:false,watch:{ignored:['**/*']}}})
await s.listen();s.printUrls()
