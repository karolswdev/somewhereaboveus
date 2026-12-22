// Vite on 5950 with no HMR and no file watching (round 22 merged play-through).
import {createServer} from 'vite'
const s=await createServer({root:process.cwd(),server:{port:5950,strictPort:true,hmr:false,watch:{ignored:['**/*']}}})
await s.listen();s.printUrls()
