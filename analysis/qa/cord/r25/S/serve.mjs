// Vite on 6113, no HMR, no file watching (round 25, stream S).
import {createServer} from 'vite'
const port=Number(process.env.PORT||6113)
const s=await createServer({cacheDir:'/tmp/r25S-vite-'+port,root:process.cwd(),server:{port,strictPort:true,hmr:false,watch:{ignored:['**/*']}}})
await s.listen();s.printUrls()
