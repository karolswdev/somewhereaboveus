import {activity,damask,dust,lens,pillar,shaft} from '../materials/crown'
import * as T from 'three'
import {vestment} from '../materials/drapery'
import {vert,noise} from '../materials/surfaces'
import {aperture} from './interiorSky'
import type {World,Pt} from '../world'
import {pi, sides, robes, room, pool, pane, ring, pot, flat, shade} from './interiorForms'

// Treat the arches as windows onto one horizon. Every ridge and forest layer
// is sampled at a different distance, so closer treetops move on the stairs.
function twilight(){
  return new T.ShaderMaterial({
    vertexShader:vert,fragmentShader:/* glsl */`
    varying vec3 wp;
    ${noise}
    float treeline(vec2 p,float scale,float seed){
      float x=p.x*scale+seed;
      float ground=.021*sin(7.*p.x+seed)+.037*fb(vec2(p.x*3.,seed));
      float forest=1.-smoothstep(.0,.015,p.y-ground);
      float aa=max(.023,fwidth(x));
      for(int i=-1;i<=1;i++){
        float k=floor(x)+float(i);
        float offset=hash(vec2(k,seed));
        float dx=x-k-.2-.59*offset;
        float size=.7+hash(vec2(seed,k))*.91;
        float y=(p.y-ground)*scale/size;
        float tier=fract(4.*y+offset);
        float branch=.48+.124*cos(28.*y+offset)+.22*abs(tier-.47);
        branch*=.56+.51*n(vec2(21.*dx,18.*y));
        float width=branch*size*pow(max(0.,1.-y*.41),.76);
        float stem=.042*size*(1.-smoothstep(1.7,2.38,y));
        float tip=smoothstep(2.34,2.49,y);
        float fill=1.-smoothstep(-aa,aa,abs(dx)-max(stem,width));
        forest=max(forest,fill*(1.-tip));
      }
      return forest;
    }
    void main(){
      vec3 ray=normalize(wp-cameraPosition);
      vec2 p=vec2(atan(ray.z,abs(ray.x)),asin(ray.y));
      float polar=smoothstep(.35,1.26,abs(p.x));
      vec3 horizon=mix(vec3(1.,.72,.56),vec3(1.53,.81,.39),polar);
      vec3 high=mix(vec3(.19,.13,.61),vec3(.39,.15,.46),polar);
      vec3 sky=mix(horizon,high,smoothstep(.075,.57,p.y));
      float cloud=fb(vec2(p.x*5.,p.y*26.));
      sky+=vec3(.3,.18,.23)*smoothstep(.48,.75,cloud);
      vec2 star=p*71.;
      float pin=hash(floor(star));
      sky+=vec3(.8,.68,1.)*step(.986,pin)*(1.-smoothstep(.0,.18,length(fract(star)-.5)));
      vec2 observer=vec2(cameraPosition.z,cameraPosition.y-1.67);
      for(int i=0;i<3;i++){
        float k=float(i);
        vec2 q=p+observer/(184.-61.*k);
        float ridge=.158-.049*k+.182*(fb(vec2(q.x*7.,13.*k+2.))-.5);
        ridge+=.018*sin(q.x*21.+5.*k);
        float mist=smoothstep(0.,.16,ridge-q.y);
        vec3 granite=mix(vec3(.33,.253,.489),vec3(.083,.047,.186),k*.49);
        granite+=vec3(.22,.122,.18)*mist;
        sky=mix(sky,granite,1.-smoothstep(-.004,.004,q.y-ridge));
      }
      vec2 q=p+observer/49.;
      sky=mix(sky,vec3(.106,.066,.19),treeline(q+vec2(0.,.062),41.,3.));
      q=p+observer/27.;
      sky=mix(sky,vec3(.033,.019,.081),treeline(q+vec2(0.,.092),21.,48.));
      gl_FragColor=vec4(sky,1.);
    }`
  })
}

// A spiral stair seen in perspective, swept around a changing center-line.
export function lobby(w:World){
  room(w,11,13,9.5,'#744351',w.mat('#c7bbc3','check'))
  w.light('#c0b9fd','#efa176',.92,'#ffb986',1.37,[6,13,-4])
  w.fog('#1f1530',17,39)
  w.start=[-2.65,1.67,9.3];w.look=[.12,2,-1];w.fov=64
  w.path=[w.start,[.45,1.7,5.5],[3.3,1.8,3],[4.35,1.71,.1],[4.94,2.77,-2.5],[5,4.2,-5.34],[3.77,5.67,-8.4],[3.6,5.67,-11.72]]
  w.gate(w.prev,0,0,11.72,'#eaa4dd',3,4,pi)
  w.gate(w.links[0],-9.73,0,-1,'#ffb968',3,4.5,pi/2)
  w.gate(w.next,3.55,4,-11.72,'#c7caff',3,4.42)
  w.sound('pool',-1,.5,.5,.73)
  w.sound('hum',3,7,-4,.56)
  w.water(-1,.11,.5,6.3,6.3,'#467fd6',true)
  ring(w,'#cbd4e4',-1,.1,.5,3.15,.17)
  ring(w,'#72435a',-1,.1,.5,3.38,.06)
  w.round(-1,.5,3.34)
  const horizon=twilight()
  w.box('#79679d',4.45,4.63,-12.94,12.95,9.55,.09)
  for(const s of sides){
    for(const z of [-8,-2,4,9]){
      const x=4.5*s
      const r=z===-8?3.7:1.75, c=z===-8?'#898cff':'#d7fdea'
      lens(w,x,9.43,z,r*.86,c,0,pi/2)
      if(z===-8)shaft(w,[x,9.26,z],[x*.37,0,z+7],1.2,2.77,'#aaaaff',activity(w,.14))
    }
    for(const z of [-6.5,0,6.5]){
      if(z===0&&s===-1)continue
      const x=s*10.91
      const yaw=-pi*s/2
      w.mist('#cfa4de',x*.965,1.96,z,3.8,1.62,.24)
      dust(w,[x*.95,2.4,z],[.36,3.7,3.6],'#ffde82',98,.08)
      pane(w,horizon,x,0,z,4.13,6.46,yaw)
      w.arch('#b96152',x,0,z,4.13,6.46,.33,.72,yaw)
    }
  }
  w.ball(w.mat('#fe713a','ceramic',.13),-6,2.06,-11.12,1.38)
  w.cyl('#a25c41',-6,.36,-11.12,.96,1.06,.72,36)
  w.round(-6,-11.12,1.38)
  shade(w,-6,.021,-11.12,2.08,1.6)
  pot(w,-6,0,-5.25,1.26);pot(w,7.7,0,4)
  w.point('#839cff',3,6,-5.5,88,11)
  w.point('#a7d7ff',-1,4,2,27,11)
  w.point('#f97c39',-6,2.77,-8,29,12)
  const spine=(t:number)=>3.7+1.69*Math.sin(t*pi)
  const track:Pt[]=[]
  for(let i=0;i<24;i++){
    const t=(i+.5)/24,x=spine(t),y=(i+1)/6,z=-t*8
    const width=2.97+1.36*(1-t)**4
    w.box('#dcd0db',x,y-.122,z,width,.244,.44)
    w.box('#573c55',x,y-.08,z+.23,width,.155,.05)
    w.box(flat(w,'#ffb566',1.22),x,y-.021,z+.26,width,.048,.054)
    for(const s of sides){
      const edge=x+s*width/2
      w.solid(edge,z,.097,.36)
      const coil=w.mesh(new T.TorusGeometry(.136,.019,6,16),w.mat('#efac68','metal',.34),edge,y+.45,z)
      coil.scale.y=2.31;coil.rotation.y=pi/2
      if(s===1){w.cyl('#b78175',edge,y+.45,z,.022,.022,.9,8);continue}
      w.cyl('#b78175',edge,y+.45,z,.022,.022,.9,8)
      track.push([edge,y+.91,z])
    }
  }
  const gilt=w.mat('#f4ba79','metal',.26)
  w.tube(gilt,track,.06,57)
  w.tube(gilt,track.map(([x,y,z],i)=>[x+2.97+1.36*(1-(i+.5)/24)**4,y,z]),.06,57)
  w.tube(gilt,track.map(([x,y,z])=>[x,y-.81,z]),.042,57)
  w.solid(3.7,-8,3,.12,-1,3.97)
  w.box('#b496b8',3.65,3.8,-10.5,5,.4,5)
  w.arch('#a188aa',3.65,0,-8.28,3.95,3.63,.43,.55)
  for(const s of sides) w.solid(3.65+s*2.19,-8.28,.45,.57,-1,3.99)
  shade(w,3.65,.024,-8.63,4.35,5.25)
  shade(w,-1,.017,.5,4.75,4.51)
  for(let i=0;i<3;i++){
    const x=-9.25+3.26*i
    lens(w,x,4.93,-12.86,1.29,['#8baff1','#ffbc75','#8baff1'][i])
    shaft(w,[x,4.93,-12.46],[x*.38,.12,.34],.66,1.79,i===1?'#ffc784':'#829dff',activity(w,.21))
  }
  for(const s of sides){
    w.solid(3.65+2.41*s,-10.5,.18,5,4.6)
    w.box('#e2bad3',3.65+2.41*s,4.49,-10.5,.18,.98,5)
    w.solid(3.65+1.97*s,-8,.97,.15,4.6)
    w.box('#e2bad3',3.65+1.97*s,4.49,-8,.97,.98,.15)
  }
  w.floor=(x,z)=>{
    if(z<=-8 && w.camera.position.y>4 && Math.abs(x-3.65)<2.5)return 4
    const t=-z/8
    return t>0 && t<=1 && Math.abs(x-spine(t))<1.53+.68*(1-t)**4?t*4:0
  }
  w.figure(-5,0,5,'#d78445',1.4)
}

function lattice(w:World,x:number,y:number,z:number,r:number,h:number,c:string){
  pane(w,aperture(w,'solar',[.36,2.18,-13.24],.077,c),x,y,z,2*r,h)
  w.arch('#7c594d',x,y,z,2*r,h,.096,.14)
  for(let i=-2;i<=2;i++){
    const l=h-r+Math.sqrt(1-i*i/9)*r
    w.box('#5d4a50',x+i*r/3,y+l/2,z+.065,.041,l,.06)
  }
  for(let i=0;i<=6;i++){
    const l=2*Math.sqrt(r*r-Math.max(0,i*r/3-h+r)**2)
    w.box('#5d4a50',x,y+i*r/3,z+.07,l,.039,.06)
  }
}

export function suite(w:World){
  room(w,7,9,6.3,'#76412a',w.mat('#a06048','terrazzo'),'#635346')
  w.light('#ffbd87','#a38693',.74,'#b3b6ff',1.16,[-4,3,-7])
  w.fog('#4c3440',9,34)
  w.start=[-2.83,1.67,4.32];w.look=[.34,2.42,-8.9];w.fov=48
  w.path=[w.start,[-2.2,1.72,-1],[-1.85,1.81,-3.18],[1,1.65,-4.33],[3.13,1.7,-4.35],[6,1.67,-4.45]]
  w.gate(w.prev,0,0,8,'#968cda',3,4,pi)
  w.gate(w.next,6,0,-4.45,'#d08c51',3.1,4.2,-pi/2)
  w.sound('wind',-2,3,-8,.48)
  w.sound('hum',3,3,2,.22)
  lattice(w,-2,.61,-8.96,2.02,4.98,'#a4a2ef')
  for(const s of sides){
    damask(w,'#ce6944',-2+3.46*s,0,-8.37,3.11,6.27)
    for(const h of [.22,5.91,6.12]){
      const trim=w.mat('#df9354','metal',.26)
      w.box(trim,0,h,s*8.81,14,.082,.23)
      w.box(trim,s*6.86,h,0,.19,.082,17.62)
    }
    for(const z of [-.9,5]){
      w.ball('#955546',s*6.92,3.67,z,.21,.56,.56)
      w.ball(flat(w,'#ffe7a4',1.35),s*6.75,3.67,z,.3,.49,.49)
      w.glow('#e8a263',s*6.59,3.67,z,3,.5)
    }
  }
  for(let i=0;i<3;i++){
    const x=-2+1.33*(i-1)
    shaft(w,[x,4.1,-8.81],[x+3.68,-.53,1.45],.47,1.42,'#ffbd68',activity(w,.32),'#ff7186')
    pool(w,'#ffbd73',x+3.21,.04,-1,1.63,4.6,.59,.42)
  }
  dust(w,[-.59,2.58,-4.58],[7,4.95,9],'#ffce87',887,.11)
  pillar(w,3.6,0,-7.41,.63,1.37)
  w.round(3.6,-7.41,.58)
  w.ball(flat(w,'#ffcb8b',1.54),3.6,1.98,-7.41,.62)
  w.glow('#ffb655',3.6,1.98,-7.41,3.5,.48)
  w.point('#ff894b',3.63,2.22,-7.25,8,6)
  pot(w,-5.68,0,1.4,1.08);pot(w,5,0,3.35,.96)
  w.point('#b8c2ff',-2,2.66,-7.4,17,12)
  w.point('#fba657',6,3,-1,8,6)
  w.point('#fac77f',-5,3,5,12,7)
  pool(w,'#9b93ff',-.43,.04,-4,4.8,8,.24,.37)
  // Second wall of the suite, beyond the sunlit floor.
  for(const s of sides){
    damask(w,'#9c4938',3.9*s,0,8.48,4.05,6.27,pi)
    w.figure(3.7*s,0,6.37,robes[s+2],0)
    w.figure(2.4*s,0,6.96,robes[4+s],0)
  }
  w.mesh(new T.CircleGeometry(.97,72),aperture(w,'lunar',[0,3.55,9],.051,'#263887'),0,5.23,8.86).castShadow=false
  w.point('#b5bdff',1.57,3.6,7.23,27,8)
}

function dress(w:World,x:number,y:number,z:number,h:number,c:string,yaw:number,index:number,mannequin=false){
  const style=mannequin?(index%2?'Train':'Vigil'):'Gown'+index%5
  const robe=vestment(w,style,c)
  robe.position.set(x,y,z)
  robe.scale.set(1,mannequin?h/1.58:h/2.5,mannequin?1:.86)
  robe.rotation.y=yaw
  w.scene.add(robe)
  if(mannequin){
    w.tick(()=>robe.rotation.x=.114*w.witness.value)
    return
  }
  const top=y+h
  const shoulder=(r:number):Pt=>[x+r*Math.cos(yaw),top-.193,z-r*Math.sin(yaw)]
  w.tube(w.mat('#995937','wood'),[shoulder(-.35),[x,top+.018,z],shoulder(.35)],.032,8)
  const brass=w.mat('#eabb81','metal')
  w.tube(brass,[[x,top,z],[x,3.126,z],[x+.05,3.21,z],[x+.114,3.22,z],[x+.155,3.14,z],[x+.15,3.106,z]],.013,8)
}

export function wardrobe(w:World){
  const spot=w.point('#ffae60',0,2.83,-15.58,2,7)
  let singing=false
  w.tick((t,dt)=>{
    const p=w.camera.position
    const focus=(1-T.MathUtils.smoothstep(p.z,-12,6))*(1-T.MathUtils.smoothstep(Math.abs(p.x),1.41,4))
    const heat=w.witness.value=T.MathUtils.damp(w.witness.value,focus,2,dt)
    spot.intensity=2+heat*14+w.resonance.pulse.value*12
    if(heat>.68&&!singing){w.play('witness',{x:0,y:2,z:-9},.8);singing=true}
    if(heat<.32)singing=false
  })
  for(const z of [-1,3,7])shaft(w,[-.88,4.28,z],[1.68,-.12,z+3.1],.38,1.13,'#ffcca9',activity(w,.23))
  dust(w,[0,2,3],[4,4,19],'#ffe4b2',595,.1)
  room(w,5.25,18,4.65,'#35253c',w.mat('#605a69','cloth'),'#181120')
  w.light('#c2baf4','#dc8265',.68,'#f3d9b2',1.41,[6,9,1])
  w.fog('#20162e',16,49)
  w.start=[0,1.42,12];w.look=[0,1.59,2];w.fov=57
  w.path=[w.start,[.83,1.52,6],[-.7,1.58,0],[.44,1.65,-7],[-.55,1.63,-12],[1.84,1.67,-14.5],[4.3,1.67,-14.63]]
  w.gate(w.prev,0,0,16.9,'#b096df',3,3.9,pi)
  w.gate(w.next,4.3,0,-14.63,'#e89861',2.93,3.93,-pi/2)
  w.sound('hum',1,4,7,.6)
  const c=['#de8148','#94a7dc','#d3838a','#ffca9b','#ede0ca','#8dba98']
  for(const s of sides){
    const x=s*3
    w.box('#71402f',3.59*s,3.64,6,3.28,.62,16)
    w.box('#241a25',4.66*s,1.68,6,.47,3.39,16)
    w.box('#e4b491',x+s*.09,3.14,6,.064,.064,16)
    w.solid(s*3.92,6,3.12,16)
    for(let i=0;i<36;i++){
      const h=2.74-w.rand()*.5
      dress(w,x+s*.09-.09,2.91-h,-1.7+i*.43,h,c[Math.floor(w.rand()*6)],-s*(.35+w.rand()*.23),i)
    }
    for(let i=0;i<8;i++)shade(w,x,.021,-1+i*2,1.12,2.26)
    for(let i=0;i<8;i++){
      const a=s*(1.79+w.rand()*1.26),z=-3.6-i*1.1
      dress(w,a,.25,z,2.36,robes[i%6],-.64*s,i,true)
      w.cyl('#a09793',a,.21,z,.037,.037,.34,8)
      w.cyl('#241832',a,.04,z,.53,.53,.08,16)
      w.round(a,z,.49)
    }
    w.cyl('#da733c',s*3,1.22,-16.9,.83,.83,2.44)
    w.ball('#da733c',s*3,2.42,-16.9,.83)
    w.round(s*3,-16.9,.84)
  }
  for(let i=0;i<14;i++)for(let j=-1;j<2;j++){
    const m=w.rand()<.4?flat(w,'#b0c1ff',1.05):w.mat('#695d6e')
    w.box(m,j*1.65,4.32,-1.5+i*1.15,1.61,.3,1.11).castShadow=false
  }
  for(let j=0;j<3;j++)w.box(['#b46064','#ce8b40','#9682a1'][j],j-.99,.014,5,1,.022,10)
  w.cyl('#dcba6a',0,.035,9,1.33,1.33,.02,48)
  w.cyl('#dcba6a',0,.035,.25,1.33,1.33,.02,48)
  const tex=new T.TextureLoader().load(new URL('./interior-portrait.jpg',import.meta.url).href)
  tex.colorSpace=T.SRGBColorSpace
  w.box('#d7a67a',0,2.24,-17.71,2.57,4.07,.15)
  w.box('#3c3989',0,2.29,-17.94,10.46,4.62,.08)
  for(const s of sides){
    const swash=new T.Shape()
    swash.moveTo(0,0)
    swash.bezierCurveTo(2.85*s,.2,2.8*s,2.25,5.15*s,2.6)
    swash.lineTo(s*5.15,0);swash.closePath()
    w.mesh(new T.ShapeGeometry(swash),s===1?'#669857':'#996a9a',0,0,-17.79)
    w.ball(w.mat(s===1?'#89b85e':'#c099a4','plaster',.16),2*s,.03,-16.73,1.37,.59,.9)
    w.round(2*s,-16.73,1.11)
  }
  for(let i=0;i<5;i++){
    const patch=new T.PlaneGeometry(10.49,.62,52,1)
    const p=patch.attributes.position
    for(let j=0;j<p.count;j++)p.setY(j,p.getY(j)+.57*Math.cos(p.getX(j)*.41))
    w.mesh(patch,w.mat(robes[i],'cloth',.14),0,.017,-13.75+i*.62).rotation.x=-pi/2
  }
  const portrait=new T.MeshBasicMaterial({map:tex})
  w.mesh(new T.PlaneGeometry(2.38,3.88),portrait,0,2.24,-17.62)
  w.tick(()=>{
    const warmth=w.witness.value+.32*w.resonance.pulse.value
    portrait.color.setRGB(.88+.46*warmth,.85+.21*warmth,.94-.08*warmth)
  })
  w.point('#9eacff',-.6,3.86,9,13,9)
  w.point('#ffcaaa',1.62,3.45,0,18,8)
  w.point('#9688ff',-.85,3.7,-8,27,10)
  w.point('#da99ee',0,3,-14,13,10)
}
