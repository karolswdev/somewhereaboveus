import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {activity,casting,dust,lamp,pillar,shaft} from '../materials/crown'
import {awakening,balcony,cabinet,witnesses} from './nexus'
import * as T from 'three'
import {beltSpeed} from '../rides'
import type {World} from '../world'
import {pi, sides, robes, room, pool, pane, ring, pot, rail, flat, shade} from './interiorForms'

function iris(w:World,z:number,middle:boolean){
  const turn={value:0},radiance={value:0},light={value:0},sparks={value:0}
  w.tick((t,dt)=>{
    const memory=Math.min(1,(w.visited.size-1)/8)
    const breath=T.MathUtils.smoothstep(w.arrival.value,.05,.92)
    const wake=w.witness.value+.67*w.resonance.pulse.value
    turn.value+=dt*(.18+.92*wake)
    radiance.value=breath+.62*wake+memory*.48+.48*Math.sin(Math.PI*breath)
    light.value=(middle?.55:.26)*(.25+.75*breath+.82*wake+.22*memory)
    sparks.value=breath+.82*wake
  })
  const glass=new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{turn,radiance},
    vertexShader:`varying vec3 localPos;
      void main(){localPos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float turn,radiance;varying vec3 localPos;
      void main(){
        float r=length(localPos.xz),a=atan(localPos.x,localPos.z);
        float fringe=smoothstep(2.94,3.8,r);
        float flute=.5+.5*cos(a*86.+sin(13.*a)*3.2);
        float veining=.5+.5*sin(r*4.+cos(a*13.)*.36);
        vec3 c=mix(vec3(.35,.38,1.18),vec3(.46,.22,.71),veining*.62);
        c=mix(c,vec3(.93,.22,.125),smoothstep(2.15,2.4,r)*(1.-smoothstep(2.48,2.74,r)));
        c*=mix(1.,.51+flute*flute*.79,fringe);
        c+=vec3(.38,.47,.59)*smoothstep(3.54,3.83,r);
        vec3 core=vec3(1.63,2.41,3.17)*(1.12-.46*smoothstep(.12,1.46,r));
        c=mix(core,c,smoothstep(1.24,1.31,r));
        vec3 prism=.5+.5*cos(vec3(.1,2.1,4.1)+r*7.+1.8*cos(9.*a+turn)+turn);
        c=mix(c,prism*1.41,.2*radiance)*(.56+.42*radiance);
        gl_FragColor=vec4(c,1.);
      }`
  })
  const y=12.35
  casting(w,'Petals',glass,0,y-.82,z).castShadow=false
  const brass=w.mat('#bb8748','metal',.34)
  for(let i=0;i<24;i++){
    const a=pi*i/12
    w.tube(brass,[[1.17,-.12],[2.1,-.217],[2.95,-.395],[3.46,-.543],[3.8,-.84]].map(([r,h])=>[Math.sin(a)*r,y+h,z+Math.cos(a)*r]),.033,9).castShadow=false
  }
  shaft(w,[0,12,z],[0,-.8,z],1.29,3.98,'#738eff',light,'#ffd182')
  dust(w,[0,6,z],[12,12,13],'#ffe4a0',820,.17,sparks,.57,true)
  ring(w,brass,0,y-.82,z,3.8,.081)
  ring(w,flat(w,'#bdb7fc',1.31),0,y-.862,z,3.74,.026)
  ring(w,brass,0,y-.12,z,1.27,.049)
  ring(w,brass,0,y-.22,z,2.1,.035)
  ring(w,brass,0,y-.38,z,2.69,.035)
  w.glow('#95a8ff',0,y-.58,z,8,.35)
  if(middle){
    pool(w,'#798bff',0,.055,z,10,10,.91)
    pool(w,'#99cbff',0,.031,z,5,5,.3)
    w.point('#769cff',0,5,z,167,17)
  } else {
    pool(w,'#accaff',0,.055,z,6,6,.45)
  }
}

function coffer(w:World){
  const lining=w.mat('#262337','metal',.093)
  const edge=w.mat('#513435','metal',.1)
  for(const s of sides){
    for(const x of [4.23,7.36,9.21]){
      w.box(lining,x*s,12.24,0,.187,.42,72).castShadow=false
      w.box(edge,x*s,12.04,0,.05,.023,72).castShadow=false
    }
    for(let i=-1;i<10;i++){
      const z=29-i*7
      w.box(lining,s*10.36,12.27,z,12.35,.27,.15).castShadow=false
      for(const t of sides){
        w.box('#221d2a',s*10.36,12.35,z+t*3.48,12.35,.15,.077).castShadow=false
      }
    }
  }
  for(const z of [-27,-18,-7,5,15,29]){
    const crown=w.arch(lining,0,10.72,z,17.63,9.01,.22,.31)
    // Fit only the arc, with its spring terminating atop the upper balcony.
    crown.scale.y=.15
    crown.castShadow=false
  }
}

function escalator(w:World,s:number){
  const x=s*6.37, base=-14, rise=5.2, run=13
  const side=w.mat('#443857','metal',.12)
  const steps=w.mat('#524e69','metal',.11)
  for(const t of sides){
    const edge=x+t*1.52
    w.solid(edge,-20.5,.16,run)
    const tilt=-Math.atan2(rise,run)
    const len=Math.hypot(run,rise)
    const panel=w.box(side,edge,rise*.5+.28,-20.5,.16,1.44,len)
    panel.rotation.x=-tilt
    w.box(flat(w,'#fff6d8',1.41),edge,rise*.5+.88,-20.5,.26,.092,len).rotation.x=-tilt
    w.box('#271929',edge,rise*.5+1,-20.5,.23,.09,len).rotation.x=-tilt
    w.cyl(side,edge,.43,base,.12,.12,.9)
    w.cyl(side,edge,5.66,-27,.12,.12,.96)
    const glint=w.box(flat(w,'#f8ead8',1.65),edge,0,0,.26,.064,.23)
    glint.rotation.x=-tilt
    glint.userData.live=true
    glint.castShadow=false
    w.tick(time=>{
      const along=(time*beltSpeed/run)%1
      const u=s===1?along:1-along
      glint.position.set(edge,1.05+rise*u,base-run*u)
    })
  }
  // Each chain has one extra link at either end. The links level out
  // under the comb plates before their matrices wrap to the other end.
  const count=36,pitch=run/count,links=count+2
  const matrix=new T.Matrix4()
  const treads=new T.InstancedMesh(new T.BoxGeometry(2.94,.18,pitch-.004),steps,links)
  const edge=new T.InstancedMesh(new T.BoxGeometry(2.91,.019,.035),w.mat('#efc883','metal',.34),links)
  const light=new T.InstancedMesh(new T.BoxGeometry(2.72,.026,.008),flat(w,'#d7c5e1',.76),links)
  for(const band of [treads,edge,light]){
    band.instanceMatrix.setUsage(T.DynamicDrawUsage)
    band.frustumCulled=false
    w.scene.add(band)
  }
  const link=(time:number)=>{
    const phase=T.MathUtils.euclideanModulo(s*time*beltSpeed,pitch)
    for(let i=0;i<links;i++){
      const along=(i-1)*pitch+phase
      const z=base-along,y=T.MathUtils.clamp((along+pitch*.5)/run,0,1)*rise
      treads.setMatrixAt(i,matrix.makeTranslation(x,y-.09,z))
      edge.setMatrixAt(i,matrix.makeTranslation(x,y-.005,z+pitch*.41))
      light.setMatrixAt(i,matrix.makeTranslation(x,y-.039,z+pitch*.5))
    }
    for(const band of [treads,edge,light])band.instanceMatrix.needsUpdate=true
  }
  link(0);w.tick(link)
  for(const end of [0,1]){
    const z=base-end*run+(end?-1:1)*.38
    w.box(steps,x,end*rise+.008,z,3,.018,.77)
    for(let i=-20;i<=20;i++)w.box(side,x+i*.069,end*rise+.021,z,.024,.009,.74)
  }
  // Solid undercarriage. Only the raised landing can enter from the back.
  w.solid(x,-27,3,.14,-100,4.9)
  const triangle=new T.Shape()
  triangle.moveTo(0,0);triangle.lineTo(run,rise);triangle.lineTo(run,0);triangle.closePath()
  w.mesh(new T.ExtrudeGeometry(triangle,{depth:3,bevelEnabled:false}),side,x-1.5,0,base).rotation.y=pi/2
}

export function mall(w:World){
  room(w,16.5,36,12.4,'#573836',w.mat('#70677c','terrazzo'),'#08070c')
  coffer(w)
  w.tick(()=>w.witness.value=0)
  for(const s of sides)for(const z of [8,20])awakening(w,s*3.1,z)
  const night=flat(w,'#282854',.59)
  for(const s of sides){
    for(let i=-4;i<=4;i++){
      const z=6*i
      w.box(night,5.75*s,12.325,z,2.67,.04,5.66).castShadow=false
      for(const d of sides){
        w.box('#684c47',5.75*s,12.16,z+2.89*d,3.05,.41,.19).castShadow=false
        w.box('#ad885a',(5.75+d*1.34)*s,12.23,z,.09,.19,5.72).castShadow=false
      }
    }
    dust(w,[5.75*s,12.29,0],[2.52,.04,52],'#cdcaff',476,.0003,{value:1.55},0,true)
  }
  w.light('#cce5ff','#b98b80',.89,'#ffecb6',1.86,[-12,14,9])
  w.fog('#1b1024',26,99)
  w.start=[0,1.67,18.96];w.look=[0,3.79,-2];w.fov=58
  w.path=[w.start,[1.15,1.78,11],[2,1.65,5],[.4,1.77,-4],[-1.3,1.82,-13],[-.6,1.71,-23],[0,1.67,-34]]
  w.gaze=[[0,3.96,-2],[0,4.6,-6],[-4.8,4.1,-7],[-2,5.2,-17],[.8,3,-23],[0,2.6,-31],[0,2,-40]]
  w.gate('terrace',-8,0,34,'#f6a488',3.6,4.14,pi)
  w.gate(w.prev,8,0,34,'#f78a49',3.6,4.14,pi)
  w.gate('cloud',0,0,34,'#c89ae4',4,4.2,pi)
  w.gate(w.next,0,0,-34,'#ffa677',4,4.2)
  w.gate('spires',8,0,-34,'#f77d55',3.6,4.1)
  w.gate('arcade',-8,0,-34,'#bf95fc',3.6,4.1)
  w.gate(w.links[2],0,5.2,-34,'#85deb9',4.5,5.6)
  w.floor=(x,z)=>{
    const ax=Math.abs(x)
    if(z<=-14 && z>=-27 && ax>=4.85 && ax<=7.89)return (-14-z)*.4
    if(w.camera.position.y>4.5 && (ax>9 || Math.abs(z)>=27))return 5.2
    return 0
  }
  // Beneath the terrazzo, four independent pools of amber light breathe
  // with the visitor's weight. A single bounce lamp follows the warmest one.
  const discs:{x:number,z:number,heat:{value:number}}[]=[]
  const amber=w.point('#ff8943',0,.54,0,0,5.75)
  w.tick((_,dt)=>{
    const visitor=w.camera.position
    let loudest=0
    for(const {x,z,heat} of discs){
      const edge=Math.hypot(visitor.x-x,visitor.z-z)
      const foot=(1-T.MathUtils.smoothstep(edge,2.1,2.6))*(1-T.MathUtils.smoothstep(visitor.y,1.72,2.29))
      heat.value=T.MathUtils.damp(heat.value,foot,foot>heat.value?3.5:2.1,dt)
      if(heat.value>loudest){
        loudest=heat.value
        amber.position.set(x,.54,z)
      }
    }
    amber.intensity=loudest*5.63
    w.rides.choir=.55*loudest+.45*w.witness.value
  })
  for(const s of sides){
    const x=s*9
    escalator(w,s)
    balcony(w,s)
    w.box('#b58d83',s*12.75,4.94,0,7.5,.52,54)
    w.box(w.mat('#c86a35','plaster',.33),0,4.75,s*31.5,33,.9,9)
    w.box('#39223c',x,5.2,0,.44,.07,54)
    w.box('#564153',s*13,5.215,0,2.21,.026,54)

    w.solid(x,0,.25,54,4.98)
    rail(w,[0,5.2,-27],[s*4.85,5.2,-27]); w.solid(s*2.425,-27,4.85,.16,4.95)
    rail(w,[s*7.89,5.2,-27],[x,5.2,-27]);w.solid(s*8.46,-27,1.14,.16,4.95)
    rail(w,[0,5.2,27],[x,5.2,27]);w.solid(s*4.5,27,9,.16,4.95)
    w.gate(w.links[s===1?1:0],s*15.25,0,0,s===1?'#87c6ff':'#e59798',3.3,4,-s*pi/2)
    for(let i=0;i<9;i++){
      const z=6*(i-4)
      w.arch('#e2d2c2',x,5.2,z,5.37,6.74,.34,.65,pi/2)
      w.arch('#8b5855',x+s*.21,5.2,z,5.07,6.55,.17,.4,pi/2)
      w.box('#e2d2c2',x,11.98,z,.65,.84,6)
      const upper=flat(w,i%2===0?'#40263a':'#362a3b',.48)
      w.arch('#a17870',s*16.27,5.2,z,3.8,5.85,.21,.23,pi/2)
      if(i%2===1)cabinet(w,s,z,(i-1)/2+(s===1?4:0),true)
      pane(w,upper,16.3*s,5.2,z,3.8,5.85,-s*pi/2)
      if(i!==4)cabinet(w,s,z,(i<4?i:i-1)+(s===1?0:4),false)
      for(const j of sides) w.cyl(flat(w,'#fff4cb',1.7),s*11.4,4.64,z+j*1.25,.148,.148,.06,16)
      if(i%3===0)pot(w,x-s*1.22,0,z,1.1)
    }
    for(let i=0;i<=9;i++){
      w.solid(x,-27+i*6,.87,.82,0,5)
      shade(w,x,.028,-27+i*6,1.13,.77)
    }
    for(let i=0;i<2;i++){
      w.cyl('#eed8bb',s*(4.5+7*i),2.13,31,.56,.58,4.26)
      w.round(s*(4.5+7*i),31,.59,0,4.3)
      pot(w,s*(4.5+6*i),0,-31,1.25)
    }
    witnesses(w,s)
    const pilgrim=w.figure(s*3,0,-26,robes[3+s],s*.8)
    w.tick(()=>pilgrim.rotation.y=s*(.8-.96*w.witness.value))
    for(const z of [8,20]){
      w.cyl('#372736',s*3.1,-.002,z,2.66,2.66,.008,96)
      ring(w,w.mat('#d99e58','metal',.24),s*3.1,.001,z,2.55,.026)
      w.cyl(w.mat('#ff681c','terrazzo',.67),s*3.1,.001,z,2.52,2.52,.009,96)
      pool(w,'#ff7b32',s*3.1,.013,z,5,5,.19)
      const heat={value:0}
      discs.push({x:s*3.1,z,heat})
      const diffuse=new T.ShaderMaterial({
        uniforms:{heat,tm:w.u.tm},transparent:true,blending:T.AdditiveBlending,depthWrite:false,
        vertexShader:`
          varying vec2 v;
          void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
        `,
        fragmentShader:`
          varying vec2 v;uniform float heat,tm;
          void main(){
            float r=length(v)*1.57;
            float disk=1.-smoothstep(.97,1.,r);
            float scatter=1.-smoothstep(.84,1.57,r);
            float pulse=.95+.05*sin(2.4*tm);
            gl_FragColor=vec4(1.,.254,.046,(.49*disk+.26*scatter)*pulse*heat);
          }`
      })
      const halo=w.mesh(new T.PlaneGeometry(7.91,7.91),diffuse,s*3.1,.022,z)
      halo.rotation.x=-pi/2
      w.tick(()=>{halo.visible=heat.value>.001})
    }
    w.sound('hum',s*6,2.6,-20,.67)
  }
  for(const z of [-12.6,-1.6])iris(w,z,z===-1.6)
  for(let z=-30;z<=30;z+=3)for(const x of [-7,-5,5,7]){
    w.cyl(flat(w,'#ffefe9',1.3),x,12.32,z,.049,.062,.07,8)
  }
  w.point('#ffd579',-5,3.2,12,35,12)
  w.point('#93c7ff',5,4.2,12,49,12)
  w.point('#a6aeff',0,5.3,-24,79,19)
  w.sound('hum',0,9,-6,.62)
}

export function arcade(w:World){
  room(w,11,26,12.5,'#40293d',w.mat('#54518b','mirror'))
  w.light('#cdc3eb','#d09c98',.92,'#fcd2be',1.48,[5,9,4])
  w.fog('#1f1830',19,65)
  w.start=[0,1.67,8]; w.look=[0,3.8,-7]; w.fov=65
  w.path=[w.start,[1.25,1.9,4],[1.8,1.92,-2],[.25,1.67,-9],[0,2.7,-13.7],[.25,4.6,-18],[0,4.67,-24]]
  w.gate('mall',-9.5,0,-1,'#e39988',3,4,pi/2)
  w.gate(w.prev,0,0,24,'#fb914e',4,5,pi)
  w.gate(w.next,0,3,-24,'#c7fcac',3.7,5.7)
  w.gate(w.links[0],9.5,0,-1,'#e1bcfe',3,4,-pi/2)
  w.sound('hum',0,8,2,.56)
  w.floor=(_,z)=>Math.min(3,Math.max(0,(-z-11)*.4))
  // Barrel-vaulted dichroic glass. A change of column shifts the band by one panel.
  const glass=['#9070ed','#ceb3ef','#f35b71','#f79b39','#bde667','#82efb6','#76c5f6','#8c81ee']
  const xy=(u:number):[number,number]=>[6*Math.sin(u),6.55+3.83*Math.cos(u)]
  const glassMaterial=glass.map(c=>new T.ShaderMaterial({
    uniforms:{tint:{value:new T.Color(c)},pulse:w.resonance.pulse,tm:w.u.tm},
    vertexShader:`varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 q;uniform vec3 tint;uniform float pulse,tm;
      void main(){
        vec2 st=q*2.-1.;float r=length(st);
        float lead=1.-smoothstep(.018,.049,abs(abs(st.x)+abs(st.y)-.91));
        float marble=.11*sin(23.*st.y+sin(st.x*14.+tm*.16)*2.+sin(st.y*13.));
        vec3 col=tint*(1.32-.28*r+marble+.41*pulse)+vec3(.17,.13,.09)*exp(-r*4.);
        gl_FragColor=vec4(mix(col,vec3(.09,.044,.025),lead*.69),1.);
      }`
  }))
  const panes=glass.map(()=>[] as T.BufferGeometry[])
  const brass=w.mat('#8d5739','metal',.26)
  for(let j=0;j<=6;j++){
    const z=12-j*4
    w.tube(brass,Array.from({length:25},(_,k)=>[...xy(pi*(k/24-.5)),z] as [number,number,number]),.104,36)
    const s=j%2?1:-1
    shaft(w,[s*3.1,9.73,z],[-s*2,-.45,z-1],.57,2.4,glass[j],activity(w,.25))
    pool(w,glass[j],-s*2,.036,z-1,4,2.7,.45)
  }
  dust(w,[0,4,0],[12,8,24],'#ffb895',960)
  for(let i=0;i<18;i++){
    const a=pi*(i/18-.5), b=pi*((i+1)/18-.5)
    const [xa,ya]=xy(a), [xb,yb]=xy(b)
    w.box('#241a30',xa,ya,0,.085,.097,26).castShadow=false
    for(let j=0;j<26;j++){
      const c=glass[Math.floor((i*.33+j*.144+.64*Math.cos(j*.39)+8))%8]
      const pane=new T.PlaneGeometry(Math.hypot(xa-xb,ya-yb)-.035,.952).rotateX(pi/2)
      panes[glass.indexOf(c)].push(pane.rotateZ(Math.atan2(yb-ya,xb-xa)).translate((xa+xb)/2,(ya+yb)/2,12.5-j))
    }
  }
  panes.forEach((g,i)=>{w.mesh(mergeGeometries(g),glassMaterial[i]).castShadow=false})
  for(const s of sides){
    const x=s*6
    w.box('#b35c28',x,4.97,1,.29,1.02,26)
    rail(w,[x,5.48,-12],[x,5.48,14],.73,'#d7bf98')
    w.box('#bb7e6a',s*8.5,4.79,1,5,.43,26)
    w.box('#8a3820',6.9*s,.006,7.5,8.15,.011,37)
    w.box('#f3b594',2.92*s,.015,7.5,.04,.021,37)
    for(let j=0;j<6;j++){
      const z=11.5-4*j
      pillar(w,x,0,z,.47,4.59)
      shade(w,x,.033,z,1.79,.67,.26*s)
      if(j!==3)w.arch(brass,s*10.54,0,z,3.35,4.34,.16,.51,pi/2)
      w.box(flat(w,'#ffa856',1.22),s*10.63,.19,z,.17,.061,3.92)
      w.round(x,z,.45)
      const c=glass[(j+(s===1?2:4))%8]
      if(!(s===1 && j===3)){
        for(const a of sides) pane(w,flat(w,c,.95),s*10.86,.74,z+a*.9,1.09,2.71,-s*pi/2)
        pool(w,c,8*s,.036,z,6,3,.54)
      }
    }
    pot(w,4.77*s,0,2.6,.93)
    w.figure(4*s,0,-8,robes[s+2],s*pi/2)
    for(const z of [16,21]){
      w.cyl('#b3969d',s*5,2.61,z+2.5,.35,.37,5.22)
      w.round(s*5,z+2.5,.36)
      lamp(w,s*3.8,8,z,.85,'#ffc079')
      w.cyl(brass,s*3.8,10.7,z,.029,.029,3.57)
      w.box('#c2a3ae',s*8,5.34,z,6,.45,5)
      w.arch('#a88685',s*5,0,z,4.35,5.18,.32,.6,pi/2)
      for(const t of sides) w.solid(s*5,z+t*2.32,.7,.42)
      pane(w,flat(w,'#624866',.33),s*10.91,0,z,3.6,4.35,-s*pi/2)
      pool(w,'#e0ab7c',s*6,.024,z,3.24,2.5,.25)
      rail(w,[s*5,5.57,z-2.5],[s*5,5.57,z+2.5])
    }
    for(let i=0;i<4;i++){
      const z=-13-i*3.6
      const x=s*(4.42-i*.57)
      w.arch('#b392a4',x,0,z,2.85,6.1+i*.7,.32,.5,pi/2)
      w.solid(x,z,.7,3.7)
    }
  }
  for(const z of [16,21]){
    lamp(w,0,9.6,z,2.46,'#ff9357')
    w.cyl(brass,0,11.44,z,.084,.084,2.12)
    w.beam('#cefcc6',0,4.67,z,.05,.79,9.34,.28)
    w.cyl('#231b32',0,.018,z,1.25,1.25,.036,48)
    pool(w,'#a5e5e9',0,.04,z,2.7,2.7,.58)
  }
  for(let i=0;i<15;i++){
    const z=-11.25-i*.5
    w.box('#67465f',0,i*.1+.1,z,22,.2*(i+1),.501)
    w.box(flat(w,'#efdaff',1.22),0,i*.2+.18,z+.25,8-i*.28,.055,.061)
  }
  w.box('#a78da2',0,1.5,-22.25,22,3,7.5)
  for(const s of sides)w.cyl('#693c49',s*4.25,7.14,-14,0,1.7,2.58,8)
  for(let i=0;i<4;i++)w.arch(['#5f4964','#443251','#383756','#7e7592'][i],0,0,-12-i*3.6,10.8-i*1.52,10.98-i*.69,1.15,.85)
  for(const [x,z,c] of [[-4,-3,'#ff8681'],[2,3,'#a2bcff'],[0,-10,'#b3ff96'],[0,-20,'#bcffcc']] as const){
    w.point(c,x,6.2,z,78,13);pool(w,c,x,.04,z,7,9,.33)
  }
  lamp(w,0,7.77,-9.41,1.02,'#ffbe7a')
  w.cyl(brass,0,9.59,-9.41,.039,.039,1.63)
  w.beam('#bcf7a3',.25,5.2,-6,1.35,3.2,10,.27)
}
