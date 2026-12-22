// Vite on 6011 with no HMR and no file watching (round 24, stream H).
import {createServer} from 'vite'
const s=await createServer({cacheDir:process.env.CACHE||'/tmp/r24h-vite',root:process.cwd(),server:{port:6011,strictPort:true,hmr:false,watch:{ignored:['**/*']}}})
await s.listen();s.printUrls()
