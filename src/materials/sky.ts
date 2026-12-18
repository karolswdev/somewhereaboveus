import * as T from 'three'
import { gradients,pigmentMap } from './pigment'

export class Firmament {
  uniforms={
    sunDir:{value:new T.Vector3(-.2,.35,-1).normalize()},
    sunColor:{value:new T.Color('#ff9d61')},
    solarPeak:{value:3.48},radius:{value:0},lunar:{value:false}
  }
  body(type:'sun'|'moon',direction:[number,number,number],radius:number,color:string,peak=3.48){
    this.uniforms.solarPeak.value=peak
    this.uniforms.lunar.value=type==='moon'
    this.uniforms.sunDir.value.set(...direction).normalize()
    this.uniforms.sunColor.value.set(color)
    this.uniforms.radius.value=radius
  }
  dome(top:string,horizon:string,clouds:string|null,stars:boolean,tm:{value:number}){
    const meteor={value:new T.Vector4()},flight={value:new T.Vector3()}
    const dome=new T.Mesh(new T.SphereGeometry(440,48,32),new T.ShaderMaterial({
      uniforms:{...this.uniforms,tm,meteor,flight,zenith:{value:new T.Color(top)},base:{value:new T.Color(horizon)},
        pigment:{value:pigmentMap},cloud:{value:new T.Color(clouds||'#000')}},
      side:T.BackSide,depthWrite:false,
      vertexShader:`varying vec3 sight;
        void main(){sight=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}`,
      fragmentShader:`varying vec3 sight;
        uniform vec3 zenith,base,cloud,sunDir,sunColor;
        uniform sampler2D pigment;
        uniform float tm,radius,solarPeak;
        uniform bool lunar; uniform vec4 meteor; uniform vec3 flight;
        ${gradients}
        float starsAt(vec2 uv,float freq,float lim,float width){
          vec2 pos=uv*freq;
          vec2 tile=floor(pos);
          float prob=hash(tile);
          vec2 center=.27+.46*vec2(hash(tile+.19),hash(tile+7.82));
          float r=length(fract(pos)-center);
          float k=smoothstep(lim,1.,prob);
          float size=width*(.58+k*.65);
          float aa=clamp(fwidth(r),.001,.4);
          return (.73+.27*sin(tm*(1.+prob)+tile.y*121.)) * k *
              (1.-smoothstep(max(.0,size-aa*.52),size+aa*.65,r))*min(1.,size*2./aa);
        }
        float vapor(vec2 p){
          vec4 a=texture2D(pigment,p*.22);
          return a.r*.74+.26*texture2D(pigment,p*.69+vec2(a.a*.09,0.)).r;
        }
        void main(){
          vec3 d=normalize(sight);
          float alt=smoothstep(-.075,.59,d.y);
          vec3 sky=mix(base,zenith,alt);
          vec3 starlight=vec3(0);
          vec2 coord=vec2(atan(d.z,d.x),asin(clamp(d.y,-1.,1.)));
          ${stars?`
          vec2 u=coord*vec2(.15915494,.15915494);
          float stars=starsAt(u,520.,.966,.091)+starsAt(u+.437,242.,.964,.095)*2.8;
          starlight=stars*vec3(.74,.8,1.)*smoothstep(.02,.17,d.y);
          if(meteor.w>0.){
            vec3 delta=d-meteor.xyz;
            float tail=clamp(-dot(delta,flight),0.,.122);
            float r=length(d-normalize(meteor.xyz-flight*tail));
            float k=1.-tail/.122;
            float streak=(1.-smoothstep(.00024,.00155,r))+.12*exp(-r*257.);
            starlight+=vec3(.66,.78,1.)*(streak*k*k+.65*exp(-length(delta)*499.))*meteor.w;
          }
          `:''}
          float facing=max(0.,dot(d,sunDir));
          float dist=length(d-sunDir)/max(.001,radius);
          if(radius>0.){
            float halo=exp(-max(0.,dist-1.)*2.7)*.23+exp(-dist*.39)*.205+.078*pow(facing,14.);
            sky+=sunColor*halo*(lunar?.46:1.15);
            // Sphere intersection in angular space: b² determines coverage, the
            // near hit supplies a normal and a real terminator across the moon.
            vec3 b=(d*facing-sunDir)/sin(radius);
            float b2=dot(b,b);
            float aa=max(.0004,fwidth(b2));
            if(facing>.0 && b2<1.+aa){
              float mu=sqrt(max(0.,1.-b2));
              vec3 normal=normalize(b-d*mu);
              vec3 right=normalize(cross(sunDir,vec3(0,1,0)));
              vec3 up=cross(right,sunDir);
              vec2 disk=vec2(dot(normal,right),dot(normal,up));
              vec3 body;
              if(lunar){
                float light=dot(normal,normalize(-right*.81+up*.17+sunDir*.92));
                float mare=.81+.44*(fb(disk*2.76)-.5)+.22*snoise(disk*20.);
                vec3 earthshine=sky+vec3(.003,.004,.009)*mare;
                body=earthshine+sunColor*mare*(.32+sqrt(max(0.,light))*4.8)*smoothstep(-.02,.04,light);
              }else{
                body=sunColor*solarPeak*(.72+.28*mu)*(.98+.08*fb(disk*3.));
              }
              body=mix(lunar?sky:base,body,smoothstep(-.06,.105,d.y));
              starlight*=smoothstep(1.-aa,1.+aa,b2);
              sky=mix(sky,body,1.-smoothstep(1.-aa,1.+aa,b2));
            }
          }
          sky+=starlight;
          ${clouds?`
          vec2 plane=d.xz/(max(d.y,.02)+.18);
          vec2 p=plane*.51+vec2(tm*.0025,0.);
          float edge=smoothstep(.02,.125,d.y);
          float c=vapor(p);
          float low=vapor(p*.50-vec2(.04,.1));
          float density=.73*c+.27*low;
          float sunlit=vapor(p+.055*normalize(sunDir.xz+.001));
          float shade=clamp(.42+3.*(c-sunlit)+d.y*.45,.0,1.);
          vec3 clouds=mix(cloud*vec3(.23,.24,.35),cloud*1.1,shade);
          clouds+=cloud*vec3(.52,.46,.39)*(1.-smoothstep(.546,.63,density))*shade;
          clouds+=sunColor*pow(facing,22.)*.28;
          sky=mix(sky,clouds,edge*smoothstep(1.05,3.,dist)*(.72*smoothstep(.561,.64,density)+.13*smoothstep(.5,.62,low)));
          `:''}
          gl_FragColor=vec4(sky,1.);
        }`
    }))
    // A slowly changing radiant. Adjacent start times are 12.2–21.8 s apart.
    if(stars)dome.onBeforeRender=()=>{
      const i=Math.floor((tm.value-7)/17)
      const age=(tm.value-12-17*i-2.4*Math.sin(i*2.613))/.78
      meteor.value.w=0
      if(!this.uniforms.lunar.value||age<0||age>1)return
      const az=.08+.59*Math.sin(i*7.42),alt=.56+.18*Math.sin(i*1.76)-age*.16
      const x=Math.sin(az),z=-Math.cos(az)
      const head=new T.Vector3(x,alt,z).addScaledVector(flight.value.set(-z,0,x),age*.36-.26).normalize()
      flight.value.y=-.44
      flight.value.addScaledVector(head,-flight.value.dot(head)).normalize()
      meteor.value.set(head.x,head.y,head.z,.92*Math.sin(Math.PI*age)**1.17)
    }
    dome.frustumCulled=false;dome.renderOrder=-10
    return dome
  }
}

// Both the terrain and individual grass blades sample the same projection,
// with a softer, slower second bank supplying the edges of the penumbra.
export function cloudShade(material:T.MeshStandardMaterial,time:{value:number}){
  const before=material.onBeforeCompile
  const key=material.customProgramCacheKey()
  material.customProgramCacheKey=()=>key+'-cumulus'
  material.onBeforeCompile=function(shader,renderer){
    before.call(this,shader,renderer)
    shader.uniforms.driftSeconds=time
    shader.uniforms.vaporMap={value:pigmentMap}
    shader.vertexShader='varying vec2 hillside;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      hillside=(modelMatrix*vec4(transformed,1.)).xz;
      #include <project_vertex>`)
    shader.fragmentShader='varying vec2 hillside;uniform float driftSeconds;uniform sampler2D vaporMap;\n'+
      shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 pShade=(hillside+vec2(.55,.14)*driftSeconds)*vec2(.014,.007);
      float bank=texture2D(vaporMap,pShade).a*.74+texture2D(vaporMap,pShade*1.41).r*.26;
      float shade=smoothstep(.43,.69,bank);
      outgoingLight*=mix(vec3(1.),vec3(.62,.67,.77),shade);
      #include <opaque_fragment>`)
  }
}
