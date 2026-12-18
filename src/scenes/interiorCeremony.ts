import {activity,casting,damask,dust,lamp,lens,pillar,shaft} from '../materials/crown'
import * as T from 'three'
import {aperture} from './interiorSky'
import type {World} from '../world'
import {pi, sides, robes, room, aisle, pool, pane, ring, flat, stars, shade} from './interiorForms'

export function procession(w:World){
  room(w,10,30,9,'#4e3241',w.mat('#ccc0c8','check'))
  w.light('#c1d0ff','#af8e91',.85,'#ffdbb0',1.73,[29,9,7])
  w.fog('#0e0914',17,55)
  w.mist('#c789e8',0,2.1,-25,9,6,.83)
  w.mist('#ffd4ae',0,2,24,8,6,.63)
  dust(w,[0,3,-3],[6,6,47],'#ffc682',1680,.32)
  for(const s of sides){
    for(let i=0;i<8;i++){
      const z=21-6*i
      w.round(s*7.7,z,.51)
      pillar(w,s*7.7,0,z,.51,7.23,'#bc8271')
      w.arch('#b48474',s*7.7,0,z-3,5.32,7.4,.42,.49,pi/2)
      w.mist('#c599bd',s*6,2.2,z,4.7,5,.31)
      lamp(w,s*8.46,3.54,z-2.61,.7,'#ff9b4f')
      w.cyl('#ad8062',s*8.46,6.74,z-2.61,.023,.023,4.51,8)
    }
  }
  aisle(w,28.5,16.3,1.93,57)
  w.gate(w.links[0],5.78,0,-10.51,'#93b7ff',3.13,4.52,-pi/2)
  w.box(w.mat('#20152c','mirror'),0,.012,0,1.97,.024,52)
  for(let i=0;i<17;i++){
    const z=24-3*i
    w.cyl(w.mat('#efd765','ceramic',.09),0,.033,z,.899,.899,.019,44)
    const color=i<3?['#a6352c','#477b36','#5c6eb6'][i]:i>11?'#3f243a':'#d6c6b8'
    if(i<3)w.arch(color,0,0,z,6.41,6.54,1.69,1.94)
    else {
      const voussoir=casting(w,'Archivolt',w.mat(color,'plaster',.19),0,3.335,z)
      voussoir.material.side=T.DoubleSide
      casting(w,'Fan',w.mat('#b97e42','metal',.34),0,6.45,z,.52,1.18,.92)
    }
    for(const s of sides){
      w.solid(s*(i<3?4.06:3.49),z,i<3?1.7:.6,i<3?1.94:.8)
      if(i>=3)pillar(w,s*3.47,0,z,.44,3.43,color)
    }
    if(i>11) {
      for(const s of sides){
        w.cyl(robes[(i+s)%6],s*2.83,2.77,z,.219,.29,5.54)
        w.cyl(robes[(i+s)%6],s*2.83,.38,z,.28,.66,.76)
        w.round(s*2.83,z,.66)
        if(s<0||i!==12)damask(w,robes[(i+s+2)%6],s*4.86,0,z+1.5,2.61,8,pi/2)
      }
    }
    lamp(w,0,5.38,z,.64,'#ffd289',true)
    w.cyl('#db9767',0,6.54,z,.022,.022,.45,8)
    w.mist('#ffe2be',0,5.87,z,.87,1.49,.18)
    dust(w,[0,5.95,z],[.16,.83,.14],'#ffe2be',36,.24,activity(w,.32),.077)
    if(i%3===0)shaft(w,[0,5.37,z],[0,-.7,z+.41],.33,2.01,'#ffcb94',activity(w,.14))
    if(i>=2&&i<=11){
      const actor=w.figure(0,0,0,robes[(i-1)%6],pi,undefined,1,true)
      const cloth=(actor.children[0] as T.Mesh).material as T.Material
      cloth.transparent=true
      w.tick(t=>{
        const f=(t*.43+(i-2)*5.11)%51
        const fade=T.MathUtils.smoothstep(f,0,3)*(1-T.MathUtils.smoothstep(f,47,51))
        actor.position.set((i%2?1:-1)*(.51+1.24*T.MathUtils.smoothstep(25-f,-21,6)),.042,25-f)
        cloth.opacity=fade;actor.visible=fade>.01
        actor.children[1].visible=fade>.57
      })
      shade(w,-.52,.052,z+.74,2.08,.32,-.31)
    }
    if(i%3===1)pool(w,'#ffedcd',1.82,.062,z-1,4,2,.19,-.3)
  }
  for(const z of [-17,-4,7,18]) w.point(z<0?'#9897ff':'#fff4c9',1.54,4.1,z,9,10)
}

export function curtain(w:World){
  room(w,7.5,23,8.5,'#392c41',w.mat('#bbb9be','check'),'#070410')
  w.light('#c2caff','#b59079',.96,'#ffdcac',2,[-14,6,6])
  w.fog('#1d0f29',18,49)
  aisle(w,21.5,12,2.48,62)
  w.gate('emerge',6.42,0,10,'#ee795c',3.13,4.73,-pi/2)
  w.gate('disc',6.49,0,-2,'#6bd4b0',3.15,4.8,-pi/2)
  w.gate(w.links[0],-6.49,0,-2,'#edae76',3.1,4.9,pi/2)
  pane(w,aperture(w,'lunar',[-.27,4.08,11.67],.075,'#192a6d'),0,.04,22.94,5.52,8.27)
  stars(w,8.45,7.4,22,820)
  dust(w,[0,6,0],[12,4.7,38],'#eadbff',1550,-.24,activity(w,1.08),.44,true)
  for(let i=-2;i<3;i++)w.mist(i%2?'#8455c7':'#613789',0,8,i*7,16,3.42,.49)
  for(const s of sides){
    const x=3.57*s
    w.box('#f5dabc',x,7.74,.22,.07,.07,36)
    for(let i=0;i<=9;i++){
      const z=18-4*i
      if(z!==-2&&!(s===1&&z===10)){
        damask(w,s===1?'#c96338':'#a63649',x,.015,z,2.57,7.69,pi/2+.23*s)
        w.solid(x,z,.57,2.26)
      }
      if(i<9&&i!==4&&i!==5&&!(s===1&&(i===1||i===2))){
        const c=['#9499ff','#b999ff','#bfea77','#fac684'][(i+(s===-1?2:0))%4]
        lens(w,7.42*s,3.2,z-2,1.58,c,-s*pi/2)
        w.glow(c,7.21*s,3.22,z-2,6,.47)
        pool(w,c,4.38*s,.032,z-2.27,5.9,2.14,.91,.08*s)
        shade(w,s*3.57,.026,z,.57,1.63)
      }
    }
    damask(w,'#a04947',s*4.41,0,19.5,5.66,8.35)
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
  w.point('#b9fe72',5.94,4,7,51,13)
  w.point('#fbb493',-5.8,4,4,48,12)
  w.point('#9b9eff',.74,4,-14,55,10)
  w.point('#ff9683',-4,4,-8,57,13)
}

function keyboard(w:World,ramp:string[]){
  const x=-5.7,z=8
  w.box('#834461',x,.63,z,1.53,1.23,.56)
  w.box('#442643',x,1.2,z,2.61,.3,1.13)
  w.box('#9b5267',x,1.68,z-.47,2.61,1.25,.25)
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
  const vault=w.mat('#78668f')
  dust(w,[0,10,0],[9,14,9],'#adfaff',1870,.68,activity(w,1.13),.44,true)
  for(let j=0;j<4;j++){
    const m=new T.MeshBasicMaterial({color:ramp[j*2],transparent:true,opacity:.58,blending:T.AdditiveBlending,depthWrite:false})
    const band=ring(w,m,0,7+j*2.39,0,3.97-.46*j,.039)
    w.tick(t=>{
      let energy=w.resonance.pulse.value
      for(const hit of pulses){
        const age=t-hit.w-j*.18
        if(age>0&&age<2.1){
          const power=Math.sin(pi*Math.sqrt(age/2.1))**2
          if(power>energy){energy=power;m.color.setRGB(hit.x,hit.y,hit.z)}
        }
      }
      band.rotation.set(-pi/2+.21*Math.sin(t*.38+j),.27*Math.cos(t*.32+j),t*.18)
      band.scale.setScalar(1+energy*.58)
      m.opacity=.54+energy*.45
      if(j===0){
        vault.emissive.copy(m.color)
        vault.emissiveIntensity=.076+energy*.69
      }
    })
  }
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
  for(let i=0;i<16;i++){
    if(i%8===0||i===1||i===15)continue
    const a=pi*i/8,x=Math.sin(a)*13,z=Math.cos(a)*13
    const c=['#475d95','#a794be','#595288'][i%3]
    pane(w,aperture(w,'galaxy',[0,1,0],.1,c),x,0,z,2.52,14,a+pi)
    w.arch(vault,x,0,z,2.52,14,.37,.61,a+pi)
    w.ball(flat(w,'#ffe7ed',1.68),x*.96,10,z*.96,.17)
    w.round(x,z,1.77)
    const dx=x*.835,dz=z*.835
    casting(w,'Calix',w.mat('#dea987','ceramic',.18),dx,0,dz,1,1.21,1)
    ring(w,w.mat('#d8a56a','metal',.36),dx,1.1,dz,.76,.045)
    casting(w,'Cypress',w.mat('#346454','grass',.09),dx,.97,dz,.59,4.4+.68*Math.sin(i),.59)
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
  for(const s of sides){
    w.point(s===1?'#a56aff':'#f282da',s*4,3.8,1,51,13)
    w.point('#76fffc',s*3,11,-.5,114,19)
  }
}

export function cathedral(w:World){
  room(w,10,26,18,'#571128',w.mat('#b52b37','terrazzo'),'#190711')
  w.light('#ffbaab','#d21a36',1.45,'#ffd1af',1.78,[15,16,-14])
  w.fog('#4a0b1c',21,77)
  aisle(w,24.7,13,4.51,63)
  w.gate(w.links[0],8.83,0,0,'#e8a174',3,5.01,-pi/2)
  w.box(w.mat('#851b2d','carpet',.1),0,.02,0,6,.04,51)
  for(const s of sides){
    for(let i=0;i<8;i++){
      const z=21-6*i
      const x=5.35*s
      pillar(w,x,0,z,1,13.71,'#a92131')
      w.round(x,z,1)
      shade(w,x,.065,z,2.92,1.71,.17*s)
      damask(w,'#710e2a',x-s*.46,8.56,z-3,6.11,5.25,pi/2)
      w.solid(x-s*.74,z,.41,2.85)
      if(i>=7)continue
      w.arch('#b6373d',x,0,z-3,4.84,10.45,.59,1.21,pi/2)
      w.box('#a92a32',x,12.34,z-3,1.17,3.04,6.1)
      if(z!==3||s===-1){
        pane(w,flat(w,'#fa6b58'),s*9.91,2.18,z-3,3.8,10.72,-s*pi/2)
        pool(w,'#ff916a',s*4.5,.059,z-3,7.65,2.38,.67,.22*s)
      }
    }
    if(s===1)for(let z=-21;z<=21;z+=6){
      const arch=casting(w,'Archivolt',w.mat('#be4847','metal',.28),0,12.12,z,1.46,1.56,1.5)
      arch.material.side=T.DoubleSide
      for(const d of sides)w.tube('#af5839',[[d*4.8,12.16,z],[d*3.8,14.7,z+1],[d*1.77,16.56,z+2.6],[0,17.44,z+3]],.147,18)
    }
    pane(w,flat(w,'#44337c'),s*3.68,0,-25.83,3.49,13.2)
    w.cyl('#dc8665',s*2.84,4.08,-21,.53,.74,8.16)
    for(let i=0;i<5;i++){
      const z=13-i*6
      pool(w,'#ffbe99',s*2.18,.069,z,4.1,3.27,.39,.39*s)
    }
    w.cyl('#7f2849',s*2.84,10.08,-21,0,.71,4)
    w.round(s*2.84,-21,.76)
    w.figure(s*2.25,0,-16,robes[s+1],pi)
    w.point('#fc4857',s*4,4,7,81,14)
    w.point('#ff6348',s*4,3,-9,64,14)
  }
  for(let i=-2;i<=2;i++){
    shaft(w,[.44*i,8.21,-25.5],[i*2.3,-1.8,3+6*Math.cos(i)],.36,1.83,'#ffd17f',activity(w,.33),'#ff3e19')
  }
  dust(w,[0,5.7,-6],[8,11,39],'#ffaf47',2200,.39,activity(w,1.29))
  w.mist('#ff7638',0,6,-18,8,15,.31)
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
  
}
