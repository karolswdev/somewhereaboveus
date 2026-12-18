export async function connectMeter(p){
 await p.waitForFunction(()=>audit.audio.ctx.state==='running')
 await p.evaluate(async()=>{
  const {audio,engine}=audit,c=audio.ctx
  window.marks={events:[],states:[],bakes:[],peaks:[],rate:c.sampleRate}
  const proto=Object.getPrototypeOf(engine.world.banks),bake=proto.bake
  proto.bake=function(){
   const start=performance.now()
   bake.call(this)
   if(this.density)marks.bakes.push({dest:audit.target,ms:performance.now()-start})
  }
  c.addEventListener('statechange',()=>marks.states.push([c.currentTime,c.state]))
  // Audio-thread peak meter. No inputs from ambience, its convolver or master.
  // A silent output keeps the graph pulled without mixing a second copy.
  const source=`class Meter extends AudioWorkletProcessor{
    constructor(){super();this.peak=0;this.n=0;this.zeros=0;this.longest=0}
    process(inputs){
      const ch=inputs[0]
      for(let i=0;i<128;i++){
        const a=Math.max(Math.abs(ch[0]?.[i]||0),Math.abs(ch[1]?.[i]||0))
        this.peak=Math.max(this.peak,a)
        this.zeros=a<1e-8?this.zeros+1:0
        this.longest=Math.max(this.zeros,this.longest)
        if(++this.n===sampleRate/10){
          this.port.postMessage([(currentFrame+i+1)/sampleRate,this.peak,this.longest])
          this.peak=this.longest=this.n=0
        }
      }
      return true
    }
  };registerProcessor('music-meter',Meter)`
  const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}))
  await c.audioWorklet.addModule(url)
  URL.revokeObjectURL(url)
  const meter=window.meter=new AudioWorkletNode(c,'music-meter')
  audio.music.connect(meter).connect(c.destination)
  meter.port.onmessage=e=>marks.peaks.push(e.data)
  meter.onprocessorerror=()=>marks.states.push(['meter failed'])
  const zone=audio.setZone.bind(audio)
  audio.setZone=(id,...args)=>{marks.events.push({id,t:c.currentTime});zone(id,...args)}
 })
}
