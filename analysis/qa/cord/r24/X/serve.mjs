// Vite on 6014, no HMR, no file watching (round 24, stream X). ROOT=dir serves another tree, PORT= another port.
import {createServer} from 'vite'
const port=+(process.env.PORT||6014)
const s=await createServer({cacheDir:process.env.CACHE||'/tmp/r24x-vite-'+port,root:process.env.ROOT||process.cwd(),server:{port,strictPort:true,hmr:false,watch:{ignored:['**/*']},fs:{strict:false}}})
await s.listen();s.printUrls()
