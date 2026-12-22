// Vite on 5970 with no HMR and no file watching (round 23, the merge). ROOT=dir serves another tree (round 22, for "before").
import {createServer} from 'vite'
const s=await createServer({cacheDir:process.env.CACHE||'/tmp/r23m-vite',root:process.env.ROOT||process.cwd(),server:{port:5970,strictPort:true,hmr:false,watch:{ignored:['**/*']},fs:{strict:false}}})
await s.listen();s.printUrls()
