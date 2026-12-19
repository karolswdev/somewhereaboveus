import * as T from 'three'
import type {World,Pt} from '../world'
import {emergeGeometry} from '../materials/emergeAssets'
import {assemblyFloor,incandescent,lunette,clerestory,risingDust,shaft} from '../materials/hallLight'
import {gateCut} from '../materials/surfaces'
import {pane,pi,sides,ring,pool} from './interiorForms'

const {sin,cos}=Math
const TAU=2*pi
const rose='#fc795d',scarlet='#d53a37',indigo='#716ac9',plum='#762b52'
const brass='#e7a65a',timber='#894338',night='#201730'
const ledge=6.18

// All velvet panels come from a single Blender casting. A shallow curve in
// the normals catches the cold key along the ridges of the warmest curtains.
function hangings(w:World){
  const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.71,side:T.DoubleSide})
  cloth.onBeforeCompile=shader=>{
    shader.uniforms.seconds=w.u.tm
    shader.vertexShader='uniform float seconds;varying float falling;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      falling=position.y*.1;
      float sway=seconds*.37+instanceMatrix[3].x*.19+instanceMatrix[3].z*.18;
      transformed.z+=.027*sin(sway+position.x*2.+falling*3.)*pow(max(0.,1.-falling),1.6);
      #include <project_vertex>`)
    shader.fragmentShader='varying float falling;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float edge=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),2.61);
      float gradient=.56+.85*smoothstep(0.,.39,falling)-.21*smoothstep(.72,1.,falling);
      outgoingLight=(outgoingLight+diffuseColor.rgb*.08)*gradient;
      outgoingLight+=vec3(.118,.08,.157)*edge*(.51+diffuseColor.rgb);
      #include <opaque_fragment>`)
  }
  // Velvet hung beside a gate never shows inside its passage.
  gateCut(w,cloth)
  const bolts=new T.InstancedMesh(emergeGeometry('Velour'),cloth,96)
  bolts.count=0;bolts.name='Gathered velvet'
  w.scene.add(bolts)
  return (x:number,y:number,z:number,width:number,h:number,color:string,yaw=0)=>{
    const i=bolts.count++
    bolts.setMatrixAt(i,new T.Matrix4().makeRotationY(yaw).scale(new T.Vector3(width/3,h/10,.78+Math.min(width,4)*.1)).setPosition(x,y,z))
    bolts.setColorAt(i,new T.Color(color))
  }
}
type Hang=ReturnType<typeof hangings>

// Place the diadem just in front of the nocturnal opening. The seven masks
// and their hands are registered to the front edge of the carved rail.
function gallery(w:World,hang:Hang){
  const z=-10.26
  const grain=new T.MeshStandardMaterial({color:'#bb7759',roughness:.48})
  grain.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 stock;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      stock=(modelMatrix*vec4(transformed,1.)).xyz;
      #include <project_vertex>`)
    shader.fragmentShader='varying vec3 stock;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float line=stock.y*182.+stock.z*49.+sin(stock.x*2.7+stock.y*8.)*2.;
      float grain=sin(line+sin(1.53*line)*.77);
      diffuseColor.rgb*=.79+.1*grain+.077*sin(2.4*line);
    `)
  }
  const gilt=w.mat(brass,'metal',.11)
  const walnut=w.mat('#4f262d','plaster',.056)
  w.box(walnut,0,ledge-.356,-11.93,11.94,.69,4.23)
  w.solid(0,-11.91,11.94,4.25,ledge-.74,ledge+1.085)
  for(const s of sides)w.solid(s*4.62,-12.49,4.83,1.12,ledge+.12,16.75)
  for(const [y,width,h,depth,m] of [
    [-.573,12.14,.229,.31,grain],[-.406,12.24,.058,.33,gilt],
    [-.23,12.24,.281,.292,grain],[-.032,12.46,.136,.36,walnut],
    [.075,12.25,.134,.31,grain],[.932,12.31,.148,.256,grain],
    [.836,12.22,.052,.214,gilt]
  ] as const)w.box(m,0,ledge+y,z,width,h,depth)
  const carved=new T.MeshStandardMaterial({vertexColors:true,roughness:.42})
  const railing=new T.InstancedMesh(emergeGeometry('Spindle'),carved,21)
  railing.name='Turned walnut'
  for(let i=0;i<21;i++)railing.setMatrixAt(i,new T.Matrix4().makeTranslation((i-10)*.585,ledge+.071,z))
  w.scene.add(railing)
  for(const s of sides){
    const x=s*5.73
    w.box(grain,x,ledge+.924,-12.05,.26,.192,3.56)
    w.cyl(walnut,x,2.89,z-.37,.28,.369,5.79,44)
    for(const [y,r,h] of [[.11,.482,.23],[.31,.436,.12],[5.49,.38,.113],[5.61,.511,.178]]){
      w.cyl(grain,x,y,z-.37,r,r,h)
      ring(w,gilt,x,y+.5*h,z-.37,r*.967,.022)
    }
    w.round(x,z-.37,.41,0,10)
    for(let i=0;i<11;i++)w.mesh(emergeGeometry('Spindle'),carved,x,ledge+.05,z-i*.32).castShadow=false
    w.ball(gilt,x,ledge+1.053,z,.186)
    hang(s*3.74,ledge,-12.75,2.39,10.22,'#ae9dd2')
    hang(s*5.69,ledge,-12.18,2.68,10.47,'#ee8534')
    hang(s*7.7,ledge,-12.14,1.66,10.33,rose)
  }

  const mask=new T.MeshStandardMaterial({vertexColors:true,roughness:.361,side:T.DoubleSide})
  const halo=new T.MeshStandardMaterial({vertexColors:true,roughness:.505,side:T.DoubleSide})
  const paint=['#f45c31','#d8432a','#ffcf59','#ed5181','#f772a6','#f74e24','#938dca']
  for(let i=0;i<7;i++){
    const x=(i-3)*1.087,h=[1.032,.941,.994,1,1.079,1.058,.999][i]
    const facing=-.067*(i-3)
    const m=new T.MeshStandardMaterial({vertexColors:true,color:paint[i],roughness:.52})
    const cast=(name:string,mat:T.Material,offY=0,offZ=0)=>{
      const mesh=w.mesh(emergeGeometry(name),mat,x,ledge+offY,z-.374+offZ)
      mesh.castShadow=false
      return mesh
    }
    if(i===3){
      cast('Diadem',halo)
      const face=cast('Oracle',mask,1.754,.089)
      face.rotation.set(.208,-.139,0)
    }else{
      const body=cast('Witness',m)
      body.scale.y=h
      if(i===6){
        const face=cast('Oracle',mask,1.746,.11)
        face.rotation.set(.103,facing,0)
      }else cast('Nocturne',mask).scale.y=h
    }
    const hands=cast('Fingertips',i===3?mask:m)
    hands.position.z+=.02
    w.round(x,z-.46,.386,ledge,ledge+(i===3?3.2:2.08))
  }
  w.point('#b9f1ce',-.92,8.74,-8.96,6.35,5.61)
  w.point('#ffc0a6',3.56,8.83,-9.41,7.64,5)
  w.point('#ffb067',-4.01,8.89,-9.31,9.19,5)
  w.point('#7660ff',-.56,8.34,-10.03,1.74,2.18)
  pane(w,lunette(w,true),0,ledge,-13.68,8.2,9.66)
  w.arch(w.mat('#54406a','ceramic',.16),0,ledge,-13.55,8.22,9.67,.284,.26)
}

function beams(w:World,hang:Hang){
  const glass=clerestory(),ink=w.mat('#211728','metal')
  const splay=w.mat('#8471a0','plaster',.1)
  for(const s of sides){
    const a=-s*pi*.5
    for(const [index,z] of [-7.16,-3.12,3.12,7.16].entries()){
      const x=s*11.662
      const y=10.72,h=5.38
      pane(w,glass,x,y,z,3.35,h,a)
      w.arch(splay,x-s*.143,y-.12,z,3.42,h+.222,.231,.35,a)
      for(const az of [-1,0,1]){
        const hh=az===0?h:h-.21
        w.box(ink,x-s*.03,y+hh*.5,z+az*.839,.096,hh,.058)
      }
      for(const gy of [0,1,2,3])w.box(ink,x-s*.056,y+gy*1.081,z,.095,.063,3.35)
      w.box(splay,x-s*.132,y-.138,z,.539,.256,3.79)
      hang(s*11.25,0,z+(index===1?-.61:index===2?.61:0),index===1||index===2?3.04:3.98,9.78,[indigo,rose,rose,scarlet][index],a)
      w.box(timber,s*11.11,9.88,z,.472,.25,4.09)
      // Warm edges of the blue beam break up at the courses of lead.
      if((index===1&&s===-1)||(index===2&&s===1)){
        const dir=index===1?1:-1
        for(const [j,off] of [-1.17,-.37,.51,1.14].entries()){
          const q=z+off
          const endX=s*(-1.92-1.31*j)
          shaft(w,[s*11.58,12.87+off*.39,q],[endX,.41,q+dir*(1.9+off*.54)],
            [.53,1.67,.63,.24][j],['#fff4a8','#8bf5e8','#abdddf','#fad581'][j],
            [.084,.093,.076,.085][j]*(s>0?.34:1))
        }
      }
    }
    for(const edge of sides){
      hang(s*11.2,0,edge*10.45,2.82,16.76,edge<0?plum:rose,a)
      hang(s*11.24,0,edge*12.95,2.26,16.81,edge<0?rose:indigo,a)
    }
    hang(s*11.36,5.62,0,2.17,11.2,'#432346',a)
    w.point('#a4baff',s*9.34,9.74,-4.88,52,10)
    w.point('#ffd2af',s*9.42,3.31,5.9,27,9.7)
    w.point('#af9cff',s*8.46,2.35,-7.47,20,8.46)
  }
  for(const s of sides){
    const x=s*7.96
    pane(w,lunette(w,false),x,.02,-13.62,4.68,7.71)
    w.arch(splay,x,0,-13.53,4.7,7.74,.19,.201)
    hang(s*4.06,0,-13.17,3.59,6.09,rose)
    hang(s*10.93,0,-13.25,2.59,16.8,scarlet)
    hang(s*9.62,7.69,-13.23,2.87,9.14,indigo)
    hang(s*7.2,7.7,-13.17,2.2,9.23,rose)
    pool(w,'#677ced',x,.027,-12.8,3.8,5.72,.24)
    for(const [i,c] of [rose,'#da5854',indigo].entries()){
      // Raise the centre panel clear of the Fountain arch and its mirage.
      const sill=s>0&&i===1?5.39:0
      hang(s*(3.92+i*3.1),sill,13.21,3.19,16.73-sill,c,pi)
    }
  }
  hang(0,5.62,13.29,4.77,11.3,plum,pi)
}

function vault(w:World,light:{value:number}){
  const gold=w.mat('#c28c54','metal',.137)
  const red=w.mat('#a62346','plaster',.167)
  const magenta=w.mat('#7a295e','plaster',.13)
  const roof=new T.SphereGeometry(1,100,36,0,TAU,0,pi/2)
  const cupola=new T.ShaderMaterial({
    side:T.BackSide,uniforms:{warmth:light},vertexShader:`
    varying vec3 d;
    void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
    varying vec3 d; uniform float warmth;
    void main(){
      float a=atan(d.x,d.z);
      float pleat=cos(a*120.);
      float fold=(.9+.105*pleat)*(.772+.17*cos(a*12.)+.081*cos(a*24.));
      vec3 wall=mix(vec3(.092,.014,.139),vec3(.343,.019,.042),smoothstep(.0,.44,d.y));
      wall*=mix(fold,1.,smoothstep(.33,.66,d.y));
      wall+=vec3(.13,.009,.007)*exp(-pow(abs(d.y-.57)*42.,2.));
      wall+=vec3(.32,.107,.022)*(.38+warmth)*pow(d.y,3.);
      gl_FragColor=vec4(wall,1.);
    }`
  })
  const dome=w.mesh(roof,cupola,0,16.72,0)
  dome.castShadow=false;dome.scale.set(11.13,6.08,11.13)
  const ceiling=new T.Shape()
  ceiling.moveTo(-12,-14);ceiling.lineTo(-12,14);ceiling.lineTo(12,14);ceiling.lineTo(12,-14);ceiling.closePath()
  const hole=new T.Path()
  hole.absarc(0,0,11.081,0,TAU,false);ceiling.holes.push(hole)
  const soffit=w.mesh(new T.ShapeGeometry(ceiling,80),magenta,0,16.72,0)
  soffit.rotation.x=pi*.5;soffit.castShadow=false
  for(const [r,y,t,m] of [[11.01,16.62,.27,red],[10.76,16.77,.061,gold],[10.94,17.41,.145,red],[9.1,20.23,.078,red]] as const){
    ring(w,m,0,y,0,r,t).castShadow=false
  }
  const bulb=incandescent(w,light)
  for(let i=0;i<3;i++){
    const x=sin(i*TAU/3)*2.86,z=-cos(i*TAU/3)*2.86
    const orb=w.mesh(new T.SphereGeometry(1,52,38),bulb,x,18.55,z)
    orb.scale.setScalar(.84)
    orb.name='Aureole '+(i+1)
    orb.castShadow=false;orb.userData.live=true
    w.glow('#ffb842',x,18.55,z,8.71,.69)
    w.point('#ff9c24',x,18.6,z,56,11.2)
    w.orbits.push(orb)
    w.round(x,z,.85,17.57,19.5)
    w.tick(t=>{orb.position.y=18.55+sin(t*.673+i*2.094)*.087})
    shaft(w,[x,18.3,z],[0,.068,0],1.53,'#ffb74c',.147,light,true)
  }
  risingDust(w,light)
}

export function emerge(w:World){
  w.bounds=[-11.19,11.19,-13.28,13.28]
  // The gallery is a second walkable surface. Visitors who rise above
  // its rail can settle behind the witnesses and look across the nave.
  w.floor=(x,z)=>z< -9.83&&Math.abs(x)<5.96&&w.camera.position.y>5.85?ledge-.011:0
  w.ceiling=(x,z)=>{
    if(z< -9.73&&Math.abs(x)<6.13&&w.camera.position.y<5.85)return 5.42
    // At the rim the cornice is the roof. Elsewhere levitation stops just
    // under the pendant globes: from above them their glare and the bare
    // dome take the frame; from beneath, the hall is a wheel around the sun.
    return x*x+z*z>104?16.5:17.5
  }
  w.fog('#1d0a22',17.2,43)
  w.light('#dfd4ff','#de6b5b',.647,'#b1beff',1.83,[-6,16,-7])
  const light={value:0}
  const wall=w.mat('#281627','plaster',.17)
  for(const s of sides){
    w.box(wall,s*11.96,8.43,0,.32,16.86,28).castShadow=false
    w.box(wall,0,8.43,s*14.05,24,16.86,.31).castShadow=false
  }
  w.gate('masks',7.05,0,12.4,'#ffb77a',3.38,4.7,pi)
  w.gate(w.prev,0,0,12.94,'#dc895f',3.58,4.87,pi)
  w.gate(w.next,0,0,-12.94,'#97a5f2',3.58,4.82)
  w.gate(w.links[0],-10.95,0,0,'#e8ac55',3.65,5.07,pi/2)
  w.gate(w.links[1],10.95,0,0,'#eb7c6f',3.65,5.07,-pi/2)
  for(const s of sides){
    pool(w,s<0?'#ab96ee':'#eb8859',0,.018,s*12.69,2.72,4.27,.14)
    pool(w,s<0?'#f6ce65':'#ec807a',s*10.86,.018,0,3.8,2.54,.12)
  }
  const hang=hangings(w)
  gallery(w,hang)
  beams(w,hang)
  assemblyFloor(w,light)
  vault(w,light)
  const jewels=['#e86930','#efba32','#e83954','#96438e','#9ec453','#fa9649','#e2a330','#e38ac9',
    '#606fcd','#e06774','#bd4f31','#94adf7','#cf435d','#c56883','#786ac1','#f37837']
  for(let i=0;i<16;i++){
    const a=(i+.5)*TAU/16,x=5.23*sin(a),z=5.23*cos(a)
    w.figure(x,0,z,jewels[i],a+pi,undefined,1.085+.123*w.rand())
    w.round(x,z,.39,0,2.31)
  }
  w.point('#ffd582',0,1.13,0,39,10.37)
  w.point('#ed7849',-1,4.56,11.12,43,9.34)
  w.point('#7b87ff',5.51,3.98,2.83,33,8.87)
  w.point('#ff6d43',-6.64,4.09,-2.36,32,8.67)
  w.tick((t,dt)=>{
    const p=w.camera.position
    const d=Math.hypot(p.x,p.z)
    const energy=1-T.MathUtils.smoothstep(d,1.84,3.26)
    const r=t-w.resonance.start
    const extra=r>0&&r<4?sin(r*pi/4):0
    // The camera turns toward the bulbs midway up. Let the individual
    // amber cores read before the final three haloes overlap.
    const u=w.ascendancy
    // A resonance from anywhere in the hall half-wakes the vault: a hint
    // of what standing at the centre does.
    const invitation=energy*(.89-.45*u)+extra*(1-u)**3*Math.max(energy,.55)
    light.value=T.MathUtils.damp(light.value,invitation+1.79*u**6,2.52,dt)
  })
  w.start=[0,1.67,10.61]
  w.look=[0,3.17,-4]
  w.fov=61
  w.path=[w.start,[.1,1.69,7.94],[0,1.77,5.17],[.4,2.44,2.2],[-.02,3.72,.35],[-1.88,6.92,.1],
    [-3.65,9.13,2.63],[-.37,10.3,6.7],[3.56,8.61,4.31],[3.39,7.79,-2.77],[.36,7.63,-6.59],
    [-.34,5.36,-5.27],[.05,2.11,-6.58],[0,1.69,-9.4],[0,1.67,-12.94]]
  w.gaze=[w.look,[.4,1.88,-1],[0,1.1,-.41],[-.71,.83,-2],[-.26,2,-5],[2,1.75,0],[1,.68,-2],[0,.34,0],
    [0,4.6,-7.1],[0,7.51,-10.65],[0,7.89,-10.39],[0,5.89,-10],[0,2.73,-12],[0,2.1,-13.88],[0,1.7,-16]]
  w.sound('hum',0,18,0,.62)
  w.sound('wind',-5.31,11.9,-4.23,.22)
}
