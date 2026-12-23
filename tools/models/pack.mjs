// Usage: node tools/models/pack.mjs <worktree> <dir of plain .glb> <out dir>; then node tools/models/verify.mjs <worktree> <in> <out>.
// Use this, never `gltf-transform meshopt`: that quantises positions and moves the scale onto the node, which breaks any
// code that takes a mesh's geometry without its node (src/cord/small.ts does).
// Lossless EXT_meshopt_compression: every buffer view is encoded as it stands, byte for byte, no filter, no quantising,
// no reordering. The glTF JSON (nodes, accessors, strides, names) is not touched beyond where each view's bytes live.
// node pack.mjs WORKTREE IN_DIR OUT_DIR
import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
const [root,inDir,outDir]=process.argv.slice(2)
const {MeshoptEncoder:enc}=await import(root+'/node_modules/meshoptimizer/meshopt_encoder.module.js')
const {MeshoptDecoder:dec}=await import(root+'/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js')
await enc.ready;await dec.ready
const X='EXT_meshopt_compression',gz=b=>gzipSync(b,{level:5}).length,rows=[]
for(const name of readdirSync(inDir).filter(n=>n.endsWith('.glb')).sort()){
  const src=readFileSync(inDir+'/'+name),n=src.readUInt32LE(12),j=JSON.parse(src.subarray(20,20+n))
  if(j.buffers.length!==1||j.buffers[0].uri||(j.extensionsUsed??[]).includes(X))throw new Error('unexpected layout '+name)
  const bin=src.subarray(28+n,28+n+src.readUInt32LE(20+n)),parts=[];let at=0,packed=0
  const put=b=>{const o=at;parts.push(b);at+=b.length;const pad=-at&3;if(pad){parts.push(Buffer.alloc(pad));at+=pad}return o}
  const size={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4},wide={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}
  const indexViews=new Set(j.meshes.flatMap(m=>m.primitives.map(p=>j.accessors[p.indices].bufferView)))
  j.bufferViews.forEach((v,i)=>{
    const raw=Uint8Array.from(bin.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength)),users=j.accessors.filter(a=>a.bufferView===i)
    if(!users.length){v.buffer=0;v.byteOffset=put(raw);return} // images and other non-accessor views: as they are
    const a=users[0],isIndex=indexViews.has(i),stride=v.byteStride??size[a.componentType]*wide[a.type]
    // Every drawn view goes the same way, even one that gains nothing: a mix would settle in another order in the loader.
    const drawn=v.target!==undefined
    let best
    if(raw.length%stride===0&&(isIndex?stride>1:stride%4===0&&stride<=256))for(const mode of isIndex?['INDICES','TRIANGLES']:['ATTRIBUTES']){
      const count=raw.length/stride
      if(mode==='TRIANGLES'&&count%3)continue
      const out=enc.encodeGltfBuffer(raw,count,stride,mode),back=new Uint8Array(raw.length)
      dec.decodeGltfBuffer(back,count,stride,out,mode,'NONE')
      if(Buffer.compare(back,raw))continue // TRIANGLES may turn a triangle's corners round: then it is not the same bytes
      if((drawn||out.length<raw.length)&&(!best||out.length<best.out.length))best={out,mode,count}
    }
    if(best){
      v.buffer=1
      v.extensions={[X]:{buffer:0,byteOffset:put(best.out),byteLength:best.out.length,byteStride:stride,mode:best.mode,count:best.count}}
      packed++
    }else{v.buffer=0;v.byteOffset=put(raw)}
  })
  j.buffers=[{byteLength:at},{byteLength:bin.length,extensions:{[X]:{fallback:true}}}]
  for(const k of ['extensionsUsed','extensionsRequired'])j[k]=[...j[k]??[],X]
  let head=Buffer.from(JSON.stringify(j));head=Buffer.concat([head,Buffer.alloc(-head.length&3,32)])
  const h=Buffer.alloc(20),b=Buffer.alloc(8)
  h.write('glTF');h.writeUInt32LE(2,4);h.writeUInt32LE(28+head.length+at,8);h.writeUInt32LE(head.length,12);h.write('JSON',16)
  b.writeUInt32LE(at,0);b.writeUInt32LE(0x004e4942,4)
  const out=Buffer.concat([h,head,b,...parts]);writeFileSync(outDir+'/'+name,out)
  rows.push({name,before:src.length,after:out.length,gzBefore:gz(src),gzAfter:gz(out),views:packed+'/'+j.bufferViews.length})
}
const sum=k=>rows.reduce((a,r)=>a+r[k],0)
rows.push({name:'TOTAL',before:sum('before'),after:sum('after'),gzBefore:sum('gzBefore'),gzAfter:sum('gzAfter'),views:''})
console.table(rows);writeFileSync(outDir+'/../bytes.json',JSON.stringify(rows,null,1))
