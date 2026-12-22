// Vite on 5965, no HMR, no file watching (round 23, stream P). ROOT=dir serves another tree (the round-22 source, for "before").
import {createServer} from 'vite'
const s=await createServer({cacheDir:process.env.CACHE||'/tmp/r23p-vite',root:process.env.ROOT||process.cwd(),server:{port:5965,strictPort:true,hmr:false,watch:{ignored:['**/*']},fs:{strict:false}}})
await s.listen();s.printUrls()
