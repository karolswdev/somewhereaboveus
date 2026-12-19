import {starlightFilaments} from './crownMoments'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import * as T from 'three'
import {aperture} from './interiorSky'
import type {World} from '../world'
import type {Pt} from '../world'
import {pi, sides, robes, room, aisle, pool, pane, ring, flat, stars, drape, shade} from './interiorForms'
import {kit, travertine, gilt, brassTone, finish, motes, lightCurtain} from '../materials/crown'
import {shaft} from '../materials/hallLight'
import {velvet, marble, planetGlass, nebula, fourPointStars, censers, processional, discRunway, prismHalo} from './ceremonyCrown'

export function procession(w:World){
  room(w,7,30,9,'#17101c',w.mat('#ccc0c8','check'))
  // A high, soft key: the old raking lamp burnt out the right-hand piers.
  w.light('#c1d0ff','#af8e91',.66,'#ffeed6',1.55,[13,24,12])
  w.fog('#0e0914',17,55)
  aisle(w,28.5,16.3,1.93,57)
  w.gate(w.links[0],5.78,0,-10.51,'#93b7ff',3.13,4.52,-pi/2)
  w.box(w.mat('#20152c','mirror'),0,.012,0,1.97,.024,52)
  const stone=travertine(w)
  const arch=kit(w,'CofferedArch',stone,17)
  const key=kit(w,'ArchKeystone',gilt(w),17)
  // Levitation glides under the arcade's crowns, not over their backs.
  w.ceiling=x=>Math.abs(x)<3.1?3.1+Math.sqrt(3.1*3.1-x*x)-.2:5.4
  const hooks:Pt[]=[]
  for(let i=0;i<17;i++){
    const z=24-3*i
    w.cyl(w.mat('#efd765','ceramic',.09),0,.033,z,.899,.899,.019,44)
    const grand=i<3
    const color=grand?['#b9483c','#56883f','#6577bd'][i]:i>11?'#5b3a54':i%2?'#e6d9cb':'#dccfc4'
    if(grand){
      // The three heraldic arches keep their mass: a coffered lining inside a plain outer order.
      w.arch(w.mat(['#a6352c','#477b36','#5c6eb6'][i],'plaster',.05),0,0,z,7.41,7.04,1.19,1.8)
      arch(0,0,z,color,0,[1,1,2.45])
      key(0,6.54,z,brassTone,0,[1.35,1.3,2.25])
    }else{
      arch(0,0,z,color)
      key(0,6.54,z,i>11?'#b08a6a':brassTone)
    }
    for(const s of sides){
      w.solid(s*(grand?4.06:3.49),z,grand?1.7:.6,grand?1.94:.8)
      if(!grand&&i<=11)for(let j=3;j<=8;j++) w.box('#8a6a52',s*3.485,.4+j*.33,z,.585,.016,.83)
    }
    if(i>11) {
      for(const s of sides){
        w.cyl(robes[(i+s)%6],s*2.83,2.77,z,.219,.29,5.54)
        w.cyl(robes[(i+s)%6],s*2.83,.38,z,.28,.66,.76)
        w.round(s*2.83,z,.66)
        if(s<0||i!==12)drape(w,robes[(i+s+2)%6],s*4.86,0,z+1.5,2.61,8,pi/2,.27)
      }
      w.ball(w.mat(robes[i%6],'ceramic',.25),0,4.81,z,.58)
    }else if(grand)w.ball(flat(w,'#ffe5bf',1.17),0,5.86,z,.19)
    else hooks.push([0,6.3,z])
    if(i>=2&&i<=11){
      w.figure(-1.94,0,z+.31,robes[(i-1)%6],pi)
      if(i%3===0)w.figure(2.07,0,z+.64,robes[(i+2)%6],pi)
    }
    if(i%3===1)pool(w,'#ffedcd',1.82,.062,z-1,4,2,.19,-.3)
    // Veils of light hang in every other bay of the nave.
    if(i>2&&i<12&&i%2)lightCurtain(w,[-3.1,.05,z+1.5],[3.1,.05,z+1.5],6.3,'#ffe6bd','#bfb0ff',.2,.8+.05*i)
  }
  censers(w,hooks)
  discRunway(w,0,24,-24,3,.899,'#ffe9a0')
  processional(w,['#7d5590','#9c6753','#586c9c','#8d795c','#6a5078','#a67f66'],10,27.4,-27.9,.8)

  // Side colonnades where the flanks used to fall away into black: slender
  // columns under a plain entablature, lamps in blind niches, low mist.
  const slim=kit(w,'SlimColumn',stone,36)
  for(const s of sides){
    w.box('#b9aaa6',s*5.25,7.2,0,.74,.4,59.6).castShadow=false
    w.box('#8d7f84',s*5.25,7.46,0,.86,.12,59.6).castShadow=false
    w.box('#221828',s*6.2,8.2,0,1.9,1.6,59.6).castShadow=false
    w.box('#3a2a40',s*6.96,3.6,0,.06,7.2,59.6).castShadow=false
    for(let k=0;k<18;k++){
      const z=25.5-3*k
      if(s>0&&Math.abs(z+10.5)<1)continue   // leave the side portal clear
      slim(s*5.25,0,z,k%2?'#d8cbc4':'#cdbfbd')
      w.round(s*5.25,z,.36)
    }
    for(let k=0;k<10;k++){
      const z=27-6*k
      if(s>0&&Math.abs(z+10.5)<3.2)continue
      w.arch('#34263a',s*6.93,0,z,2.3,4.5,.24,.3,pi/2).castShadow=false
      pane(w,'#120c18',s*6.96,0,z,2.3,4.5,-s*pi/2)
      w.cyl(w.mat('#7d5a3c','metal',.1),s*6.72,1.98,z,.13,.05,.5,10)
      w.ball(flat(w,'#ffb866',1.55),s*6.72,2.36,z,.12,.17,.12)
      w.glow('#ff9440',s*6.7,2.4,z,3.6,.6)
      pool(w,'#ff9a4c',s*5.9,.03,z,1.9,2.6,.5)
      pool(w,'#ff9a4c',s*6.9,2.9,z,2.6,3.4,.42).rotation.set(0,-s*pi/2,0)
      w.mist(k%2?'#4a3764':'#6a4658',s*5.9,.8,z-3,3.4,2.1,.55)
    }
  }
  // The apse breathes mist; the file of figures dissolves into it.
  w.mist('#b7a2dc',0,1.5,-27.2,7.4,3.6,.62)
  w.mist('#8f7cc0',0,3.6,-25.4,6.5,3,.3)
  w.mist('#6c5a86',0,1.2,27.6,7,3,.45)
  w.glow('#c9b0ff',0,3.2,-27.6,7.5,.3)
  motes(w,{count:260,centre:[0,3.6,-2],size:[6.4,6.6,54],tint:'#ffe4b8',tint2:'#cfc2ff',rise:.045,sway:.22,pixels:24})
  // The four lamps hang on the axis now, clear of the piers they used to scorch.
  for(const z of [-17,-4,7,18]) w.point(z<0?'#9897ff':'#fff4c9',0,5.3,z,15,12)
}

export function curtain(w:World){
  room(w,7.5,23,8.5,'#392c41',w.mat('#bbb9be','check'),'#070410')
  // The nested arches step down toward the exit; levitation follows them.
  w.ceiling=(_,z)=>z< -15?7.4+(z+15)*.385:8.5
  w.light('#c2caff','#b59079',.96,'#ffdcac',2,[-14,6,6])
  w.fog('#1d0f29',18,49)
  aisle(w,21.5,12,2.48,62)
  w.gate('emerge',6.42,0,10,'#ee795c',3.13,4.73,-pi/2)
  w.gate('disc',6.49,0,-2,'#6bd4b0',3.15,4.8,-pi/2)
  w.gate(w.links[0],-6.49,0,-2,'#edae76',3.1,4.9,pi/2)
  pane(w,aperture(w,'lunar',[-.27,4.08,11.67],.075,'#192a6d'),0,.04,22.94,5.52,8.27)
  stars(w,8.45,7.4,22,1430)
  const hang=velvet(w,26,.075)
  const frame=kit(w,'OculusFrame',travertine(w),14)
  const planets=[['#c3adff','#5a3fa8'],['#ffd18a','#b0622c'],['#8be6d4','#1f6f7c']]
  for(const s of sides){
    const x=3.57*s
    w.box(w.mat('#e9c58f','metal',.12),x,7.74,.22,.07,.07,36)
    for(let i=0;i<=9;i++){
      const z=18-4*i
      if(z!==-2&&!(s===1&&z===10)){
        const warm=s===1?['#e9a05c','#dd9150','#f0ac6a']:['#e97d54','#dc6f4c','#f08a62']
        hang(x+.2*s,.02,z,2.45,7.76,warm[i%3],(.24-pi/2)*s,.8)
        w.ball(w.mat('#e9c58f','metal',.12),x,7.86,z,.11)
        w.solid(x,z,.57,2.26)
      }
      // No niche where a gate stands: two on each side at the crossing, and
      // the pair that would cross the east gate at z=10.
      if(i<9&&i!==4&&i!==5&&!(s===1&&(i===1||i===2))){
        const n=(i+(s===-1?1:0))%3,[c,deep]=planets[n],pz=z-2
        // A round niche in the wall, and a glass planet turning inside it.
        frame(s*7.22,3.2,pz,'#d9cdd6',0,[1.66,.62,1.66],0,s*pi/2)
        const disc=w.mesh(new T.CircleGeometry(1.7,64),planetGlass(w,c,deep,i*1.7+s),s*7.46,3.2,pz)
        disc.rotation.y=-s*pi/2;disc.castShadow=false
        w.glow(c,7.1*s,3.2,pz,5.4,.3)
        pool(w,c,4.5*s,.032,pz,3.6,2.3,.62,.08*s)
        pool(w,c,1.6*s,.03,pz,3.2,1.5,.2,.08*s)
        shade(w,s*3.57,.026,z,.57,1.63)
      }
    }
    hang(s*2.95,0,19.6,2.9,8.4,'#a04947',0,1.2)
    hang(s*5.75,0,19.9,3.1,8.4,'#93403f',0,1.2)
    // The velvet beside the way back is a wall, not a veil.
    w.solid(s*4.6,19.75,5.4,.5)
    for(let i=0;i<4;i++){
      const px=s*(1.73+i*1.04),pz=17.1-i*.52
      w.figure(px,0,pz,robes[(i+s+2)%6],0)
      shade(w,px,.034,pz-1.6,.48,2.21,.05*s)
      pool(w,robes[(i+s+2)%6],px,.043,pz,1.22,2.66,.25)
    }
  }
  for(let j=0;j<3;j++){
    const d=-16.1-1.69*j
    w.arch(w.mat(['#f4756d','#a598ff','#e9d8ff'][j],'plaster',.42),0,0,d,7.41-1.66*j,7.08-j*.77,.82,1.6)
    for(const s of sides)w.solid(s*(4.1-.83*j),d,.8,1.6)
  }
  // The night above: nebula veils across the ceiling and down the upper
  // walls, four-pointed stars among them, and starlight sifting to the floor.
  const sky=w.mesh(new T.PlaneGeometry(15,46),nebula(w,'#6a4fd0','#d06aa8','#3fb5c4',.42,.028),0,8.36,0)
  sky.rotation.x=pi/2;sky.castShadow=false
  for(const s of sides){
    const veil=w.mesh(new T.PlaneGeometry(46,4.6),nebula(w,'#5b48c8','#c7609c','#49b8c0',.3,.04),s*6.3,6.6,0)
    veil.rotation.order='YXZ';veil.rotation.set(-.7,-s*pi/2,0);veil.castShadow=false
  }
  fourPointStars(w,190,[0,7.2,0],[14,2,44])
  motes(w,{count:460,centre:[0,4.2,0],size:[13.5,8.2,44],tint:'#dfe4ff',tint2:'#ffe3ae',rise:-.13,sway:.2,pixels:25})
  w.point('#b9fe72',5.94,4,7,51,13)
  w.point('#fbb493',-5.8,4,4,48,12)
  w.point('#9b9eff',.74,4,-14,55,10)
  w.point('#ff9683',-4,4,-8,57,13)
}

function keyboard(w:World,ramp:string[]){
  const x=-5.7,z=8
  w.box('#834461',x,.63,z,1.53,1.23,.56)
  w.box('#442643',x,1.2,z,2.61,.3,1.13)
  // The backboard stands 5 mm proud of the desk at each end.
  w.box('#9b5267',x,1.68,z-.47,2.62,1.25,.25)
  w.box('#151026',x,1.74,z-.328,2.42,.95,.08)
  // Eight registers share the keyboard. Leave the keys unbatched so each
  // register can dip into the felt and glow as its own resonator rings.
  const keyGroups=ramp.slice(0,8).map((tone,i)=>{
    const ivory=new T.MeshStandardMaterial({color:'#ddd5df',roughness:.27,emissive:tone,emissiveIntensity:0})
    const keys:T.Mesh[]=[]
    for(let k=4*i;k<Math.min(31,4*i+4);k++){
      const m=w.box(ivory,x+(k-15)*.077,1.37,z+.21,.068,.07,.52)
      m.userData.live=true;keys.push(m)
      if(![2,6].includes(k%7)) w.box('#120e22',x+(k-14.5)*.077,1.43,z+.12,.044,.058,.33)
    }
    return {ivory,keys}
  })
  const viewer=new T.Vector3(),toKeys=new T.Vector3(),center=new T.Vector3(x,1.5,z+.1)
  const manual=new T.Box3(new T.Vector3(x-1.22,1.3,z-.12),new T.Vector3(x+1.22,1.48,z+.51))
  const stops=new T.Box3(new T.Vector3(x-1.22,1.47,z-.35),new T.Vector3(x+1.22,2.25,z-.15))
  let cursor=0
  const hits=Array(8).fill(-10)
  const pulses=Array.from({length:8},()=>new T.Vector4(0,0,0,-10))
  w.organ={
    near(){
      toKeys.subVectors(center,w.camera.position)
      return toKeys.lengthSq()<3.2**2&&w.camera.getWorldDirection(viewer).dot(toKeys.normalize())>.53
    },
    pick(ray){
      const hit=ray.ray.intersectBox(manual,new T.Vector3())??ray.ray.intersectBox(stops,new T.Vector3())
      return hit?T.MathUtils.clamp(Math.floor((hit.x-x+1.194)/.308),0,7):-1
    },
    note(i){
      if(!Number.isInteger(i)||i<0||i>7)return
      const {r,g,b}=keyGroups[i].ivory.emissive
      hits[i]=w.u.tm.value
      pulses[cursor].set(r,g,b,hits[i])
      cursor=(cursor+1)%pulses.length
      w.play('organ',{x:x+(i-3.5)*.308,y:1.55,z},i)
    }
  }
  w.tick(time=>{
    for(const [i,group] of keyGroups.entries()){
      const age=time-hits[i]
      if(age>2.6&&group.ivory.emissiveIntensity===0)continue
      const level=age>2.6?0:Math.exp(-age*3.1)
      group.ivory.emissiveIntensity=level*3.6
      for(const key of group.keys)key.position.y=1.37-.028*level
    }
  })
  for(let i=0;i<23;i++)for(let j=0;j<7;j++){
    const c=w.rand()<.08?'#fff5b4':i<=9?'#99ffff':'#fd94aa'
    w.box(flat(w,c,1.26),x+(i-11)*.097,1.52+j*.096,z-.246,.078,.073,.043)
  }
  w.solid(x,z,2.61,1.16)
  w.figure(x-1.47,0,z+.87,'#c74431',pi*.83)
  for(let i=0;i<23;i++){
    const h=3+Math.abs(i-11)*.37
    w.cyl(w.mat('#ccaf8d','metal',.12),x-1.13+(i-11)*.171,h*.5,z-1.16,.077,.077,h,12)
  }
  w.solid(x-1.13,z-1.16,4,.26)
  return pulses
}

export function organ(w:World){
  room(w,15,20,19,'#2d2542',w.mat('#7a648e','tile'),'#030311')
  w.light('#d8d0ff','#dd8bae',1.19,'#e1ddfa',1.03,[2,14,9])
  w.fog('#1d1133',17,55)
  w.start=[0,1.54,13.55]; w.look=[0,7.77,0]; w.fov=63
  w.path=[w.start,[-2.8,1.74,11.1],[2,1.75,8],[6.8,1.81,4],[7,1.67,-4],[2.62,1.68,-8.13],[.26,1.8,-14],[0,1.67,-18.54]]
  w.gaze=[w.look,[-5.7,1.79,8],[0,9,0],[0,6,0],[0,4,.8],[0,3,-15],[0,2,-20],[0,2,-24]]
  w.gate(w.prev,0,0,18.54,'#9079c9',3.65,5,pi)
  w.gate(w.next,0,0,-18.54,'#ff9896',4.2,6)
  w.sound('pool',0,2,0,.75); w.sound('hum',-6,1,7,.35)
  const ramp=['#db38b9','#8124ef','#7164e9','#52fff1','#68ffd5','#e7f287','#ffc464','#ff706b','#ff4acc']
  const pulses=keyboard(w,ramp)
  const roof=w.mesh(new T.CircleGeometry(13,120),aperture(w,'galaxy',[0,1,0],.1,'#040622'),0,18.42,0)
  roof.rotation.x=-pi/2;roof.castShadow=false
  for(let i=0;i<11;i++){
    const a=2*pi*i/11
    w.ball(flat(w,'#bfcfff',2.2),9.2*Math.sin(a),18.11,9.2*Math.cos(a),.21)
  }
  for(const s of sides){
    const arc=new T.CylinderGeometry(13.45,13.45,18.28,84,1,true,.21,pi-.42)
    const ash=w.mat('#706079','plaster',.073);ash.side=T.DoubleSide
    w.mesh(arc,ash,0,9.14,0).rotation.y=s===1?pi:0
    for(const z of [-13.12,13.12])w.solid(2.78*s,z,.32,.54)
  }
  ring(w,'#a087a3',0,18.22,0,13,.28)
  // Each threshold opens through a vaulted porch, a taller sibling of the
  // star windows, where the drum used to show a bare slot and the dark
  // behind the set. Three small stars hang under each vault.
  const porch=w.mat('#6b5c78','plaster',.1);porch.side=T.DoubleSide
  const vault=w.mat('#7c70a0','plaster',.17);vault.side=T.DoubleSide
  const R=2.75,spring=4.85,top=18.28
  const bay=new T.Shape()
  bay.moveTo(-3.25,0);bay.lineTo(-R,0);bay.lineTo(-R,spring);bay.absarc(0,spring,R,pi,0,true)
  bay.lineTo(R,0);bay.lineTo(3.25,0);bay.lineTo(3.25,top);bay.lineTo(-3.25,top)
  for(const s of sides){
    const z0=13.22*s,z1=19*s,mid=(z0+z1)/2,len=Math.abs(z1-z0)
    w.mesh(new T.ShapeGeometry(bay,24),porch,0,0,z0).castShadow=false
    w.arch('#78668f',0,0,13.14*s,2*R,spring+R,.37,.61,s>0?pi:0)
    for(const x of sides)w.box(porch,x*(R+.1),spring/2,mid,.2,spring,len).castShadow=false
    for(const x of sides)w.box(flat(w,'#cdb6d8',.5),x*(R-.03),spring,mid,.07,.09,len).castShadow=false
    w.mesh(new T.CylinderGeometry(R,R,len,28,1,true,pi/2,pi).rotateX(pi/2),vault,0,spring,mid).castShadow=false
    w.box(porch,0,3.9,z1-.04*s,2*R+.4,7.8,.08).castShadow=false
    for(const f of [.26,.5,.74])w.ball(flat(w,'#ffe7ed',1.68),0,spring+R-.16,z0+(z1-z0)*f,.075)
    for(const x of sides)w.solid(x*(R+.42),mid,.84,len)
    // The porch's end wall, either side of the doorway: no way round the
    // jamb into the dark behind the drum.
    for(const x of sides)w.solid(x*3,19.4*s,1.5,.8)
  }
  // Levitation stops under the porch vaults, as it does under the dome.
  w.ceiling=(x,z)=>Math.abs(z)>13.05?spring+Math.sqrt(Math.max(0,R*R-x*x))-.1:18.42
  const urn=kit(w,'FlutedUrn',travertine(w),13)
  const tree=kit(w,'Cypress',finish(w,'cypress',{rough:.86,glow:.07}),13)
  const arches:{mesh:T.Mesh,angle:number}[]=[]
  for(let i=0;i<16;i++){
    if(i%8===0)continue
    const a=pi*i/8,x=Math.sin(a)*13,z=Math.cos(a)*13
    const c=['#475d95','#a794be','#595288'][i%3]
    arches.push({mesh:pane(w,aperture(w,'galaxy',[0,1,0],.1,c),x,0,z,2.52,14,a+pi),angle:a})
    w.arch('#78668f',x,0,z,2.52,14,.37,.61,a+pi)
    w.ball(flat(w,'#ffe7ed',1.68),x*.96,10,z*.96,.17)
    w.round(x,z,1.77)
    // A slender cypress in a fluted travertine urn before each window,
    // except the two beside the entrance, which would stand in the arrival view.
    if(i===1||i===15)continue
    const dx=x*.835,dz=z*.835,tall=1.18+.14*Math.sin(i*2.4)
    urn(dx,0,dz,i%2?'#e3d6cc':'#d6cad0',a,1.28)
    tree(dx,1.2,dz,['#2f6048','#356a4c','#2a5744'][i%3],a*3.1,[1.3,tall,1.3])
    shade(w,dx,.022,dz,1.53,1.44)
    w.round(dx,dz,.92)
  }
  for(let i=0;i<84;i++){
    const angle=(i+.5)*pi/42
    if(Math.abs(Math.sin(angle))<.201)continue
    w.round(13.45*Math.sin(angle),13.45*Math.cos(angle),.47)
  }

  for(let i=0;i<8;i++){
    const r=5.56-i*.37
    w.cyl('#45223a',0,.12+i*.24,0,r,r,.25,64)
    ring(w,flat(w,ramp[i]),0,.215+i*.24,0,r,.032)
  }
  w.round(0,0,5.6)
  w.cyl(w.mat('#8c776e','plaster',.084),0,5.81,0,4.14,3.67,.42,96)
  ring(w,flat(w,'#ffebbb',1.17),0,5.97,0,4.14,.066)
  const strand=new T.ShaderMaterial({
    uniforms:{time:w.u.tm,colors:{value:ramp.map(c=>new T.Color(c))},pulses:{value:pulses}},
    vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float time;uniform vec3 colors[9];uniform vec4 pulses[8];varying vec2 v;
      void main(){
        float p=clamp(7.99*v.y+.22*sin(time*.45+v.y*7.),.0,7.999);
        int i=int(floor(p));
        float shimmer=.19*sin(v.y*108.+time*2.3+sin(v.x*276.));
        float lines=smoothstep(.012,.124,abs(fract(v.x*31.)-.5));
        vec3 col=mix(colors[i],colors[i+1],fract(p))*(.24+lines*1.05+shimmer);
        for(int j=0;j<8;j++){
          float age=time-pulses[j].w;
          if(age<0.||age>2.4)continue;
          float d=.63*age-v.y+.012*sin(25.13274*v.x-age*3.);
          float arc=exp(-d*d*368.);
          float tail=exp(-max(d,0.)*12.)*smoothstep(-.012,.05,d);
          col+=(pulses[j].rgb+.12)*(arc*3.3+tail*1.3)*(.26+.74*lines);
        }
        gl_FragColor=vec4(col,1.);
      }`
  })
  const tower=w.mesh(new T.CylinderGeometry(.61,2.56,14.4,96,1,true),strand,0,9.1,0)
  tower.castShadow=false
  w.resonance.sacred(0,5,0,[tower])
  w.ball(flat(w,'#ff56cd',1.42),0,16.24,0,.616,.633,.616)
  w.glow('#e654fd',0,16,0,5.8,.56)
  // Halo rings orbit the spire. Every register of the organ sends its own
  // ring swelling outward and sets the dome arches shimmering at its pitch;
  // Dream Resonance sounds the whole chord from the bottom up.
  const halo=prismHalo(w,ramp,arches)
  // Each register also draws a filament of starlight up out of its pipes.
  const pipes:[number,number,number][]=[]
  for(let i=0;i<23;i++)pipes.push([-6.83+(i-11)*.171,3+Math.abs(i-11)*.37,6.84])
  const rise=starlightFilaments(w,ramp,pipes)
  const strike=(i:number,k?:number)=>{halo(i,k);rise(i)}
  const sound=w.organ!.note
  w.organ!.note=i=>{
    sound(i)
    if(Number.isInteger(i)&&i>=0&&i<=7)strike(i)
  }
  const chord:{at:number,note:number}[]=[]
  w.resonance.heard(()=>{
    const now=w.u.tm.value
    for(const [k,note] of [0,2,4,5,7].entries())chord.push({at:now+.3+k*.34,note})
  })
  w.tick(t=>{
    while(chord.length&&chord[0].at<=t){
      const note=chord.shift()!.note
      strike(note,.9)
      w.play('filament',{x:-5.7,y:5,z:6.8},note)
    }
  })
  motes(w,{count:520,centre:[0,9.2,0],size:[11,17.5,11],tint:'#9ffcf0',tint2:'#ff9ad8',rise:.3,sway:.35,pixels:30,answer:1.4})
  for(const s of sides){
    w.point(s===1?'#a56aff':'#f282da',s*4,3.8,1,51,13)
    w.point('#76fffc',s*3,11,-.5,114,19)
  }
}

export function cathedral(w:World){
  room(w,10,26,18,'#571128',w.mat('#b52b37','terrazzo'),'#190711')
  // Levitation stays under the vault web in the nave, and in the aisles
  // under the arcade arches: higher there shows the back of the vault.
  w.ceiling=x=>Math.abs(x)<5.2?16.7:10.4
  w.light('#ffbaab','#d21a36',1.45,'#ffd1af',1.78,[15,16,-14])
  w.fog('#4a0b1c',21,77)
  aisle(w,24.7,13,4.51,63)
  w.gate(w.links[0],8.83,0,0,'#e8a174',3,5.01,-pi/2)
  w.box(w.mat('#851b2d','carpet',.1),0,.02,0,6,.04,51)
  const stone=marble(w)
  const column=kit(w,'FlutedColumn',stone,16)
  const slender=kit(w,'SlimColumn',stone,2)
  const hang=velvet(w,22,.05)
  const swag=kit(w,'Swag',finish(w,'burgundy',{rough:.82,glow:.16}),18)
  const web=kit(w,'VaultWeb',finish(w,'vault',{rough:.84,glow:.1}),9,false)
  const ribs=kit(w,'VaultRibs',finish(w,'rib',{rough:.5,glow:.16}),9,false)
  // The aisle windows were blank slabs of light. Each has tracery now: two
  // lancets, a rose over them and a transom, dark against the glass.
  const leads:T.BufferGeometry[]=[]
  const lancet=(width:number,height:number,b:number)=>{
    const r=width/2,h=height-r,f=new T.Shape()
    f.moveTo(-r-b,0);f.lineTo(-r-b,h);f.absarc(0,h,r+b,pi,0,true);f.lineTo(r+b,0);f.lineTo(r,0);f.lineTo(r,h)
    f.absarc(0,h,r,0,pi,false);f.lineTo(-r,0)
    return new T.ExtrudeGeometry(f,{depth:.08,bevelEnabled:false,curveSegments:20}).translate(0,0,-.04)
  }
  const tracery=(s:number,z:number)=>{
    const parts=[lancet(3.56,10.6,.12),lancet(1.58,7.5,.07).translate(-.89,0,0),lancet(1.58,7.5,.07).translate(.89,0,0),
      new T.TorusGeometry(.74,.06,6,40).translate(0,8.52,0),new T.TorusGeometry(.26,.04,6,24).translate(0,8.52,0),
      new T.BoxGeometry(3.56,.09,.08).translate(0,3.3,0)]
    for(let k=0;k<4;k++)parts.push(new T.BoxGeometry(.05,.48,.06).translate(0,.5,0).rotateZ(k*pi/2+pi/4).translate(0,8.52,0))
    for(const g of parts)leads.push((g.index?g.toNonIndexed():g).rotateY(-s*pi/2).translate(s*9.86,2.18,z))
  }
  // Ribbed vaults carry the nave from the capitals to the ridge.
  for(let i=0;i<9;i++){
    web(0,13.92,24-6*i,i%2?'#9a2238':'#a3263c')
    ribs(0,13.92,24-6*i,'#d0585c')
  }
  for(const s of sides){
    for(let i=0;i<8;i++){
      const z=21-6*i
      const x=5.35*s
      column(x,0,z,i%2?'#b52640':'#a81f3a',i*.7,[1.2,13.86/14,1.2])
      w.round(x,z,1)
      shade(w,x,.065,z,2.2,1.9,.17*s)
      // Burgundy velvet falls between the aisle windows.
      hang(s*9.5,0,z,2.3,13.1,i%2?'#8a1634':'#7b1230',-s*pi/2,1.15)
      if(i>=7)continue
      w.arch('#b6373d',x,0,z-3,4.84,10.45,.59,1.21,pi/2)
      w.box('#a92a32',x,12.34,z-3,1.17,3.04,6.1)
      swag(s*4.74,12.86,z-3,i%2?'#8f1733':'#a01c38',-s*pi/2,[.93,1.15,1.2])
      if(z!==3||s===-1){
        pane(w,flat(w,'#fa6b58'),s*9.91,2.18,z-3,3.8,10.72,-s*pi/2)
        tracery(s,z-3)
        pool(w,'#ff916a',s*6.4,.059,z-3,3.4,2.5,.36,.22*s)
      }
    }
    pane(w,flat(w,'#44337c'),s*3.68,0,-25.83,3.49,13.2)
    slender(s*2.84,0,-21,'#e79a78',0,[1.9,8.16/7,1.9])
    for(let i=0;i<5;i++){
      // Feathered pools where the old hard bars of light lay.
      const z=13-i*6
      pool(w,'#ffb48c',s*2.7,.069,z+.4*s,3.3,1.9,.3,.29*s)
      pool(w,'#ffd9b0',s*2.2,.071,z+.4*s,1.5,.9,.22,.29*s)
    }
    w.cyl('#7f2849',s*2.84,10.08,-21,0,.71,4)
    w.round(s*2.84,-21,.76)
    w.figure(s*2.25,0,-16,robes[s+1],pi)
    // The baldachin: tall hangings either side of the apse.
    hang(s*4.25,0,-21.3,2.1,13.7,'#7a1230',0,1.25)
    w.point('#fc4857',s*4,4,7,81,14)
    w.point('#ff6348',s*4,3,-9,64,14)
  }
  // Turn round at the altar: the wall over the door was bare. It carries a
  // rose window now, twelve petals in two rings round a violet eye.
  const glass:number[]=[],stain:number[]=[],hue=new T.Color()
  const band=(r0:number,r1:number,tones:string[],shift=0)=>{
    const n=tones.length>1?72:36
    for(let k=0;k<n;k++){
      const a=k/n*2*pi,b=(k+1)/n*2*pi,sector=Math.floor((k+shift)/6)
      hue.set(tones[sector%tones.length])
      const dim=.62+.38*Math.sin(((k+shift)%6+.5)/6*pi)
      const q=[[r0,a],[r1,a],[r1,b],[r0,a],[r1,b],[r0,b]]
      for(const [r,t] of q){
        glass.push(r*Math.sin(t),9.3+r*Math.cos(t),25.9)
        const edge=tones.length>1?dim*(r===r0?1:.8):r===r0?1.25:.85
        stain.push(hue.r*edge,hue.g*edge,hue.b*edge)
      }
    }
  }
  band(0,.6,['#7a63d8'])
  band(.6,1.65,['#ff9a62','#e84a5c'])
  band(1.65,2.8,['#d93454','#ffb970'])
  const rose=new T.BufferGeometry()
  rose.setAttribute('position',new T.Float32BufferAttribute(glass,3))
  rose.setAttribute('color',new T.Float32BufferAttribute(stain,3))
  const pigment=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  w.mesh(rose,pigment).castShadow=false
  w.tick(()=>pigment.color.setScalar(1+.6*w.resonance.bloom.value))
  const wheel:T.BufferGeometry[]=[new T.TorusGeometry(2.8,.13,8,96),new T.TorusGeometry(1.65,.07,6,72),new T.TorusGeometry(.6,.06,6,40)]
  for(let k=0;k<12;k++){
    wheel.push(new T.BoxGeometry(.07,2.2,.1).translate(0,1.7,0).rotateZ(k*pi/6))
    wheel.push(new T.TorusGeometry(.4,.035,6,32).translate(0,2.22,0).rotateZ(k*pi/6+pi/12))
  }
  for(const g of wheel)leads.push((g.index?g.toNonIndexed():g).translate(0,9.3,25.85))
  const surround=w.mesh(new T.TorusGeometry(3.02,.2,10,96),w.mat('#b6373d','plaster'),0,9.3,25.9)
  surround.castShadow=false
  pool(w,'#ff916a',0,.062,19.5,3.6,3.6,.3)
  w.mesh(mergeGeometries(leads),w.mat('#4a0c1f','plaster')).castShadow=false
  swag(0,13.75,-20.75,'#8c1632',0,[1.42,1.05,1.6])
  swag(0,13.75,-21.6,'#6d0f2a',pi,[1.42,1.05,1.2])
  w.box(w.mat('#e2ad66','metal',.14),0,13.86,-21.15,8.9,.14,1.3).castShadow=false
  const sunset=aperture(w,'solar',[0,9.15,-38.7],.061,'#342576')
  pane(w,sunset,0,0,-25.7,7,15.77)
  for(const s of sides){
    for(let i=0;i<4;i++){
      const x=s*(2.18+i*.81)
      w.cyl('#814241',x,3.35,-20.4,.163,.194,6.7)
      w.cyl('#7f2849',x,7.9,-20.4,.016,.215,2.4)
      w.round(x,-20.4,.195)
    }
  }
  // Sunbeams from the apse sun fan down the nave through drifting embers.
  // Dream Resonance swells them, and the gust runs through every hanging.
  const sun={value:1}
  const beams:[number,number,string,number][]=[[0,-8,'#ffc47a',.62],[-2.5,-1,'#ff8a56',.5],[2.5,-1,'#ff8a56',.5],[-1.2,6,'#ffd08a',.42],[1.3,7,'#ffa466',.42]]
  for(const [x,z,tint,power] of beams)shaft(w,[x*.25,11.2,-25.6],[x,.1,z],2.1,tint,power,sun).castShadow=false
  w.glow('#ff9a52',0,10.4,-25,12,.3)
  w.tick(()=>{sun.value=1+1.5*w.resonance.bloom.value})
  motes(w,{count:560,centre:[0,7.2,-3],size:[9.6,13.5,44],tint:'#ffb85a',tint2:'#ff5d3c',rise:.17,sway:.32,pixels:30,answer:1.5})
}
