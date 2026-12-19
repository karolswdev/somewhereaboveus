import {Resolver} from 'node:dns/promises'
import {chromium} from 'playwright'
import {readFileSync,readdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {strict as assert} from 'node:assert'

const direct=process.argv.includes('--direct')
const domain='somewhereabove.us'
const origin=(direct?'http://':'https://')+domain
const publicDns=process.argv.includes('--public-dns')
let address
if(direct)address='172.234.209.38'
else if(publicDns){
  const resolver=new Resolver()
  resolver.setServers(['8.8.8.8','9.9.9.9'])
  const records=await resolver.resolve4(domain)
  assert(records.includes('172.234.209.38'))
  address=records[0]
  console.log('Public DNS lookup',domain,address)
}
const curlArgs=address?['--resolve',domain+(direct?':80:':':443:')+address]:[]
if(!direct){
  const redirect=execFileSync('curl',['--max-time','15','-sSI',...(address?['--resolve',domain+':80:'+address]:[]),'http://'+domain+'/?scene=spires'],{encoding:'utf8'})
  assert.match(redirect,/^HTTP\/\S+ 301/)
  assert(redirect.toLowerCase().includes('location: '+origin+'/?scene=spires'))
}
const files=readdirSync('dist',{recursive:true,withFileTypes:true}).filter(file=>file.isFile())
for(const f of files){
  const local=f.parentPath+'/'+f.name
  const path=local.slice(4)
  const data=execFileSync('curl',['--max-time','25','-fsS','--compressed',...curlArgs,origin+path],{maxBuffer:10*1024*1024})
  assert(data.equals(readFileSync(local)),path)
}
console.log(files.length,'release files match',origin,direct?'(direct gateway)':'(public DNS)')
const browser=await chromium.launch({channel:'chrome',args:address?['--host-resolver-rules=MAP '+domain+' '+address]:[]})
try{
  const p=await browser.newPage({viewport:{width:1280,height:720}})
  const issues=[]
  p.on('pageerror',err=>issues.push(err.message))
  p.on('console',m=>{if(m.type()==='error')issues.push(m.text())})
  p.on('response',r=>{if(r.status()>=400)issues.push([r.status(),r.url()])})
  const response=await p.goto(origin+'/?scene=spires')
  assert(response.ok())
  assert.equal(await p.locator('#creator').getAttribute('href'),'https://github.com/karolswdev')
  assert(await p.locator('#creator').isVisible())
  assert.equal((await p.locator('#enter').textContent()).trim(),'Free Explore')
  assert.equal(await p.locator('#story span').textContent(),'Story Mode')
  await p.click('#enter')
  await p.keyboard.press('f')
  await p.locator('[data-movement="VI"]').click()
  await p.keyboard.press('Escape')
  await p.keyboard.down('w')
  await p.waitForFunction(()=>document.querySelector('#destination').textContent.includes('Vertigo'))
  await p.keyboard.up('w')
  await p.keyboard.press('e')
  await p.waitForFunction(()=>document.querySelector('#destination').textContent.includes('Sky lift'),null,{timeout:25000})
  for(const id of ['masks','apex','mall']){
    await p.keyboard.press('m')
    await p.click('#visit-'+id)
    await p.waitForFunction(id=>new URL(location.href).searchParams.get('scene')===id,id)
    await p.waitForTimeout(1200)
    assert(await p.evaluate(()=>!window.audit&&!document.querySelector('canvas').getContext('webgl2').getError()))
  }
  await p.reload()
  await p.click('#story')
  await p.waitForSelector('#chapter:visible')
  assert.match(await p.locator('#objective').textContent(),/orange floor disc/)
  await p.keyboard.press('e')
  await p.waitForFunction(()=>document.querySelector('#objective').textContent.includes('escalators'))
  await p.keyboard.press('j')
  await p.waitForSelector('#journal[open]')
  await p.keyboard.press('Escape')
  await p.keyboard.press('m')
  await p.click('#switchMode')
  await p.waitForSelector('#drift:visible')
  await p.reload()
  await p.waitForSelector('#story:enabled')
  assert.equal(await p.locator('#story span').textContent(),'Continue story')
  assert.deepEqual(issues,[])
  console.log('Free Explore, VI, full chute, Masks, Apex, Last Call, journal, switch and resume passed')
}finally{await browser.close()}
