import * as T from 'three'
import {beltSpeed} from '../rides'
import type {World} from '../world'
import {pi, sides, robes, room, pool, pane, ring, pot, rail, flat, shade} from './interiorForms'
import {kit,gilt,travertine,finish,brassTone,motes,lightCone,causticPanel,starGlass} from '../materials/crown'
import {shaft} from '../materials/hallLight'
import {stainedVault,alabaster,spectralCaustic,graze,grazePlane} from './privateCrown'
import {atrium,architecture,skyCeiling,shaftOfLight,vitrines,pilgrims,harmonicDiscs,arrivalBreath} from './mallCrown'
import {choirSweep} from './crownMoments'
import {constellations,convergenceFloor,balconyWitness} from './mallMemory'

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
  // Its back faces the three rear gates: a blind window with a sill and
  // one small lamp, like the vitrines along the walls, instead of a slab.
  w.arch('#d4b8aa',x,1.12,-27.06,1.7,2.75,.15,.2)
  pane(w,flat(w,'#43356f',.9),x,1.12,-27.012,1.7,2.75,pi)
  w.box(w.mat('#c49a5c','metal',.3),x,1.07,-27.1,2.2,.1,.3)
  w.cyl(flat(w,'#fff4cb',1.7),x,2.95,-27.03,.1,.1,.05,16).rotation.x=pi/2
  w.glow('#b9a8ff',x,2.95,-27.2,1.4,.18)
}

export function mall(w:World){
  // The Grand Nexus. The film's two-storey atrium, its orange mezzanine,
  // twin floor discs and stacked oculi, rebuilt around the Crown castings.
  room(w,16.5,36,12.4,'#573836',w.mat('#70677c','terrazzo'),'')
  const nightX=starGlass(w,'#141a44','x'),nightZ=starGlass(w,'#141a44','z')
  const feel=atrium()
  const vault=skyCeiling(w,feel)
  constellations(w,feel,vault.lids,vault.y)
  architecture(w)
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
    w.rides.choir=loudest
  })
  for(const s of sides){
    const x=s*9
    escalator(w,s)
    w.box('#b58d83',s*12.75,4.94,0,7.5,.52,54)
    w.box(w.mat('#c86a35','plaster',.33),0,4.75,s*31.5,33,.9,9)
    w.box('#39223c',x,5.2,0,.44,.07,54)
    // A wine runner with brass edging along each upper gallery.
    w.box(w.mat('#7b2f45','cloth'),s*12.2,5.215,0,2.5,.026,54)
    for(const t of sides)w.box(w.mat('#c49a5c','metal',.3),s*12.2+t*1.29,5.222,0,.05,.02,54).castShadow=false
    w.solid(x,0,.25,54,4.98)
    w.solid(s*2.425,-27,4.85,.16,4.95)
    w.solid(s*8.46,-27,1.14,.16,4.95)
    w.solid(s*4.5,27,9,.16,4.95)
    w.gate(w.links[s===1?1:0],s*15.25,0,0,s===1?'#87c6ff':'#e59798',3.3,4,-s*pi/2)
    for(let i=0;i<9;i++){
      const z=6*(i-4)
      w.arch('#e2d2c2',x,5.2,z,5.37,6.74,.34,.65,pi/2)
      w.arch('#8b5855',x+s*.21,5.2,z,5.07,6.55,.17,.4,pi/2)
      w.box('#d4b8aa',x,4,z,.66,.27,6)
      w.box('#e2d2c2',x,11.98,z,.65,.84,6)
      w.arch('#a17870',s*16.27,5.2,z,3.8,5.85,.21,.23,pi/2)
      pane(w,nightX,16.3*s,5.2,z,3.8,5.85,-s*pi/2)
      for(const j of sides) w.cyl(flat(w,'#fff4cb',1.7),s*11.4,4.64,z+j*1.25,.148,.148,.06,16)
      if(i%3===0)pot(w,x-s*1.22,0,z,1.1)
    }
    for(let i=0;i<=9;i++){
      w.solid(x,-27+i*6,.87,.82,0,5)
      shade(w,x,.028,-27+i*6,1.13,.77)
    }
    for(let i=0;i<2;i++){
      w.round(s*(4.5+7*i),31,.59,0,4.3)
      pot(w,s*(4.5+6*i),0,-31,1.25)
    }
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
  for(const z of [-20,8,22]){
    w.beam('#8996ff',0,5.87,z,1.35,1.58,11.77,.12)
    pool(w,'#accaff',0,.055,z,6,6,.45)
  }
  // The gallery runners turn the corners and cross both end decks, so the
  // upper floor reads as one circuit instead of two bare slabs; on the rear
  // deck a spur leads from the escalator heads to the gate.
  const runner=w.mat('#7b2f45','cloth'),edging=w.mat('#c49a5c','metal',.3)
  const strip=(x:number,z:number,width:number,depth:number)=>{w.box(edging,x,5.222,z,width,.02,depth).castShadow=false}
  for(const e of sides){
    w.box(runner,0,5.215,e*30.35,26.9,.026,2.5)
    for(const s of sides){
      w.box(runner,s*12.2,5.215,e*28.05,2.5,.026,2.1)
      strip(s*13.49,e*29.32,.05,4.69)
      strip(s*10.91,e*28.03,.05,2.11)
      if(e<0)strip(s*7.39,-31.64,12.25,.05)
    }
    strip(0,e*29.06,21.87,.05)
    if(e>0)strip(0,31.64,27.03,.05)
  }
  w.box(runner,0,5.215,-32.75,2.5,.026,2.3)
  for(const s of sides)strip(s*1.29,-32.77,.05,2.31)
  // The end walls carry the galleries' blind arches round the corners.
  for(const e of sides)for(const x of [-12,-6,0,6,12]){
    if(e<0&&x===0)continue
    w.arch('#a17870',x,5.2,e*35.77,3.8,5.85,.21,.23)
    // The blind arches of the upper level are night windows: this mall is in the sky.
    pane(w,nightZ,x,5.2,e*35.8,3.8,5.85,e>0?pi:0)
  }
  for(const z of [-27,-13,1,15,29]){
    // Shallow ribs spring from the upper arcade across the nave.
    const rib=w.arch(w.mat('#262337','metal',.093),0,10.72,z,17.63,9.01,.22,.31)
    rib.scale.y=.15;rib.castShadow=false
  }
  shaftOfLight(w,feel)
  vitrines(w,feel)
  const witness={amount:0,x:0,z:8,hold:0}
  pilgrims(w,witness)
  balconyWitness(w)
  harmonicDiscs(w,feel,discs,witness)
  convergenceFloor(w,feel)
  w.scene.userData.atrium=feel
  arrivalBreath(w,feel)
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
  // Barrel-vaulted dichroic glass, leaded, lit from behind and framed by
  // cast brass ribs. A change of column shifts the band by one pane.
  const glass=['#9070ed','#ceb3ef','#f35b71','#f79b39','#bde667','#82efb6','#76c5f6','#8c81ee']
  const xy=(u:number):[number,number]=>[6*Math.sin(u),6.55+3.83*Math.cos(u)]
  stainedVault(w,glass,xy,13,-13)
  // Levitation stays inside the glass: the barrel is lower than the hall's slab.
  // The end halls keep the nave's headroom, and stay under their lanterns:
  // any higher and a levitating visitor looks down on the gallery slab and
  // the outside of the glass.
  w.ceiling=(x,z)=>Math.min(Math.abs(z)<13.6?99:8.4,6.55+3.83*Math.sqrt(Math.max(0,1-(x/6)**2))-.45)
  choirSweep(w,xy)
  const brass=gilt(w),stone=travertine(w)
  const ribs=kit(w,'VaultRib',brass,14,false)
  for(let k=0;k<14;k++)ribs(0,0,13-2*k,k%2?'#6d4c33':'#8a6038')
  for(let i=0;i<=18;i+=3){
    const [x,y]=xy(pi*(i/18-.5))
    w.box(w.mat('#4a3428','metal',.12),x*.985,y-.03,0,.07,.07,26).castShadow=false
  }
  const columns=kit(w,'ArcadeColumn',stone,16),collars=kit(w,'ArcadeColumnBrass',brass,16)
  const bays=kit(w,'BlindArch',finish(w,'arcade wall',{rough:.8,glow:.07}),18,false)
  const ember=graze(w,'#ff9c58',.36),light=spectralCaustic(w,.5,.045,false)
  for(const s of sides){
    const x=s*6
    w.box('#b35c28',x,4.97,1,.29,1.02,26)
    rail(w,[x,5.48,-12],[x,5.48,14],.73,'#d7bf98')
    w.box('#bb7e6a',s*8.5,4.79,1,5,.43,26)
    // The gallery soffit over each aisle: a beam from every column to the
    // wall, and between the beams one small lamp let into the plaster.
    for(let j=0;j<6;j++){
      const z=11.5-4*j
      w.box('#96502c',s*8.45,4.5,z,4.7,.15,.3).castShadow=false
      w.box('#d7a56a',s*8.45,4.42,z,4.7,.02,.06).castShadow=false
      w.cyl('#5a3322',s*8.3,4.565,z+2,.2,.2,.03,24).castShadow=false
      w.cyl(flat(w,'#ffdcae',1.5),s*8.3,4.552,z+2,.12,.12,.02,20).castShadow=false
    }
    w.box('#8a3820',6.9*s,.006,7.5,8.15,.011,37)
    w.box('#f3b594',2.92*s,.015,7.5,.04,.021,37)
    // The dark side walls step back into blind arches; a concealed strip
    // washes their feet in ember light.
    // This wall lines the stair only: carried on past z −18.5 it buried the
    // lower half of the stairhead's blind arch and its jewel light.
    w.box('#3a2437',s*10.78,2.3,-14.5,.44,4.6,8).castShadow=false
    grazePlane(w,ember,s*10.53,.22,1.5,24,1.15,-s*pi/2)
    pool(w,'#ff9858',s*9.9,.034,1.5,.95,12.5,.3)
    for(let j=0;j<6;j++){
      const z=11.5-4*j
      columns(x,0,z,'#efe2d2');collars(x,0,z,brassTone)
      shade(w,x,.033,z,1.79,.67,.26*s)
      w.round(x,z,.45)
      const wrap=w.mesh(new T.CylinderGeometry(.325,.335,4.4,24,1,true),light,x,2.3,z)
      wrap.castShadow=false
      const c=glass[(j+(s===1?2:4))%8]
      if(j===3){
        w.box('#3a2437',s*10.78,2.3,z,.44,4.6,4).castShadow=false
        continue
      }
      bays(s*10.56,0,z,'#96627c',-s*pi/2)
      // A jewel light keeps each bay's colour at the heart of its niche.
      pane(w,flat(w,c,1.05),s*10.965,.62,z,.62,3.1,-s*pi/2)
      w.arch(w.mat('#5a4030','metal',.1),s*10.95,.62,z,.62,3.1,.05,.05,-s*pi/2).castShadow=false
      w.glow(c,s*10.8,2.3,z,3.4,.2)
      pool(w,c,8*s,.036,z,6,3,.54)
    }
    pot(w,4.77*s,0,2.6,.93)
    w.figure(4*s,0,-8,robes[s+2],s*pi/2)
    for(const z of [16,21]){
      // The rear bays under the galleries carry the same order as the
      // nave: fluted columns with brass collars, blind arches, a jewel light.
      columns(s*5,0,z+2.5,'#e6d6cb',0,[.84,1.15,.84]);collars(s*5,0,z+2.5,brassTone,0,[.84,1.15,.84])
      w.round(s*5,z+2.5,.42)
      w.box('#c2a3ae',s*8,5.34,z,6,.45,5)
      w.arch('#a88685',s*5,0,z,4.35,5.18,.32,.6,pi/2)
      for(const t of sides) w.solid(s*5,z+t*2.32,.7,.42)
      const c=glass[z===16?(s===1?0:7):(s===1?1:6)]
      bays(s*10.56,0,z,'#8a5c78',-s*pi/2)
      pane(w,flat(w,c,.95),s*10.965,.62,z,.62,3.1,-s*pi/2)
      w.arch(w.mat('#5a4030','metal',.1),s*10.95,.62,z,.62,3.1,.05,.05,-s*pi/2).castShadow=false
      w.glow(c,s*10.8,2.3,z,3.2,.16)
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
  // Alabaster-and-brass pendants in the rear bays: two great globes on the
  // axis, four lesser ones over the side galleries.
  const lamp={value:.8}
  const globes=kit(w,'PendantGlobe',alabaster(w,'#ffb877',lamp),6,false),cages=kit(w,'PendantBrass',brass,6,false)
  const hang=(x:number,y:number,z:number,scale:number)=>{
    globes(x,y,z,'#ffffff',0,scale);cages(x,y,z,'#c08a4c',0,scale)
    w.cyl(w.mat('#6d4c33','metal',.1),x,(y+12.4)/2,z,.03*scale,.03*scale,12.4-y,8).castShadow=false
    w.glow('#ff9d55',x,y-.75*scale,z,scale*3.6,.34)
  }
  for(const z of [16,21]){
    hang(0,12.4,z,3.1)
    for(const s of sides)hang(s*3.8,10.1,z,1.25)
    lightCone(w,0,z,8.2,0,1.1,2.5,'#ffb877','#ffd9b0',.2)
    w.cyl('#231b32',0,.018,z,1.25,1.25,.036,48)
    ring(w,w.mat('#c08a4c','metal',.2),0,.03,z,1.25,.022)
    pool(w,'#ffc38a',0,.04,z,2.9,2.9,.6)
  }
  w.point('#ffb070',0,7,18.5,46,13)
  for(let i=0;i<15;i++){
    const z=-11.25-i*.5
    w.box('#67465f',0,i*.1+.1,z,22,.2*(i+1),.501)
    w.box(flat(w,'#efdaff',1.22),0,i*.2+.18,z+.25,8-i*.28,.055,.061)
    // Under the galleries the same nosing runs on in ember, out to the walls.
    for(const s of sides){
      const inner=4.55-i*.14
      w.box(flat(w,'#ff9858',.62),s*(inner+10.5)/2,i*.2+.18,z+.25,10.5-inner,.03,.045).castShadow=false
    }
  }
  // The stairhead: tiled landing, the nave's runner carried up to the
  // far arch, and a jewel-lit blind arch closing each flank.
  w.box(w.mat('#7d6a88','tile'),0,1.5,-22.25,22,3,7.5)
  w.box('#8a3820',0,3.006,-22.2,3.5,.011,7.2).castShadow=false
  for(const s of sides){
    w.box('#f3b594',s*1.79,3.012,-22.2,.04,.02,7.2).castShadow=false
    bays(s*10.56,3,-21.6,'#96627c',-s*pi/2)
    const c=glass[s===1?5:3]
    pane(w,flat(w,c,1.05),s*10.965,3.62,-21.6,.62,3.1,-s*pi/2)
    w.arch(w.mat('#5a4030','metal',.1),s*10.95,3.62,-21.6,.62,3.1,.05,.05,-s*pi/2).castShadow=false
    w.glow(c,s*10.8,5.3,-21.6,3.4,.2)
  }
  for(const s of sides)w.cyl('#693c49',s*4.25,7.14,-14,0,1.7,2.58,8)
  for(let i=0;i<4;i++){
    w.arch(['#5f4964','#443251','#383756','#7e7592'][i],0,0,-12-i*3.6,10.8-i*1.52,10.98-i*.69,1.15,.85)
    // The legs of each great arch stand in the side aisles and are solid.
    for(const s of sides)w.solid(s*(5.975-i*.76),-12-i*3.6,1.15,.85)
  }
  for(const [x,z,c] of [[-4,-3,'#ff8681'],[2,3,'#a2bcff'],[0,-10,'#b3ff96'],[0,-20,'#bcffcc']] as const){
    // The last lamp hangs low over the landing: keep the stairhead from bleaching.
    w.point(c,x,6.2,z,z===-20?46:78,13);pool(w,c,x,.04,z,7,9,.33)
  }
  // Spectral shafts fall from the vault and wander; their colours pool as
  // moving caustics on the mirrored marble and climb the fluted piers.
  causticPanel(w,spectralCaustic(w,.6,.03),0,.045,1,11.6,26,0,-pi/2)
  const motion={value:1}
  const shafts=[[-2.6,9,'#ff8f9a',-1],[2.9,5,'#ffc27a',1],[-3.1,1,'#c8f08a',-1],[2.4,-3,'#8fe6d2',1],[-2.2,-7,'#9ec4ff',-1],[1.6,11.5,'#c3a4ff',1]] as const
  const rays=shafts.map(([x,z,c,s],i)=>{
    const [vx,vy]=xy(x/6*.9)
    const m=shaft(w,[vx,vy-.2,z],[vx-s*2.6,0,z+1.4],1.25,c,.62,motion)
    m.castShadow=false
    return {m,phase:i*1.7,home:m.position.clone()}
  })
  w.tick(t=>{
    motion.value=1+1.5*w.resonance.bloom.value
    lamp.value=.8+.06*Math.sin(t*.7)
    for(const {m,phase,home} of rays){
      m.position.x=home.x+.5*Math.sin(t*.09+phase)
      m.position.z=home.z+.7*Math.sin(t*.07+phase*1.3)
      ;(m.material as T.ShaderMaterial).uniforms.power.value=.62*(.72+.28*Math.sin(t*.13+phase*2.1))
    }
  })
  motes(w,{count:260,centre:[0,5.2,0],size:[10.5,9.5,25],tint:'#ffd9b0',tint2:'#b7c6ff',rise:-.018,sway:.3,pixels:22,energy:.62,answer:1.3})
  w.resonance.heard(o=>w.play('shimmer',new T.Vector3(o.x,6,o.z-4),.5))
}
