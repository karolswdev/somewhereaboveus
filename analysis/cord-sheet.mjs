// A contact sheet of stills, for looking at many at once: node analysis/cord-sheet.mjs out.jpg columns still.jpg ...
// Each is captioned with its file name. Width 2400 px.
import {chromium} from 'playwright'
import {basename} from 'node:path'
import {readFileSync} from 'node:fs'
const [out,cols,...files]=process.argv.slice(2)
const browser=await chromium.launch({channel:'chrome',headless:true})
const page=await browser.newPage({viewport:{width:2400,height:1200}})
await page.setContent(`<body style="margin:0;background:#111;display:grid;grid-template-columns:repeat(${cols},1fr);gap:4px;font:15px/1.5 monospace;color:#eee">${
  files.map(f=>`<figure style="margin:0"><img src="data:image/jpeg;base64,${readFileSync(f).toString('base64')}" style="width:100%;display:block"><figcaption style="padding:1px 6px">${basename(f)}</figcaption></figure>`).join('')}</body>`)
await page.waitForFunction(()=>[...document.images].every(i=>i.complete&&i.naturalWidth))
await page.screenshot({path:out,fullPage:true,quality:78})
await browser.close()
