import * as T from 'three'
import type {World} from '../world'

// Vestments. The hall of coats came out as robes, and in the story it is all
// one robe: the ones stood on stands down the far half of the room go from
// child-size, by the rails, to towering under the portrait, the way a visitor
// walks in. The last hanger of the rail, where the hanging ends and the
// standing begins, has nothing on it, and a pair of canvas shoes stands under
// it in the light. Nothing says whose.

/** The height the room cut every standing robe to, and what they are cut to here: the first and the last of a side. */
const cut=2.36,child=1.02,towering=3.18

/** Returns what puts the room back as it was built: Story Mode may be left with the room still standing. */
export function rail(w:World){
  // The room hangs its gowns and stands its robes itself; they are known here by how they were cut.
  const cloth=w.scene.children.filter((o):o is T.Mesh=>o instanceof T.Mesh&&!!o.userData.motion)
  const hung=cloth.filter(o=>Math.abs(o.scale.z-.86)<1e-3),stood=cloth.filter(o=>o.scale.z===1&&Math.abs(o.position.y-.25)<1e-3)
  if(hung.length<8)return ()=>{}
  // Each side by itself, from the rails inward: a child's, then each a head taller than the last.
  const was=stood.map(o=>o.scale.clone())
  for(const side of [-1,1]){
    const row=stood.filter(o=>Math.sign(o.position.x)===side).sort((a,b)=>b.position.z-a.position.z)
    row.forEach((robe,i)=>{
      const u=row.length>1?i/(row.length-1):1,h=child+(towering-child)*u**.9
      // Narrower in the shoulder than it is short: a child's robe is not a small man's.
      robe.scale.set(.2+.8*h/cut,robe.scale.y*h/cut,.2+.8*h/cut)
    })
  }
  // On the right as they come in, the last of its rail: a bare hanger against the wall, with nothing hung beyond
  // it to hide it, and the first and smallest of the standing robes two steps on.
  const right=hung.filter(o=>o.position.x>0),mine=(right.length?right:hung).reduce((best,o)=>o.position.z<best.position.z?o:best)
  mine.visible=false
  const canvas=w.mat('#d8c7a8','cloth'),rubber=w.mat('#f3eee2','plaster'),dark=w.mat('#17111c','cloth')
  const shoes=new T.Group(),side=Math.sign(mine.position.x)||1
  const oval=new T.SphereGeometry(1,18,12),band=new T.CylinderGeometry(1,1,1,18)
  for(const foot of [-1,1]){
    const shoe=new T.Group()
    const part=(g:T.BufferGeometry,m:T.Material,x:number,y:number,sx:number,sy:number,sz:number)=>{
      const mesh=new T.Mesh(g,m)
      mesh.position.set(x,y,0);mesh.scale.set(sx,sy,sz)
      mesh.castShadow=mesh.receiveShadow=true
      shoe.add(mesh)
    }
    // Heel to the room, toe to the wall (+x): a rubber sole with its white edge showing all round, the canvas upper,
    // the rubber cap over the toes, the collar at the ankle and the dark it was stepped out of.
    part(band,rubber,0,.014,.142,.028,.052)
    part(oval,canvas,-.006,.05,.132,.05,.045)
    part(oval,rubber,.092,.043,.05,.04,.046)
    part(band,canvas,-.07,.078,.045,.07,.04)
    part(oval,dark,-.07,.114,.037,.012,.032)
    shoe.position.set(0,0,foot*.066);shoe.rotation.y=foot*-.09
    shoes.add(shoe)
  }
  // Under the bare hanger, a step out from the wall, side by side as they were stepped out of.
  const x=mine.position.x-side*.42,z=mine.position.z+.12
  shoes.position.set(x,w.floor(x,z),z)
  shoes.rotation.y=side>0?0:Math.PI
  w.scene.add(shoes)
  let live=true
  return ()=>{
    if(!live)return
    live=false
    stood.forEach((robe,i)=>robe.scale.copy(was[i]))
    mine.visible=true
    shoes.removeFromParent()
    // Their cloth is the room's own, and goes with it.
    oval.dispose();band.dispose()
  }
}
