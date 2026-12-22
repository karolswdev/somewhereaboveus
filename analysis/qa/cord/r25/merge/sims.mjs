// The merge's own sums, without a browser: somebody coming down behind the held arch; and a held pulse asked for again.
import ts from 'typescript'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import * as T from 'three'
const code=(f,rev)=>rev?execFileSync('git',['show',`${rev}:src/${f}.ts`],{encoding:'utf8'}):readFileSync(`src/${f}.ts`,'utf8')
const load=(f,rev,im={})=>{const o={};new Function('require','exports',ts.transpileModule(code(f,rev).replaceAll('import.meta.env.DEV','false'),{compilerOptions:{target:99,module:1}}).outputText)(n=>n==='three'?T:im[n]??{},o);return o}
for(const rev of ['18277d4','']){
  const {Hold}=load('cord/hold',rev),e={velocity:new T.Vector3(),flight:{active:true}},w={rides:{},walls:[],blocked:()=>false,altitude:4,scene:new T.Scene()}
  const h=new Hold(e,()=>{},()=>true);h.attach(w,{target:'x',width:3.5,x:0,y:0,z:-19,yaw:0})
  const p=new T.Vector3(0,9.2,-19.95);let most=0,z=p.z;for(let i=0;i<240;i++){p.y=Math.max(1.67,p.y-.04);h.frame(1/60,p,true);most=Math.max(most,Math.abs(p.z-z)*60);z=p.z}
  console.log(rev||'now','behind the arch: fastest',most.toFixed(2),'m/s, ends',(p.z+19).toFixed(2),'m before it')
  const nop=()=>{},par={setValueAtTime(){return this},linearRampToValueAtTime:nop,cancelScheduledValues:nop,cancelAndHoldAtTime:nop,setTargetAtTime:nop},stops=[]
  const c={currentTime:1,state:'running'},node=()=>({connect:x=>x,start:nop,stop(t){stops.push([this.buffer?.name,t])},disconnect:nop,playbackRate:{},gain:{...par},frequency:{},Q:{}});c.createBufferSource=c.createBiquadFilter=c.createGain=node
  const {Turn}=load('cord/below/turn',rev,{'./samples':{sample:(_,name)=>({name})}}),{Below}=load('cord/below',rev,{'./below/turn':{Turn},'./below/samples':{playSample:nop,loading:()=>true}}),ducks=[]
  const b=new Below({tape:()=>({c})});b.chain={c,duck:(l)=>ducks.push([+c.currentTime.toFixed(1),l]),voices:new Set(),leaks:new Set(),nodes:[],out:node(),pulse:node()};b.turned=new Turn(c,node(),()=>175)
  b.through('zip',45);c.currentTime=9;b.through('zip',3.2);c.currentTime=15;b.hush();c.currentTime=15.1;b.update(0)
  console.log('  held pulse let go at 15:','last stop asked',stops.at(-1),'room',ducks.at(-1))
}
