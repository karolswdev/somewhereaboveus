// Vite on 5980 with no HMR and no file watching (round 23, the full play-through).
import {createServer} from 'vite'
const s=await createServer({cacheDir:process.env.CACHE||'/tmp/r23p-vite',root:process.cwd(),server:{port:5980,strictPort:true,hmr:false,watch:{ignored:['**/*']}}})
await s.listen();s.printUrls()
