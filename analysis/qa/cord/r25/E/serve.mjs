// Vite on 6112 (PORT) with no HMR and no file watching (round 25, stream E).
import {createServer} from 'vite'
const port=+(process.env.PORT||6112)
const s=await createServer({cacheDir:process.env.CACHE||'/private/tmp/claude-501/s/994263197868/scratchpad/vite-E',root:process.cwd(),server:{port,strictPort:true,hmr:false,watch:{ignored:['**/*']}}})
await s.listen();s.printUrls()
