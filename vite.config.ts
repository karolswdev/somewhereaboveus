import {defineConfig} from 'vite'

export default defineConfig({
  server:{watch:{ignored:['**/analysis/qa/**','**/analysis/*.json']}},
  build:{
    target:'es2022',
    // Keep GPU bindings in their own cacheable vendor chunk.
    rollupOptions:{output:{manualChunks(id){
      if(id.includes('node_modules/three/build/three.core'))return 'three-core'
      if(id.includes('node_modules/three/build/'))return 'three-webgl'
      // The realms, their materials and the score load as separate chunks.
      if(id.includes('/src/scenes/'))return /exterior|Crown|mist|falls|grove|pools|landscape/i.test(id.split('/').pop()!)?'realms-outdoor':'realms-indoor'
      if(id.includes('/src/materials/'))return 'materials'
      if(id.includes('/src/audio/'))return 'sound'
    }}}
  }
})
