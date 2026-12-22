// Vite on 5930 with no HMR and no file watching (round 21 merged play-through).
import {createServer} from 'vite'
const s=await createServer({root:process.cwd(),server:{port:5930,strictPort:true,hmr:false,watch:{ignored:['**/*']}}})
await s.listen();s.printUrls()
