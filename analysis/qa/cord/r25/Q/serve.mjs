// Vite on 6111 with no HMR and no file watching (round 25, stream Q).
import {createServer} from 'vite'
const s=await createServer({cacheDir:process.env.CACHE||'/private/tmp/claude-501/s/994263197868/scratchpad/q/vite',root:process.cwd(),server:{port:+(process.env.PORT||6111),strictPort:true,hmr:false,watch:{ignored:['**/*']}}})
await s.listen();s.printUrls()
