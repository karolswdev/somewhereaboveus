// Vite on 5943 with no HMR and no file watching (round 22 stream T).
import {createServer} from 'vite'
const s=await createServer({root:process.cwd(),server:{port:5943,strictPort:true,hmr:false,watch:{ignored:['**/*']}}})
await s.listen();s.printUrls()
