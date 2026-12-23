import {readFileSync,readdirSync} from 'node:fs'
const [root,inDir,outDir]=process.argv.slice(2)
const {MeshoptDecoder:dec}=await import(root+'/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js');await dec.ready
const parse=f=>{const b=readFileSync(f),n=b.readUInt32LE(12);return {j:JSON.parse(b.subarray(20,20+n)),bin:b.subarray(28+n,28+n+b.readUInt32LE(20+n))}}
let bad=0
for(const name of readdirSync(inDir).filter(n=>n.endsWith('.glb'))){
  const A=parse(inDir+'/'+name),B=parse(outDir+'/'+name)
  const strip=j=>JSON.stringify({...j,bufferViews:j.bufferViews.map(v=>({bs:v.byteStride,bl:v.byteLength,t:v.target})),buffers:0,extensionsUsed:(j.extensionsUsed||[]).filter(x=>x!=='EXT_meshopt_compression'),extensionsRequired:(j.extensionsRequired||[]).filter(x=>x!=='EXT_meshopt_compression')})
  let ok=strip(A.j)===strip(B.j)
  A.j.bufferViews.forEach((v,i)=>{
    const raw=A.bin.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength),w=B.j.bufferViews[i],x=w.extensions?.EXT_meshopt_compression
    let got
    if(x){got=new Uint8Array(x.count*x.byteStride);dec.decodeGltfBuffer(got,x.count,x.byteStride,B.bin.subarray(x.byteOffset,x.byteOffset+x.byteLength),x.mode,x.filter||'NONE')}
    else got=B.bin.subarray(w.byteOffset??0,(w.byteOffset??0)+w.byteLength)
    if(Buffer.compare(Buffer.from(got),Buffer.from(raw)))ok=false
  })
  if(!ok){bad++;console.log('MISMATCH',name)}
}
console.log(bad?bad+' files differ':'all files: JSON identical apart from buffer layout, every buffer view decodes byte-identical')
