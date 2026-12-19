import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {vestment} from '../materials/drapery'
import {vert,noise} from '../materials/surfaces'
import {aperture} from './interiorSky'
import type {World,Pt} from '../world'
import {pi, sides, robes, room, pool, pane, ring, pot, flat, shade} from './interiorForms'
import {kit,cast,gilt,travertine,finish,brassTone,motes,causticPanel,lightCurtain,lightCone} from '../materials/crown'
import {shaft} from '../materials/hallLight'
import {spectralCaustic,alabaster,frostedLens,velvet,parquet,wash,graze,grazePlane} from './privateCrown'

// Treat the arches as windows onto one horizon. Every ridge and forest layer
// is sampled at a different distance, so closer treetops move on the stairs.
function twilight(w:World,veil=false,across=veil){
  return new T.ShaderMaterial({transparent:veil,depthWrite:!veil,
    uniforms:{tm:w.u.tm,bloom:w.resonance.bloom},
    vertexShader:vert,fragmentShader:/* glsl */`
    varying vec3 wp;uniform float tm,bloom;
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
      vec2 p=vec2(${across?'atan(ray.x,abs(ray.z))':'atan(ray.z,abs(ray.x))'},asin(ray.y));
      float cover=0.;
      float polar=smoothstep(.35,1.26,abs(p.x));
      vec3 horizon=mix(vec3(1.,.72,.56),vec3(1.53,.81,.39),polar);
      vec3 high=mix(vec3(.19,.13,.61),vec3(.39,.15,.46),polar);
      vec3 sky=mix(horizon,high,smoothstep(.075,.57,p.y));
      float cloud=fb(vec2(p.x*5.,p.y*26.));
      sky+=vec3(.3,.18,.23)*smoothstep(.48,.75,cloud);
      vec2 star=p*71.;
      float pin=hash(floor(star));
      sky+=vec3(.8,.68,1.)*step(.986,pin)*(1.-smoothstep(.0,.18,length(fract(star)-.5)));
      vec2 observer=vec2(cameraPosition.${across&&!veil?'x':'z'},cameraPosition.y-1.67);
      for(int i=0;i<3;i++){
        float k=float(i);
        vec2 q=p+observer/(184.-61.*k);
        float ridge=.158-.049*k+.182*(fb(vec2(q.x*7.,13.*k+2.))-.5);
        ridge+=.018*sin(q.x*21.+5.*k);
        float mist=smoothstep(0.,.16,ridge-q.y);
        vec3 granite=mix(vec3(.33,.253,.489),vec3(.083,.047,.186),k*.49);
        granite+=vec3(.22,.122,.18)*mist;
        float rock=1.-smoothstep(-.004,.004,q.y-ridge);
        sky=mix(sky,granite,rock);cover=max(cover,rock*${veil?'step(1.5,k)':'1.'});
        // Night mist pooling in each valley and drifting between the ridges.
        float bank=fb(vec2(q.x*5.+tm*(.011+.006*k)+7.*k,q.y*24.-tm*.004));
        float lie=exp(-pow((q.y-ridge+.035)*26.,2.))*smoothstep(.36,.78,bank);
        sky+=vec3(.36,.38,.62)*lie*(.5+.3*bloom);cover=max(cover,lie*.8);
      }
      vec2 q=p+observer/49.;
      sky=mix(sky,vec3(.106,.066,.19),treeline(q+vec2(0.,.062),41.,3.));
      q=p+observer/27.;
      float near=treeline(q+vec2(0.,.092),21.,48.);
      sky=mix(sky,vec3(.033,.019,.081),near);
      cover=max(cover,max(near,treeline(p+observer/49.+vec2(0.,.062),41.,3.)));
      // Fireflies among the nearer trees: each wanders its own cell and blinks.
      for(int i=0;i<2;i++){
        float k=float(i);
        vec2 g=(p+observer/(38.-13.*k))*vec2(34.,52.)*(1.+.6*k),cell=floor(g);
        float h=hash(cell+31.*k);
        vec2 at=.5+.3*vec2(sin(tm*(.21+.3*h)+h*40.),cos(tm*(.17+.26*h)+h*17.));
        float blink=pow(.5+.5*sin(tm*(.5+h)+h*90.),3.);
        float fly=exp(-dot(fract(g)-at,fract(g)-at)*110.)*step(.8,h)*blink;
        fly*=smoothstep(-.17,-.1,p.y)*(1.-smoothstep(-.02,.07,p.y));
        sky+=mix(vec3(1.,.86,.5),vec3(.7,.8,1.),hash(cell+3.))*fly*(1.6+2.*bloom);cover=max(cover,fly);
      }
      gl_FragColor=vec4(sky,${veil?'cover':'1.'});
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
  const horizon=twilight(w)
  w.box('#79679d',4.45,4.63,-12.94,12.95,9.55,.09)
  // The wall you arrive through opens on the same dusk as the flanks.
  const dusk=twilight(w,false,true)
  for(const x of [-6.3,6.3]){
    pane(w,dusk,x,0,12.99,4.13,6.46,pi)
    w.arch('#b96152',x,0,12.99,4.13,6.46,.33,.72,pi)
  }
  const stone=finish(w,'rotunda stone',{rough:.66,glow:.05}),brass=gilt(w)
  const reveals=kit(w,'RoundReveal',stone,11,false)
  // Ceiling oculi: bevelled drums with frosted lenses that breathe moonlight.
  let lensIndex=0
  for(const s of sides){
    for(const z of [-8,-2,4,9]){
      const x=4.5*s
      const big=z===-8,r=(big?3.7:1.75)*.88, c=big?'#898cff':'#d7fdea'
      reveals(x,9.08,z,big?'#b9a8c9':'#c9b7c6',0,[r,1,r],pi)
      const drum=w.mesh(new T.CylinderGeometry(r*1.36,r*1.36,.42,64,1,true),'#8d7a96',x,9.29,z)
      drum.castShadow=false
      const lens=w.mesh(new T.CircleGeometry(r,64),frostedLens(w,c,.25*lensIndex++,big?.8:.86),x,9.495,z)
      lens.rotation.x=pi/2;lens.castShadow=false
      w.glow(c,x,8.7,z,r*2.4,.2)
    }
    for(const z of [-6.5,0,6.5]){
      if(z===0&&s===-1)continue
      const x=s*10.91
      const yaw=-pi*s/2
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
  const track:Pt[]=[],outer:Pt[]=[]
  const balusters=kit(w,'Baluster',brass,48,false),newels=kit(w,'Newel',stone,4)
  const treadLight=graze(w,'#ffc98f',.75,1.6)
  for(let i=0;i<24;i++){
    const t=(i+.5)/24,x=spine(t),y=(i+1)/6,z=-t*8
    const width=2.97+1.36*(1-t)**4
    w.box('#dcd0db',x,y-.122,z,width,.244,.44)
    w.box('#573c55',x,y-.08,z+.23,width,.155,.05)
    w.box(w.mat('#d9a765','metal',.3),x,y-.021,z+.26,width,.048,.054)
    // A concealed strip under each nosing grazes the riser below.
    w.box(flat(w,'#ffdcae',1.5),x,y-.056,z+.262,width-.16,.016,.02).castShadow=false
    grazePlane(w,treadLight,x,y-.05,z+.258,width-.1,.2,0,true)
    for(const s of sides){
      const edge=x+s*width/2
      w.solid(edge,z,.097,.36)
      // Filigree balusters turn with the curve of the stair.
      const lead=spine(t+.02)-spine(t-.02)
      balusters(edge-s*.07,y,z,i%2?'#d9a765':brassTone,Math.atan2(.32,lead),[1,1.01,1])
      ;(s===1?outer:track).push([edge-s*.07,y+.94,z])
    }
  }
  w.tube(w.mat('#c99657','metal',.3),track,.045,57)
  w.tube(w.mat('#c99657','metal',.3),outer,.045,57)
  for(const s of sides){
    const foot=3.7+1.69*Math.sin(pi/48)+s*2.1
    newels(foot,0,.32,'#e6d9e2',0,1.02);newels(3.7+s*1.42,4,-8.15,'#e6d9e2',0,.96)
    w.round(foot,.32,.18)
  }
  // Sculpted landings: a curtail step at the foot, a moulded lip at the head.
  w.cyl('#dcd0db',3.81,.03,.42,2.5,2.56,.06,64).castShadow=false
  ring(w,w.mat('#c99657','metal',.24),3.81,.062,.42,2.38,.018)
  w.box('#e7dbe4',3.65,4.03,-8.05,5.1,.07,.16)
  w.box(w.mat('#c99657','metal',.28),3.65,3.96,-7.97,5.1,.03,.03)
  grazePlane(w,treadLight,3.65,3.93,-7.99,4.8,.9,0,true)
  w.solid(3.7,-8,3,.12,-1,3.97)
  w.box('#b496b8',3.65,3.8,-10.5,5,.4,5)
  w.arch('#a188aa',3.65,0,-8.28,3.95,3.63,.43,.55)
  // The landing at the head of the stair was a bare slab. Inlaid in it now:
  // a dark stone disc ringed in brass, and round it the eight phases of the
  // moon, new at the stair and full before the gate.
  const medal=w.cyl(w.mat('#3d2a4e','terrazzo'),3.65,4.004,-10.35,1.9,1.9,.012,72)
  medal.castShadow=false
  for(const [r,t] of [[1.9,.022],[1.78,.01],[.62,.01]])ring(w,w.mat('#c99657','metal',.24),3.65,4.012,-10.35,r,t).castShadow=false
  const lit=flat(w,'#cfc8ee',.92),phases:T.BufferGeometry[]=[]
  for(let i=0;i<8;i++){
    const a=i*pi/4,x=3.65+1.2*Math.sin(a),z=-10.35+1.2*Math.cos(a)
    ring(w,w.mat('#c99657','metal',.24),x,4.012,z,.27,.008).castShadow=false
    if(!i)continue
    const full=1-Math.abs(i-4)/4,k=1-2*full,side=i<4?1:-1,moon=new T.Shape()
    for(let j=0;j<=24;j++){const b=-pi/2+j*pi/24;moon[j?'lineTo':'moveTo'](side*.25*Math.cos(b),.25*Math.sin(b))}
    for(let j=1;j<24;j++){const b=pi/2-j*pi/24;moon.lineTo(side*.25*k*Math.cos(b),.25*Math.sin(b))}
    phases.push(new T.ShapeGeometry(moon,1).rotateX(-pi/2).translate(x,4.013,z))
  }
  w.mesh(mergeGeometries(phases),lit).castShadow=false
  // The phases answer Dream Resonance: they fill with light while the note lasts.
  w.resonance.swell(1.5,lit)
  pool(w,'#aab4ff',3.65,4.016,-10.35,1.1,1.1,.3)
  for(const s of sides) w.solid(3.65+s*2.19,-8.28,.45,.57,-1,3.99)
  shade(w,3.65,.024,-8.63,4.35,5.25)
  shade(w,-1,.017,.5,4.75,4.51)
  // The back wall is lined so its three oculi can be cut deep: bevelled
  // reveals, frosted lenses with a hot heart and a halo at the rim.
  const lining=new T.Shape()
  lining.moveTo(-11,0);lining.lineTo(-1.2,0);lining.lineTo(-1.2,9.5);lining.lineTo(-11,9.5);lining.closePath()
  for(let i=0;i<3;i++){
    const x=-9.25+3.26*i,c=i===1?'#e9f58f':'#8f9dff'
    lining.holes.push(new T.Path().absarc(x,4.93,1.33,0,2*pi,true))
    reveals(x,4.93,-12.48,i===1?'#d6bcc4':'#b9a3c4',0,1,pi/2)
    w.mesh(new T.CircleGeometry(1,64),frostedLens(w,c,.5+.35*i,i===1?.92:.8),x,4.93,-12.885).castShadow=false
    w.glow(c,x,4.93,-12.3,4.2,i===1?.26:.2)
    pool(w,c,x,.03,-11.4,1.5,1.7,.2)
  }
  const face=w.mesh(new T.ShapeGeometry(lining,24),'#744351',0,0,-12.48)
  face.castShadow=false
  w.box('#744351',-1.2,4.75,-12.74,.04,9.5,.52).castShadow=false
  w.box(w.mat('#5a3344','plaster'),-6.1,.2,-12.43,9.8,.4,.1).castShadow=false
  // Indigo-silver light from the pool travels over walls and soffits.
  const ripple=spectralCaustic(w,.27,.026,true,'#9fb0ff'),soffit=spectralCaustic(w,.3,.022,true,'#c9d3ff')
  causticPanel(w,soffit,-1,9.06,.5,15,15,0,pi/2)
  causticPanel(w,ripple,-6.1,4.75,-12.45,9.8,9.5)
  causticPanel(w,ripple,3.65,3.4,-7.6,6,3.4,0,0)
  for(const s of sides){
    causticPanel(w,ripple,s*10.86,8,0,26,3.2,-s*pi/2)
    for(const z of [-9.8,-3.25,3.25,9.8])causticPanel(w,ripple,s*10.86,3.2,z,3.6,6.6,-s*pi/2)
    // Mist sits in the openings and fireflies wander in from the valley.
    for(const z of [-6.5,0,6.5]){
      if(z===0&&s===-1)continue
      lightCurtain(w,[s*10.5,0,z-2],[s*10.5,0,z+2],2.6,'#8b93d8','#c9cfff',.16,.7)
    }
    motes(w,{count:60,centre:[s*9.6,2.4,0],size:[2.2,4.4,19],tint:'#ffe7a0',tint2:'#b9c6ff',rise:.012,sway:.5,pixels:20,energy:.8,answer:1.6})
  }
  motes(w,{count:120,centre:[-1,3.4,.5],size:[9,6,9],tint:'#c9d3ff',tint2:'#8f9dff',rise:.03,sway:.3,pixels:18,energy:.45,answer:1.8})
  const moon=lightCone(w,-1,.5,9,.1,2.2,3.3,'#aab4ff','#dfe5ff',.1)
  w.tick(()=>{moon.power.value=.1+.5*w.resonance.bloom.value})
  w.resonance.heard(o=>w.play('shimmer',new T.Vector3(-1,2,.5).lerp(o,.4),.55))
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
  // The arch under the landing led to a bare wall. The undercroft now keeps
  // a small moon window, low in the wall, and one figure who has found it.
  const moonlight=w.mesh(new T.CircleGeometry(.7,56),frostedLens(w,'#f1e4bb',1.9,.82),3.65,1.9,-12.87)
  moonlight.castShadow=false
  w.mesh(new T.TorusGeometry(.75,.04,8,64),w.mat('#c99657','metal',.24),3.65,1.9,-12.86).castShadow=false
  w.mesh(new T.TorusGeometry(.93,.014,6,64),w.mat('#c99657','metal',.24),3.65,1.9,-12.865).castShadow=false
  w.glow('#f1e4bb',3.65,1.9,-12.55,3.4,.2)
  pool(w,'#f1e4bb',3.65,.03,-11.5,1.7,1.5,.2)
  w.figure(3.65,0,-11.05,'#b9a8dc',pi)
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
  room(w,7,9,6.3,'#76412a',parquet(w,'#8a5a40'),'#635346')
  w.light('#ffbd87','#a38693',.74,'#b3b6ff',1.16,[-4,3,-7])
  w.fog('#4c3440',9,34)
  w.start=[-2.83,1.67,4.32];w.look=[.34,2.42,-8.9];w.fov=48
  w.path=[w.start,[-2.2,1.72,-1],[-1.85,1.81,-3.18],[1,1.65,-4.33],[3.13,1.7,-4.35],[6,1.67,-4.45]]
  w.gate(w.prev,0,0,8,'#968cda',3,4,pi)
  w.gate(w.next,6,0,-4.45,'#d08c51',3.1,4.2,-pi/2)
  w.sound('wind',-2,3,-8,.48)
  w.sound('hum',3,3,2,.22)
  lattice(w,-2,.61,-8.96,2.02,4.98,'#a4a2ef')
  // Depth beyond the glass: a near ridge, two lines of firs that slide with
  // the visitor, and mist lying in the valley under the sun.
  pane(w,twilight(w,true),-2,.61,-8.945,4.04,4.98)
  // Heavy velvet, floor to ceiling. The edges nearest the window run thin
  // and take the sun through the pile.
  const hang=velvet(w,[-2,3.4,-8.7],'#ffb45e')
  const stone=travertine(w),brass=gilt(w),plaster=finish(w,'solarium plaster',{rough:.78,glow:.06})
  const mould=kit(w,'CrownMoulding',plaster,4,false)
  mould(-7,6.3,0,'#c99a7c',0,[1.5,1.5,18]);mould(7,6.3,0,'#c99a7c',pi,[1.5,1.5,18])
  mould(0,6.3,-9,'#c99a7c',-pi/2,[1.5,1.5,14]);mould(0,6.3,9,'#c99a7c',pi/2,[1.5,1.5,14])
  // A plaster rose and one alabaster pendant give the ceiling a centre.
  const lampLevel={value:.8},centre:Pt=[0,6.26,1.4]
  kit(w,'RoundReveal',plaster,1,false)(centre[0],centre[1],centre[2],'#c99a7c',0,[1.05,.55,1.05],pi)
  kit(w,'PendantGlobe',alabaster(w,'#ffc98a',lampLevel),1,false)(centre[0],5.6,centre[2],'#ffffff',0,1.35)
  kit(w,'PendantBrass',brass,1,false)(centre[0],5.6,centre[2],'#c08a4c',0,1.35)
  w.cyl(w.mat('#6d4c33','metal',.1),centre[0],5.93,centre[2],.035,.035,.66,8).castShadow=false
  w.glow('#ffb070',centre[0],4.6,centre[2],4.4,.3)
  // The pendant's light lies on the ceiling round the rose and thins toward
  // the cornice; each wall lamp throws a smaller pool above itself.
  const lampWash=pool(w,'#ff9c5c',centre[0],6.285,centre[2],5.6,5.6,.42)
  lampWash.rotation.x=pi/2
  for(const s of sides)for(const z of [-.9,5]){
    const spill=pool(w,'#ff9c5c',s*6.95,6.287,z,2.6,2.6,.3)
    spill.rotation.x=pi/2
  }
  // Levitation passes under the lamp rather than through it.
  w.ceiling=(x,z)=>Math.hypot(x-centre[0],z-centre[2])<1.05?3.55:6.3
  // A recessed cove behind the moulding washes the top of each wall.
  const cove=graze(w,'#ffb070',.3,1.5)
  for(const s of sides){
    grazePlane(w,cove,s*6.97,5.8,0,18,1.6,-s*pi/2,true)
    grazePlane(w,cove,0,5.8,s*8.97,14,1.6,s===1?pi:0,true)
    w.box(w.mat('#4a2a22','wood'),s*6.94,.14,0,.1,.28,18).castShadow=false
  }
  for(const s of sides){
    hang(-2+3.46*s,0,-8.6,3.1,6.3,'#c9794a')
    w.box(w.mat('#c99657','metal',.3),-2+3.46*s,6.02,-8.62,3.3,.06,.06).castShadow=false
    for(const z of [-.9,5]){
      w.ball('#955546',s*6.92,3.67,z,.21,.56,.56)
      w.ball(flat(w,'#ffe7a4',1.35),s*6.75,3.67,z,.3,.49,.49)
      w.glow('#e8a263',s*6.59,3.67,z,3,.5)
    }
  }
  // Angled golden-rose shafts through the mullions, heavy with dust.
  const sun={value:1}
  for(let i=0;i<3;i++){
    const x=-2+1.33*(i-1)
    shaft(w,[x,4.1-.5*Math.abs(i-1),-8.9],[x+3.3,0,-2.4],.95,i===1?'#ffc48a':'#ff9f9a',.4,sun).castShadow=false
    for(let j=0;j<4;j++){
      const patch=w.mesh(new T.PlaneGeometry(1.23,1.29),flat(w,'#a8745f',.86),x+.42+j*.68,.016,-7.76+1.6*j)
      patch.rotation.x=-pi/2
      const p=patch.geometry.attributes.position
      for(let k=0;k<p.count;k++)p.setX(k,p.getX(k)-p.getY(k)*.425)
      patch.castShadow=false
    }
  }
  pot(w,-5.68,0,1.4,1.08);pot(w,5,0,3.35,.96)
  motes(w,{count:170,centre:[-.2,2.1,-5.4],size:[5.2,4.2,6.4],tint:'#ffd9a0',tint2:'#ffb0a8',rise:-.012,sway:.22,pixels:22,energy:.9,answer:1.5})
  // A curved velvet banquette against the west wall, and a fluted travertine
  // plinth bearing an alabaster orb that keeps a little of the sun.
  const seat=cast(w,'Banquette',finish(w,'banquette',{rough:.82,glow:.07,tint:'#a04e55'}),-6.55,0,-2.6,1.05)
  seat.rotation.y=pi/2;seat.castShadow=seat.receiveShadow=true
  // Tall enough to stop a walker (eye 1.67 m); a levitating visitor clears it.
  w.solid(-5.9,-2.6,1.5,4.3,-1,2.3)
  shade(w,-5.6,.02,-2.6,1.6,2.4)
  const ember={value:1}
  cast(w,'FlutedPlinth',stone,4.7,0,-7.5).castShadow=true
  cast(w,'OrbCup',brass,4.7,0,-7.5)
  cast(w,'PendantGlobe',alabaster(w,'#ffbd80',ember),4.7,1.2+.75*.62+.3,-7.5,.62)
  w.glow('#ffab66',4.7,1.51,-7.5,2.6,.3)
  pool(w,'#ffab66',4.7,.03,-7.5,1.7,1.7,.3)
  shade(w,4.7,.021,-7.5,.75,.75)
  w.round(4.7,-7.5,.46,-1,1.9)
  w.tick(t=>{
    sun.value=1+.08*Math.sin(t*.21)+1.2*w.resonance.bloom.value
    ember.value=.74+.05*Math.sin(t*.6)
  })
  w.resonance.heard(()=>w.play('shimmer',new T.Vector3(-2,3,-8),.5))
  w.point('#ffc9a0',-2,2.66,-7.4,17,12)
  w.point('#fba657',6,3,-1,8,6)
  w.point('#fac77f',-5,3,5,12,7)
  pool(w,'#ffb08a',-.43,.04,-4,4.8,8,.24,.37)
  // Second wall of the suite, beyond the sunlit floor.
  for(const s of sides){
    hang(3.9*s,0,8.5,4.05,6.27,'#8f3d34',pi)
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
  if(mannequin)return robe
  const top=y+h
  const shoulder=(r:number):Pt=>[x+r*Math.cos(yaw),top-.193,z-r*Math.sin(yaw)]
  w.tube(w.mat('#995937','wood'),[shoulder(-.35),[x,top+.018,z],shoulder(.35)],.032,8)
  const brass=w.mat('#eabb81','metal')
  w.tube(brass,[[x,top,z],[x,3.126,z],[x+.05,3.21,z],[x+.114,3.22,z],[x+.155,3.14,z],[x+.15,3.106,z]],.013,8)
  return robe
}

export function wardrobe(w:World){
  room(w,5.25,18,4.65,'#35253c',w.mat('#605a69','cloth'),'#181120')
  w.light('#c2baf4','#dc8265',.68,'#f3d9b2',1.41,[6,9,1])
  w.fog('#20162e',16,49)
  w.start=[0,1.42,12];w.look=[0,1.59,2];w.fov=57
  w.path=[w.start,[.83,1.52,6],[-.7,1.58,0],[.44,1.65,-7],[-.55,1.63,-12],[1.84,1.67,-14.5],[4.3,1.67,-14.63]]
  w.gate(w.prev,0,0,16.9,'#b096df',3,3.9,pi)
  w.gate(w.next,4.3,0,-14.63,'#e89861',2.93,3.93,-pi/2)
  w.sound('hum',1,4,7,.6)
  const c=['#de8148','#94a7dc','#d3838a','#ffca9b','#ede0ca','#8dba98']
  const gowns:{robe:T.Mesh,x:number,z:number,h:number,yaw:number,phase:number}[]=[]
  const guardians:{robe:T.Mesh,home:number,to:number,z:number,attend:number}[]=[]
  for(const s of sides){
    const x=s*3
    w.box('#71402f',3.59*s,3.64,6,3.28,.62,16)
    w.box('#241a25',4.66*s,1.68,6,.47,3.39,16)
    w.box('#e4b491',x+s*.09,3.14,6,.064,.064,16)
    w.solid(s*3.92,6,3.12,16)
    for(let i=0;i<36;i++){
      const h=2.74-w.rand()*.5,tint=c[Math.floor(w.rand()*6)],yaw=-s*(.35+w.rand()*.23),gx=x+s*.09-.09
      gowns.push({robe:dress(w,gx,2.91-h,-1.7+i*.43,h,tint,yaw,i),x:gx,z:-1.7+i*.43,h,yaw,phase:i*.4+(s+1)*.9})
    }
    for(let i=0;i<8;i++)shade(w,x,.021,-1+i*2,1.12,2.26)
    for(let i=0;i<8;i++){
      const a=s*(1.79+w.rand()*1.26),z=-3.6-i*1.1
      guardians.push({robe:dress(w,a,.25,z,2.36,robes[i%6],-.64*s,i,true),home:-.64*s,to:Math.atan2(-a,-17.6-z),z,attend:0})
      w.cyl('#a09793',a,.21,z,.037,.037,.34,8)
      w.cyl('#241832',a,.04,z,.53,.53,.08,16)
      w.round(a,z,.49)
    }
    w.cyl('#da733c',s*3,1.22,-16.9,.83,.83,2.44)
    w.ball('#da733c',s*3,2.42,-16.9,.83)
    w.round(s*3,-16.9,.84)
  }
  // The ceiling grid is recessed: dark coffers between beams, and skylights
  // set deep in some of them that let diagonal shafts down onto the runner.
  const day={value:1},skylight=flat(w,'#c3d0ff',1.25)
  const rays:T.Mesh[]=[]
  for(let i=0;i<14;i++)for(let j=-1;j<2;j++){
    const lit=w.rand()<.4,x=j*1.65,z=-1.5+i*1.15
    w.box(lit?skylight:w.mat('#4b4152'),x,4.52,z,1.5,.06,1).castShadow=false
    if(lit){
      w.glow('#aebcff',x,4.3,z,2.1,.16)
      if((i+j)%2===0&&rays.length<9){
        const ray=shaft(w,[x,4.46,z],[x+1.15,0,z+.9],.5,i%3?'#c9d3ff':'#ffe2c4',.3,day)
        ray.castShadow=false;rays.push(ray)
        pool(w,i%3?'#aebcff':'#ffd9b0',x+1.15,.03,z+.9,.9,.75,.2)
      }
    }
  }
  const beam=w.mat('#5d5064')
  for(let i=0;i<=14;i++)w.box(beam,0,4.36,-2.075+i*1.15,4.95,.3,.13).castShadow=false
  for(let j=0;j<4;j++)w.box(beam,(j-1.5)*1.65,4.36,5.975,.13,.3,16.2).castShadow=false
  motes(w,{count:240,centre:[0,2.3,2],size:[4.6,4.4,30],tint:'#e6dcff',tint2:'#ffd9b8',rise:-.01,sway:.16,pixels:19,energy:.7,answer:1.6})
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
  w.mesh(new T.PlaneGeometry(2.38,3.88),new T.MeshBasicMaterial({map:tex}),0,2.24,-17.62)
  const lamps=[w.point('#9eacff',-.6,3.86,9,13,9),w.point('#ffcaaa',1.62,3.45,0,18,8),w.point('#9688ff',-.85,3.7,-8,27,10)]
  const levels=lamps.map(l=>l.intensity)
  w.point('#da99ee',0,3,-14,13,10)
  // The unraveling: walking the runner toward the portrait, the corridor
  // hushes, the museum light gathers on the bearded face, and the guardians
  // lean in to attend, nearest first.
  const hush={value:0},spot={value:0},glowing={value:0}
  const museum=w.point('#ffdcae',0,3.5,-15.4,0,9)
  shaft(w,[0,4.55,-15.3],[0,.3,-17.3],.85,'#ffe0b4',.2,spot).castShadow=false
  const halo=w.mesh(new T.PlaneGeometry(6.4,7),wash(w,'#ffc98a',glowing,'spot'),0,2.4,-17.58)
  halo.castShadow=false
  const pooled=pool(w,'#ffd09a',0,.035,-15.2,2.2,2.6,.36)
  let stage=0,gust=0
  w.resonance.heard(()=>{gust=1;w.play('shimmer',new T.Vector3(0,2.2,-17),.4)})
  w.tick((t,dt)=>{
    const visitor=w.camera.position
    const near=T.MathUtils.smoothstep(-visitor.z,-3,13)*(1-T.MathUtils.smoothstep(Math.abs(visitor.x),2.4,4.2))
    hush.value=T.MathUtils.damp(hush.value,near,near>hush.value?.9:.5,dt)
    const bloom=w.resonance.bloom.value,p=hush.value
    gust=T.MathUtils.damp(gust,0,.5,dt)
    spot.value=.12+.88*p+.5*bloom
    glowing.value=.06+.3*p+.2*bloom
    museum.intensity=30*p+12*bloom
    pooled.visible=p>.02
    lamps.forEach((l,i)=>l.intensity=levels[i]*(1-.45*p))
    day.value=1-.35*p+1.3*bloom
    // A whisper each time the hush deepens a degree, and a swell on arrival.
    const step=Math.floor(p*4)
    if(step>stage){
      w.play(step>=4?'swell':'shimmer',new T.Vector3(0,2.4,-17.4),step>=4?.5:.16+.06*step)
    }
    stage=step
    w.rides.choir=.5*p
    // Breath runs down each rack as a slow travelling wave; a note sends a
    // gust through every garment at once.
    for(const g of gowns){
      const a=(.022+.05*gust)*Math.sin(t*.85-g.phase)+.008*Math.sin(t*2.3+g.phase*3.1)
      g.robe.rotation.z=a
      const lift=g.h*Math.sin(a)
      g.robe.position.x=g.x+lift*Math.cos(g.yaw)
      g.robe.position.z=g.z-lift*Math.sin(g.yaw)
      g.robe.scale.x=1+.012*Math.sin(t*.85-g.phase+1.2)
    }
    for(const g of guardians){
      const reach=T.MathUtils.smoothstep(p*18-(-3.6-g.z)*.9,0,5)
      g.attend=T.MathUtils.damp(g.attend,reach,.8,dt)
      const motion=g.robe.userData.motion as T.Vector3
      g.robe.rotation.y=g.home+(g.to-g.home)*.82*g.attend
      motion.x=.2*g.attend+.16*bloom
    }
  })
}
