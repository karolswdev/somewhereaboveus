// Vite on 6203 for the pictures of set C; no reload, no watching. node serve.mjs (from the worktree's root)
import {createServer} from 'vite'
const s=await createServer({cacheDir:process.env.CACHE,root:process.cwd(),server:{port:6203,strictPort:true,hmr:false,fs:{strict:false},watch:{ignored:['**/*']}}})
await s.listen();s.printUrls()
