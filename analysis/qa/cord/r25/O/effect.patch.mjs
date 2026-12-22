// The lines this stream asks of stream E's ghost.ts and real.ts (applied here on the fly; given as a patch in the report).
export function patch(rel,code){
  const put=(a,b)=>{if(!code.includes(a))throw new Error(`${rel}: not found: ${a}`);code=code.replace(a,b)}
  if(rel==='src/cord/leaks/real.ts'&&!code.includes('./wipers')){
    put("import type {RoomId} from '../script'","import type {RoomId} from '../script'\nimport {wipe} from './wipers'")
    put("if(room==='suite')keep(w,group,scene)","if(room==='suite')keep(w,group,scene)\n    if(room==='gallery')wipe(w,scene)")
  }
  if(rel==='src/cord/ghost.ts'&&code.includes('uniform vec4 parts;')&&!code.includes('vec2 breadth')){
    put('uniform vec4 parts;','uniform vec4 parts;uniform vec2 breadth;')
    // Never past the eye, however close it stands; and only where the sheet itself is looked through: beside it a wall is a wall.
    put('pl.w-=.4*sign(dot(pl,p0/p0.w));','float eye=dot(pl,p0/p0.w);pl.w-=sign(eye)*min(.4,.6*abs(eye));')
    put('if(cut>0.&&cut<z)front=cut;','vec4 on=mix(p0,p1,cut);float x=on.x/on.w;\n    if(cut>0.&&cut<z&&x>breadth.x&&x<breadth.y)front=cut;')
    put('parts:{value:new T.Vector4()},','parts:{value:new T.Vector4(0,0,0,0)},breadth:{value:new T.Vector2()},')
    put('none=new T.Vector4()','none=new T.Vector4(0,0,0,0),nowhere=new T.Vector2()')
    put('this.u.parts.value.copy(group.userData.parts??none)','this.u.parts.value.copy(group.userData.parts??none);this.u.breadth.value.copy(group.userData.breadth??nowhere)')
  }
  return code
}
