// Two runs of still.mjs, pixel by pixel: node compare.mjs DIR A B
import {chromium} from 'playwright'
import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
const [dir,a,b]=process.argv.slice(2),b1=await chromium.launch({channel:'chrome',headless:true}),p=await b1.newPage(),rows=[]
for(const f of readdirSync(`${dir}/${a}`).filter(f=>f.endsWith('.png'))){
  const x=readFileSync(`${dir}/${a}/${f}`);let y;try{y=readFileSync(`${dir}/${b}/${f}`)}catch{rows.push({f,missing:true});continue}
  if(x.equals(y)){rows.push({f,differing:0,max:0,same:'file'});continue}
  rows.push({f,...await p.evaluate(async([x,y])=>{
    const read=async s=>{const i=await createImageBitmap(await (await fetch('data:image/png;base64,'+s)).blob()),c=new OffscreenCanvas(i.width,i.height).getContext('2d');c.drawImage(i,0,0);return c.getImageData(0,0,i.width,i.height).data}
    const p=await read(x),q=await read(y);let n=0,max=0,sum=0;for(let i=0;i<p.length;i+=4){const d=Math.max(Math.abs(p[i]-q[i]),Math.abs(p[i+1]-q[i+1]),Math.abs(p[i+2]-q[i+2]));if(d)n++;if(d>max)max=d;sum+=d}
    return {differing:n,max,mean:+(sum/(p.length/4)).toFixed(4)}},[x.toString('base64'),y.toString('base64')])})
}
const bad=rows.filter(r=>r.missing||r.differing)
console.log(`${a} against ${b}: ${rows.length} frames, ${rows.length-bad.length} identical to the pixel`);for(const r of bad)console.log(JSON.stringify(r))
writeFileSync(`${dir}/${a}-${b}.json`,JSON.stringify(rows,null,1));await b1.close()
