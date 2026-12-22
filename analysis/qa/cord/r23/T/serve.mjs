// Vite on 5963 with no HMR and no file watching (round 23 stream T).
import {createServer} from 'vite'
const s=await createServer({cacheDir:process.env.VITE_CACHE||'node_modules/.vite',root:process.cwd(),server:{port:5963,strictPort:true,hmr:false,watch:{ignored:['**/*']}}})
await s.listen();s.printUrls()
