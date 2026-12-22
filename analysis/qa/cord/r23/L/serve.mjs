// Vite on 5962 with no HMR and no file watching (round 23, stream L).
import {createServer} from 'vite'
const s=await createServer({root:process.cwd(),server:{port:5962,strictPort:true,hmr:false,watch:{ignored:['**/*']}}})
await s.listen();s.printUrls()
