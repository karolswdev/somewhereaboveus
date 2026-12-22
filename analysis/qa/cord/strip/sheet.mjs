// Contact sheets of the all-*.jpg survey: node analysis/qa/cord/strip/sheet.mjs [prefix]
import {chromium} from 'playwright'
import fs from 'node:fs'
const out=new URL('.',import.meta.url).pathname,prefix=process.argv[2]||'all-'
const files=fs.readdirSync(out).filter(f=>f.startsWith(prefix)&&f.endsWith('.jpg'))
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
  const page=await browser.newPage({viewport:{width:1500,height:900}})
  for(let i=0;i*12<files.length;i++){
    await page.setContent(`<body style="margin:0;background:#111;display:grid;grid-template-columns:repeat(3,500px);font:12px monospace;color:#ddd">${
      files.slice(i*12,i*12+12).map(f=>`<div style="position:relative"><img src="data:image/jpeg;base64,${fs.readFileSync(out+f).toString('base64')}" width=500><span style="position:absolute;left:4px;top:2px;background:#000a">${f.slice(prefix.length,-4)}</span></div>`).join('')}</body>`)
    await page.waitForLoadState('networkidle')
    await page.screenshot({path:`${out}sheet-${prefix.replace(/\W/g,'')}${i+1}.png`,fullPage:true})
  }
} finally {await browser.close()}
