// Vite on 6120 with no HMR and no file watching (round 25, the merge).
import {createServer} from 'vite'
const s=await createServer({cacheDir:process.env.CACHE||'/private/tmp/claude-501/s/994263197868/scratchpad/m/vite',root:process.cwd(),server:{port:+(process.env.PORT||6120),strictPort:true,hmr:false,watch:{ignored:['**/*']}}})
await s.listen();s.printUrls()
