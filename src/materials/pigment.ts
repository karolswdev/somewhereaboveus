import * as T from 'three'

// Quintic interpolation between random unit gradients on a periodic lattice.
// Bake once so a triplanar fragment can sample all octaves with mip filtering.
function pigment(){
  const size=512, data=new Uint8Array(size*size*4)
  let seed=127
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const gradients=new Float32Array(2*256*256)
  for(let i=0;i<gradients.length;i+=2){
    const theta=rand()*Math.PI*2
    gradients[i]=Math.cos(theta);gradients[i+1]=Math.sin(theta)
  }
  const fade=(a:number)=>a*a*a*(a*(6*a-15)+10)
  const dot=(i:number,j:number,n:number,x:number,y:number)=>{
    const k=2*((i&(n-1))+256*(j&(n-1)))
    return gradients[k]*x+gradients[k+1]*y
  }
  function noise(x:number,y:number,n:number){
    x*=n;y*=n
    const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=fade(u),b=fade(v)
    return (1-b)*((1-a)*dot(i,j,n,u,v)+a*dot(i+1,j,n,u-1,v))
      + b*((1-a)*dot(i,j+1,n,u,v-1)+a*dot(i+1,j+1,n,u-1,v-1))
  }
  const sites=Float32Array.from({length:64*64*3},rand)
  function chips(x:number,y:number){
    const i=Math.floor(x),j=Math.floor(y)
    let d=2
    for(let b=j-1;b<=j+1;b++)for(let a=i-1;a<=i+1;a++){
      const k=3*((a&63)+(b&63)*64)
      const dx=x-a-sites[k],dy=y-b-sites[k+1]
      d=Math.min(d,(dx*dx+dy*dy)/(.01+.066*sites[k+2]))
    }
    return 1-T.MathUtils.smoothstep(d,.24,1.3)
  }
  const pack=(v:number)=>Math.round(T.MathUtils.clamp(.5+v,0,1)*255)
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const u=i/size,v=j/size,k=(j*size+i)*4
    let fbm=0
    for(let oct=0;oct<6;oct++)fbm+=noise(u,v,4<<oct)*.84**oct*.52
    data[k]=pack(fbm)
    data[k+1]=pack(noise(u,v,32)*.86+noise(u,v,128)*.45)
    data[k+2]=Math.round(255*chips(u*64,v*64))
    data[k+3]=pack(noise(u,v,8))
  }
  const texture=new T.DataTexture(data,size,size)
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  texture.magFilter=T.LinearFilter
  texture.minFilter=T.LinearMipMapLinearFilter
  texture.anisotropy=4
  texture.generateMipmaps=true
  texture.needsUpdate=true
  return texture
}
export const pigmentMap=pigment()

export const gradients=/* glsl */`
float hash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
 q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
}
vec2 grad(vec2 p){
 vec2 a=fract(hash(p)*vec2(71.37,113.59))-.5;
 return a*inversesqrt(dot(a,a)+.0001);
}
float snoise(vec2 p){
 vec2 i=floor(p),f=p-i;
 vec2 t=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(dot(grad(i),f),dot(grad(i+vec2(1,0)),f-vec2(1,0)),t.x),
            mix(dot(grad(i+vec2(0,1)),f-vec2(0,1)),dot(grad(i+1.),f-1.),t.x),t.y);
}
float n(vec2 p){return .5+.83*snoise(p);}
float fb(vec2 p){
 mat2 r=mat2(1.64,1.23,-1.23,1.64);
 float a=.59*n(p);p=r*p+9.2;
 a+=.26*n(p);p=r*p-4.1;
 return a+.11*n(p)+.04*n(r*p);
}
`
