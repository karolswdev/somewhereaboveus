/** Run with node analysis/cord-sounds.mjs from the project root, with Chrome installed.
 * Renders everything src/cord/below.ts can play through an OfflineAudioContext and prints what
 * a meter can say about it: level, where the energy sits, whether it stops, whether it leaks nodes.
 * A meter cannot say whether a kettle sounds like a kettle. Pass --wav [dir] to write each render
 * as a 16-bit mono file for an ear (default analysis/qa/cord/below), and --sheet [file] to draw the
 * two-second leaks, the heart and the hum as spectrograms on one page for an eye
 * (default analysis/qa/cord/below.png; 40 Hz to 8 kHz, low at the bottom, 2.6 s across).
 */
import {build} from 'esbuild'
import {chromium} from 'playwright'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {dirname} from 'node:path'

const flag=(name,otherwise)=>{
  const i=process.argv.indexOf(name),next=process.argv[i+1]
  return i<0?null:next&&!next.startsWith('-')?next:otherwise
}
const wavDir=flag('--wav','analysis/qa/cord/below'),sheetFile=flag('--sheet','analysis/qa/cord/below.png')
// The union in the script is the list. A recipe missing for any of these is a failure, not a skip.
const script=await readFile('src/cord/script.ts','utf8')
const ids=[...script.match(/export type Sound=([^]*?)\n\/\*\*/)[1].matchAll(/'(\w+)'/g)].map(m=>m[1])
const bundle=await build({entryPoints:['src/cord/below.ts'],bundle:true,write:false,format:'iife',globalName:'cord',logLevel:'error'})
const browser=await chromium.launch({channel:'chrome'}).catch(()=>chromium.launch())
let rows,sheet
// What stays wired between sounds: the fade, the band-limited channel (three nodes) and the heart's two.
const idle=6
try{
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addScriptTag({content:bundle.outputFiles[0].text})
  const result=await page.evaluate(async({ids,pcm,sheet})=>{
    const sr=48000,tick=.05
    // Every node that has been wired and not yet released, across one render.
    const live=new Set(),connect=AudioNode.prototype.connect,disconnect=AudioNode.prototype.disconnect
    AudioNode.prototype.connect=function(...a){live.add(this);return connect.apply(this,a)}
    AudioNode.prototype.disconnect=function(...a){if(!a.length)live.delete(this);return disconnect.apply(this,a)}
    const fft=(re,im)=>{
      const n=re.length
      for(let i=1,j=0;i<n;i++){
        let bit=n>>1
        for(;j&bit;bit>>=1)j^=bit
        j^=bit
        if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]]}
      }
      for(let len=2;len<=n;len<<=1){
        const a=-2*Math.PI/len
        for(let i=0;i<n;i+=len)for(let k=0;k<len/2;k++){
          const c=Math.cos(a*k),s=Math.sin(a*k),p=i+k,q=p+len/2
          const xr=re[q]*c-im[q]*s,xi=re[q]*s+im[q]*c
          re[q]=re[p]-xr;im[q]=im[p]-xi;re[p]+=xr;im[p]+=xi
        }
      }
    }
    const weightA=f=>{
      const f2=f*f,r=12194**2*f2*f2/((f2+20.6**2)*Math.sqrt((f2+107.7**2)*(f2+737.9**2))*(f2+12194**2))
      return (r*1.2589)**2
    }
    const measure=(x,from,to)=>{
      const a=Math.floor(from*sr),b=Math.min(x.length,Math.floor(to*sr)),N=4096
      let peak=0,sum=0,bad=0,tail=0,env=0,top=0
      for(let i=0;i<x.length;i++)if(!Number.isFinite(x[i]))bad++
      for(let i=a;i<b;i++){const v=Math.abs(x[i]);if(v>peak)peak=v;sum+=v*v}
      for(let i=b+Math.floor(.05*sr);i<x.length;i++)tail=Math.max(tail,Math.abs(x[i]))
      // The largest jump between neighbouring samples: a click shows here before it shows anywhere.
      let step=0,end=0
      for(let i=a+1;i<b;i++)step=Math.max(step,Math.abs(x[i]-x[i-1]))
      for(let i=x.length-Math.floor(.1*sr);i<x.length;i++)end=Math.max(end,Math.abs(x[i]))
      const power=new Float64Array(N/2)
      let frames=0
      for(let s=a;s+N<=b;s+=N/2,frames++){
        const re=new Float64Array(N),im=new Float64Array(N)
        for(let i=0;i<N;i++)re[i]=x[s+i]*(.5-.5*Math.cos(2*Math.PI*i/N))
        fft(re,im)
        for(let i=0;i<N/2;i++)power[i]+=re[i]*re[i]+im[i]*im[i]
      }
      let total=0,moment=0,weighted=0
      const bands=[0,0,0,0]
      for(let i=1;i<N/2;i++){
        const f=i*sr/N
        total+=power[i];moment+=f*power[i];weighted+=power[i]*weightA(f)
        bands[f<200?0:f<1000?1:f<3000?2:3]+=power[i]
      }
      // Onsets: how often a 5 ms envelope climbs back through a third of its own peak.
      const k=Math.exp(-1/(.005*sr)),e=new Float32Array(b-a)
      for(let i=a;i<b;i++){env=Math.max(Math.abs(x[i]),env*k);e[i-a]=env;if(env>top)top=env}
      const hits=[]
      let last=-sr
      for(let i=1;i<e.length;i++)if(e[i]>=top/3&&e[i-1]<top/3&&i-last>.07*sr){hits.push(i/sr);last=i}
      const onsets=hits.length,beats=onsets>>1
      const rms=Math.sqrt(sum/Math.max(1,b-a))
      return {peak,rms:20*Math.log10(rms+1e-12),dba:20*Math.log10(rms*Math.sqrt(weighted/(total||1))+1e-12),
        centroid:total?moment/total:0,bands:bands.map(v=>Math.round(100*v/(total||1))),bad,tail,step,end,onsets:onsets/(to-from),
        // Taking every other onset as a lub: the mean time from one to the next.
        bpm:beats>1?60*(beats-1)/(hits[2*(beats-1)]-hits[0]):0,
        master:.75*.91*Math.tanh(4.29*peak/3)}
    }
    const wav=x=>{
      const bytes=new Uint8Array(44+x.length*2),v=new DataView(bytes.buffer)
      const text=(o,s)=>{for(let i=0;i<s.length;i++)bytes[o+i]=s.charCodeAt(i)}
      text(0,'RIFF');v.setUint32(4,36+x.length*2,true);text(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true)
      v.setUint32(24,sr,true);v.setUint32(28,sr*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);text(36,'data');v.setUint32(40,x.length*2,true)
      for(let i=0;i<x.length;i++)v.setInt16(44+i*2,Math.round(32767*Math.max(-1,Math.min(1,x[i]||0))),true)
      let s=''
      for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192))
      return btoa(s)
    }
    // The sheet: one panel a sound, six across. Brightness is level over 70 dB.
    const W=300,H=132,cols=6,panels=[]
    const draw=(name,x)=>{
      const N=2048,image=new ImageData(W,H),span=Math.min(x.length,Math.floor(2.6*sr))-N
      for(let col=0;col<W;col++){
        const re=new Float64Array(N),im=new Float64Array(N),s=Math.floor(span*col/(W-1))
        for(let i=0;i<N;i++)re[i]=x[s+i]*(.5-.5*Math.cos(2*Math.PI*i/N))
        fft(re,im)
        for(let row=0;row<H;row++){
          const lo=40*200**(row/H)*N/sr,hi=40*200**((row+1)/H)*N/sr
          let p=0
          for(let i=Math.floor(lo);i<=Math.floor(hi);i++)p=Math.max(p,re[i]*re[i]+im[i]*im[i])
          const v=Math.max(0,Math.min(1,(10*Math.log10(p/(N*N/16)+1e-12)+80)/70)),o=4*((H-1-row)*W+col)
          image.data[o]=255*Math.min(1,v*1.8);image.data[o+1]=255*v**1.6;image.data[o+2]=255*Math.max(0,v*2.4-1.4);image.data[o+3]=255
        }
      }
      panels.push([name,image])
    }
    const compose=()=>{
      const canvas=document.createElement('canvas'),g=canvas.getContext('2d'),rowsOf=Math.ceil(panels.length/cols)
      canvas.width=cols*(W+8)+8;canvas.height=rowsOf*(H+26)+8
      g.fillStyle='#111';g.fillRect(0,0,canvas.width,canvas.height)
      g.font='13px monospace';g.fillStyle='#ddd'
      panels.forEach(([name,image],i)=>{
        const x=8+(i%cols)*(W+8),y=8+Math.floor(i/cols)*(H+26)
        g.putImageData(image,x,y+18);g.fillText(name,x,y+12)
      })
      return canvas.toDataURL('image/png').split(',')[1]
    }
    // One render: `start` runs before the first sample, `then` at its own times, update() every 50 ms as a frame loop would.
    const render=async(name,seconds,start,then={},window=[.02,seconds],also=[])=>{
      live.clear()
      const c=new OfflineAudioContext(1,Math.ceil(sr*seconds),sr),noise=c.createBuffer(1,sr*4,sr),ducks=[]
      const white=noise.getChannelData(0)
      for(let i=0;i<white.length;i++)white[i]=2*Math.random()-1
      const out=c.createGain()
      connect.call(out,c.destination)
      const below=new cord.Below({tape:()=>({c,out,noise,duck:(level,s=.3)=>ducks.push([+c.currentTime.toFixed(2),level,s])})})
      const made=live.size
      start(below)
      below.update(0)
      const steps=Math.floor(seconds/tick-1e-6),pending=Object.entries(then).map(([at,f])=>[+at,f])
      for(let i=1;i<=steps;i++)c.suspend(i*tick).then(()=>{
        for(const p of pending)if(p[1]&&c.currentTime>=p[0]){p[1](below);p[1]=null}
        below.update(tick)
        c.resume()
      })
      const x=(await c.startRendering()).getChannelData(0)
      await new Promise(r=>setTimeout(r,40))
      const chain=below.chain
      if(sheet&&(ids.includes(name)||/^(heart\.[\d.]+|hum\.1|silence)$/.test(name)))draw(name,x)
      return {name,seconds,...measure(x,window[0],window[1]),also:also.map(w=>measure(x,w[0],w[1])),ducks,built:made===0,nodes:live.size,voices:chain?chain.voices.size:0,wav:pcm?wav(x):undefined}
    }
    const rows=[]
    // The two seconds the story asks for, then the shortest and a long one, each with half a second of air after it.
    for(const id of ids)rows.push({kind:'leak',...await render(id,2.6,b=>b.leak(id,2),{},[.02,2.02])})
    for(const id of ids)rows.push({kind:'short',...await render(id+'.short',1,b=>b.leak(id,.5),{},[.02,.52])})
    for(const id of ids)rows.push({kind:'long',...await render(id+'.long',9,b=>b.leak(id,8),{},[.02,8.02])})
    for(const w of [0,.5,1,1.5])rows.push({kind:'heart',...await render('heart.'+w,9,b=>b.heart(w),{},[1,9])})
    rows.push({kind:'hum',...await render('hum.1',4,b=>b.hum(1),{2.5:b=>b.hum(0)},[1,2.5])})
    rows.push({kind:'hum',...await render('hum.quarter',2,b=>b.hum(.25),{},[1,2])})
    // The heart stopping dead, as when the cord parts.
    rows.push({kind:'stop',...await render('heart.stops',4,b=>b.heart(1),{2:b=>b.heart(-1)},[2.3,4])})
    // Everything at once, then silence(): the samples after it must be exactly nothing, and nothing may stay wired.
    rows.push({kind:'pile',...await render('pile',4,b=>{b.heart(1.5);b.hum(1);b.leak('static',4);b.leak('phone',4);b.leak('engine',4)},{},[1,4])})
    rows.push({kind:'silence',...await render('silence',3,b=>{b.heart(1);b.hum(1);for(const id of ['tap','kettle','match','phone','screen'])b.leak(id,4)},{1.5:b=>b.silence()},[1.7,3],[[1,1.5],[1.5,1.7]])})
    // Nothing asked for: nothing may be built.
    rows.push({kind:'idle',...await render('idle',.5,()=>{},{},[.02,.5])})
    rows.push({kind:'idle',...await render('refused',.5,b=>{b.leak('nothing',2);b.leak('hum',NaN);b.leak('hum',2,NaN);b.leak('hum',2,0);b.heart(NaN);b.hum(NaN)},{},[.02,.5])})
    return {rows,sheet:sheet?compose():null}
  },{ids,pcm:!!wavDir,sheet:!!sheetFile})
  rows=result.rows;sheet=result.sheet
  if(errors.length)throw new Error('page errors:\n'+errors.join('\n'))
}finally{await browser.close()}

const failures=[]
const fail=(row,why)=>failures.push(`${row.name}: ${why}`)
const n=(v,w,d=2)=>v.toFixed(d).padStart(w)
const line=r=>`${r.name.padEnd(16)}${n(r.peak,6,3)}${n(r.master,7,3)}${n(r.rms,8,1)}${n(r.dba,8,1)}${n(r.centroid,7,0)}  ${r.bands.map(b=>String(b).padStart(3)).join(' ')}${n(r.onsets,7,1)}${n(r.step,7,3)}  ${r.bad?'NON-FINITE':'finite'}`
const head='sound             peak  master  rms dB    dB(A)   cent   <200 <1k <3k  3k+  ons/s   step'
for(const r of rows){
  if(r.bad)fail(r,`${r.bad} non-finite samples`)
  if(r.peak>.9&&r.kind!=='pile')fail(r,`clips at ${r.peak.toFixed(3)}`)
  if(r.kind==='leak'||r.kind==='short'||r.kind==='long'){
    if(r.peak<.01||r.rms<-60)fail(r,`silent (peak ${r.peak.toFixed(4)}, ${r.rms.toFixed(1)} dB)`)
    if(r.tail>1e-4)fail(r,`still sounding after its end (${r.tail.toExponential(1)})`)
    if(r.voices||r.nodes!==idle)fail(r,`left ${r.voices} voices and ${r.nodes} nodes wired (${idle} is the idle channel)`)
    // About 10 dB down as it starts, and back as it ends: [time, level, time constant].
    const [down,up]=r.ducks,ends=r.seconds-(r.kind==='short'?.5:r.kind==='long'?1:.6)
    if(r.ducks.length!==2||Math.abs(20*Math.log10(down[1])+10)>1||down[0]>.05||up[1]!==1||Math.abs(up[0]-ends)>.2)fail(r,`ducking was ${JSON.stringify(r.ducks)}`)
  }
}
const by=kind=>rows.filter(r=>r.kind===kind)
console.log(`Below · ${ids.length} sounds from script.ts · raw level at the tape channel; "master" is that peak after the Soundtrack's own stage\n`)
console.log('Two seconds, gain 1\n'+head)
for(const r of by('leak'))console.log(line(r))
console.log('\nHalf a second\n'+head)
for(const r of by('short'))console.log(line(r))
console.log('\nEight seconds\n'+head)
for(const r of by('long'))console.log(line(r))
console.log('\nHeart (eight seconds; two onsets to a beat)\n'+head+'    bpm')
for(const r of by('heart')){
  console.log(line(r)+n(r.bpm,7,1))
  if(r.peak<.005)fail(r,'silent')
  if(r.voices>3)fail(r,`${r.voices} beats still wired`)
}
const [h0,,h1]=by('heart')
if(Math.abs(h0.bpm-56)>2)fail(h0,`${h0.bpm.toFixed(1)} bpm, wanted 56`)
if(Math.abs(h1.bpm-92)>3)fail(h1,`${h1.bpm.toFixed(1)} bpm, wanted 92`)
if(h1.rms-h0.rms<18)fail(h1,`only ${(h1.rms-h0.rms).toFixed(1)} dB over the heart at 0`)
console.log('\nHum, and the things that must end\n'+head)
for(const r of [...by('hum'),...by('stop'),...by('pile'),...by('silence'),...by('idle')])console.log(line(r)+`  nodes ${r.nodes} voices ${r.voices}`)
const [hum]=by('hum'),[stop]=by('stop'),[silence]=by('silence')
if(hum.peak<.01)fail(hum,'silent')
if(hum.end>1e-3||hum.voices)fail(hum,`a second after hum(0): ${hum.end.toExponential(1)} and ${hum.voices} voices`)
if(stop.peak>1e-3)fail(stop,`the heart was still at ${stop.peak.toExponential(1)} 300 ms after it stopped`)
if(silence.peak>0||silence.nodes||silence.voices)fail(silence,`after silence(): peak ${silence.peak}, ${silence.nodes} nodes, ${silence.voices} voices`)
// The fade must not be rougher than what it is fading.
if(silence.also[1].step>silence.also[0].step)fail(silence,`a jump of ${silence.also[1].step.toFixed(3)} between samples as it fell silent (${silence.also[0].step.toFixed(3)} before): a click`)
if(silence.ducks.at(-1)?.[1]!==1)fail(silence,'the score was left ducked')
for(const r of by('idle'))if(!r.built||r.nodes||r.peak)fail(r,`built ${r.nodes} nodes for nothing`)
if(wavDir){
  await mkdir(wavDir,{recursive:true})
  for(const r of rows)if(r.kind!=='idle')await writeFile(`${wavDir}/${r.name}.wav`,Buffer.from(r.wav,'base64'))
  console.log(`\n${rows.length-2} renders written to ${wavDir}`)
}
if(sheet){
  await mkdir(dirname(sheetFile),{recursive:true})
  await writeFile(sheetFile,Buffer.from(sheet,'base64'))
  console.log(`\nSpectrograms drawn to ${sheetFile}`)
}
console.log(failures.length?'\nFAILED\n'+failures.map(f=>'  '+f).join('\n'):'\nAll finite, none silent, none clipping, nothing left wired. No ear has heard any of it.')
process.exit(failures.length?1:0)
