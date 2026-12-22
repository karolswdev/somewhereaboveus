// Labels for the reel as transparent pictures: node labels.mjs <dir> '{"name":["big","small"]}'
import {chromium} from 'playwright'
const [dir,j]=process.argv.slice(2),b=await chromium.launch({channel:'chrome',headless:true}),p=await b.newPage({viewport:{width:1280,height:720}})
for(const [n,[big,small]] of Object.entries(JSON.parse(j))){
  await p.setContent(`<body style="margin:0;font:600 26px Helvetica,Arial;color:#fff8e9"><div style="background:#080510c8;height:56px;display:flex;align-items:center;justify-content:space-between;padding:0 24px"><span>${big}</span><span style="font-size:18px;font-weight:400;color:#e6d6be">${small}</span></div>`)
  await p.screenshot({path:`${dir}/${n}.png`,omitBackground:true})
}
await b.close()
