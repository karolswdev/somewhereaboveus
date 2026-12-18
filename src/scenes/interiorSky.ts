import * as T from 'three'
import type {World,Pt} from '../world'
import {vert,noise} from '../materials/surfaces'

// The window geometry clips the view. Celestial imagery comes from the
// world-space viewing ray, so walking up to the glazing never enlarges it.
export function aperture(w:World,style:'solar'|'lunar'|'galaxy',direction:Pt,radius:number,sky:string){
  return new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{
      portal:{value:w.id==='cathedral'?new T.Vector2(1.82,2.95):w.id==='curtain'?new T.Vector2(1.72,2.35):new T.Vector2()},
      axis:{value:new T.Vector3(...direction).normalize()},radius:{value:Math.sin(radius)},
      sky:{value:new T.Color(sky)},tm:w.u.tm
    },vertexShader:vert,
    fragmentShader:`varying vec3 wp;uniform vec2 portal;uniform vec3 axis,sky;uniform float radius,tm;
    ${noise}
    float dust(vec2 uv,float seed) {
      vec2 cell=floor(uv);
      vec2 p=fract(uv)-vec2(hash(cell+seed),hash(cell+seed+.57))*.56-.22;
      float m=hash(cell-2.685*seed);
      float star=exp(-dot(p,p)*(.92-m*.82)*462.);
      return star*pow(m,9.)*(1.16+.31*sin(seed*tm+m*84.));
    }
    void main(){
      if(portal.x>0. && length(vec2(wp.x,max(0.,wp.y-portal.y)))<portal.x)discard;
      vec3 rd=normalize(wp-cameraPosition);
      vec2 uv=vec2(atan(rd.x,rd.z),asin(clamp(rd.y,-1.,1.)));
      vec3 c=sky*(.52+.71*(1.-smoothstep(-.1,.69,rd.y)));
      ${style==='galaxy'?`
        vec2 st=rd.xz/max(.01,rd.y);
        float lane=exp(-8.*abs(st.x-.34*st.y+fb(st*2.)*.46-.23));
        float haze=fb(st*4.+fb(st*5.));
        c+=vec3(.17,.18,.38)*pow(haze,2.)*lane;
        c+=vec3(.81,.8,1.)*(dust(st*68.,.3)*.51+dust(st*139.,.57)*lane+dust(st*24.,.82)*.97);
      `:`
        float cosA=dot(axis,rd);
        float radial=length(cross(rd,axis))/radius;
        float edge=max(.006,.94*fwidth(radial));
        float d=max(.0,radial-1.);
        float scatter=.27*exp(-d*6.)+.16*exp(-d*1.6)+.06*exp(-d*.36);
        float support=smoothstep(.35,.8,cosA);
        vec3 nrm=normalize((cosA*rd-axis)/radius-rd*sqrt(max(.0001,1.-radial*radial)));
        vec2 p=nrm.xy+.27*nrm.z;
        ${style==='lunar'?`
          c+=vec3(.59,.72,1.)*(dust(uv*36.,.78)+dust(uv*94.,.25)*.46);
          vec3 lunarDust=vec3(.47,.67,1.)*(.44+fb(p*7.)*.64+.27*fb(p*22.));
          float terminator=smoothstep(-.12,.11,dot(nrm,normalize(vec3(-.72,.44,.03))));
          vec3 body=lunarDust*(.31+1.86*terminator);
          c+=vec3(.36,.51,.98)*scatter*support;
        `:`
          c*=.81+.38*fb(uv*4.+vec2(.02*tm,0.));
          float flux=fb(p*3.+fb(p*9.+.006*tm));
          vec3 body=mix(vec3(1.37,.057,.006),vec3(2.24,.53,.069),smoothstep(.24,.84,flux));
          body*=.65+.35*sqrt(max(.0,1.-radial*radial));
          c+=vec3(.69,.14,.037)*scatter*support;
          float horizon=.038+.044*sin(uv.x*21.)+.036*fb(uv*36.);
          c=mix(vec3(.073,.063,.17),c,smoothstep(horizon-.003,horizon+.003,rd.y));
        `}
        c=mix(c,body,(1.-smoothstep(1.-edge,1.+edge,radial))*support);
      `}
      gl_FragColor=vec4(c,1.);
    }`
  })
}
