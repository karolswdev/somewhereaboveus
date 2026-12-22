// Vite on 6013 with no HMR and no file watching (round 24 stream T).
import {createServer} from 'vite'
const s=await createServer({cacheDir:process.env.VITE_CACHE||'/Users/karol/dev/my-world/.claude/worktrees/silver-cord-T/.vite-T',root:process.cwd(),server:{port:6013,strictPort:true,hmr:false,watch:{ignored:['**/*']}}})
await s.listen();s.printUrls()
