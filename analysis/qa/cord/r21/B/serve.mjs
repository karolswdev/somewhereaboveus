// Vite on 5922 with no HMR and no file watching (stream B, round 21), so other edits do not reload the page mid-capture.
import {createServer} from 'vite'
const s=await createServer({root:process.cwd(),server:{port:5922,strictPort:true,hmr:false,watch:{ignored:['**/*']}}})
await s.listen();s.printUrls()
