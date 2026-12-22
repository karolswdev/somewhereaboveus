// Vite on 6201, no live reload.  WORK=<scratch> node serve.mjs   (run from the worktree's root)
import {createServer} from 'vite'
const s=await createServer({cacheDir:process.env.WORK+'/vite',root:process.cwd(),server:{port:+(process.env.PORT||6201),strictPort:true,hmr:false,fs:{strict:false},watch:{ignored:['**/*']}}})
await s.listen();s.printUrls()
