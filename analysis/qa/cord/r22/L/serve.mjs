// Vite on 5942 with no HMR and no file watching (round 22, stream L).
import {createServer} from 'vite'
const s=await createServer({root:process.cwd(),server:{port:5942,strictPort:true,hmr:false,watch:{ignored:['**/*']}}})
await s.listen();s.printUrls()
