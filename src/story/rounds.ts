import * as T from 'three'
import {book} from './book'
import {cast,performer,painted,hoop,attach} from './cast'
import {station,direction} from './field'
import {objectFor} from './objects'
import type {Engine} from '../engine'
import type {Story} from '../story'

// The night book has one address per worker. Each claim describes a place
// through the eyes of the person who needs their object back.
const addresses=[
  ['Nell','Leave it under the escalators, where the shop windows show entire worlds.'],
  ['Ivo','I will be waiting just outside the ring around the split disc.'],
  ['Bea','Take the path between the crimson beams beneath the pines.'],
  ['Perry','My stall is under the rainbow roof, a few bays before the stairs.'],
  ['Mo','The foot of the curved staircase is reflected in a dark round pool.'],
  ['Lin','A little brown room. Moonlight comes in through a blue lattice.'],
  ['Esme','You’ll know the place by the rows of empty sleeves.'],
  ['Kit','Follow the line of travellers across the checkerboard.'],
  ['June','Ask for the girl who hangs the moons behind the apricot curtains.'],
  ['Alma','Find the fountain where each key sends up a thread of colour.'],
  ['Sol','Look for the tiny red sun at the far end of the nave.'],
  ['Ruth','We work shoulder to shoulder around the column of light.'],
  ['Joy','A wet floor, an orange slide and robes that disappear beneath the foam.'],
  ['Hal','Meet me by the curtain of silver water. Take the stairs behind it if you like.'],
  ['Mrs Bell','A line of neighbours crosses the lawn by the great pink doorway.'],
  ['Ida','Three openings in the high dam. I collect the rain at the foot of the sluices.'],
  ['Copper','Look up between the cliffs. Even the water goes uphill here.'],
  ['Flo','The road is purple. Run too fast and the air pops around you.'],
  ['Rue','Look for the drifting spines between the pink apartment blocks.'],
  ['Dusty','Find the valley the colour of dry mustard, where the ground buckles.'],
  ['Penn','I punch tickets for a penny just under the orange loop.'],
  ['Vi','The boy with the compass lives in the cut beneath the purple egg.'],
  ['Ray','The tips of our black pyramids stick out above the clouds.'],
  ['Sylvie','Cross the tiled bridge between the lamps. There are mushroom roofs in the trees.'],
  ['Red','The tower behind our hedge has every colour of a resistor.'],
  ['Bo','Find the street where the post goes by boat, under a white sickle moon.'],
  ['Cass','Look for number seventeen on the drive beneath the rising moon.'],
  ['Gus','Take the causeway above the clouds to the city with the orange sun.'],
  ['Sid','Meet me between the twin falls, at the top of the orange chute.'],
  ['Coral','Listen for the five ceramic singers in the long arcade.'],
  ['Vera','We clean the glass under the great A and the hanging sun.'],
  ['Olive','A giant egg, a seated sage and a garden reached through ten arches.'],
  ['Orbit','Out beyond the stars, walk the lit bridge to the little round world.'],
  ['Ada','I’m following the last guide up between the cypresses.']
]
export const recipient=(i:number)=>(i*13+9)%book.length
export function address(i:number){
  const to=recipient(i)
  return {name:addresses[to][0],clue:addresses[to][1],room:book[to].room}
}
export const jobRoom=(i:number)=>i<book.length?address(i).room:book[i-book.length].room
export const roundsName=(i:number)=>i<book.length?'Lost property · '+address(i).name:'Close the line · '+book[i-book.length].title

// For the electrical round the three pickups use a different order each
// night. There is no timer and the active contact can always be found again.
const orders=[[0,2,1],[2,1,0],[1,0,2],[2,0,1],[1,2,0],[0,1,2]]
export function makeRound(e:Engine,s:Story){
  const id=s.data.job,w=e.world
  const delivery=id<book.length,i=id%book.length
  const root=new T.Group()
  w.scene.add(root)
  const object=delivery?objectFor(book[i].room):undefined
  if(object)root.add(object)
  const home=jobRoom(id)===w.id
  const slots=[0,1,2].map(j=>station(e,j))
  // On the Spires terrace keep all contacts clear of the automatic chute.
  if(w.id==='spires')slots[1].set(-5.4,41.5,23)
  const owner=home&&delivery?performer(w,cast[w.id].role):undefined
  if(owner){
    root.add(owner)
    owner.position.copy(slots[0])
    owner.position.y=w.floor(owner.position.x,owner.position.z)
    owner.name=address(i).name
  }
  const lamp=painted('#f69657',1.35)
  const stations=home&&!delivery?slots.map(pos=>{
    const g=new T.Group()
    root.add(g);g.position.copy(pos)
    const ring=hoop(g,lamp,0,0,0,.28,.018)
    attach(g,new T.OctahedronGeometry(.12),lamp,0,0,0)
    return {g,ring}
  }):[]
  const base=object?.scale.clone()
  const v=new T.Vector3(),rot=new T.Quaternion(),tilt=new T.Euler(-.18,.24,.065)
  const camera=e.camera,order=orders[i%6]
  let close=false
  const target=()=>slots[delivery?0:order[s.data.contacts[i]]]
  w.tick(time=>{
    root.visible=s.active&&s.data.job===id
    if(!root.visible)return
    if(object&&base){
      const size=Math.tan(camera.fov*Math.PI/360)
      const width=Math.min(.91,camera.aspect)*size
      v.set(width*.38,-size*.18,-.64).applyQuaternion(camera.quaternion).add(camera.position)
      object.position.copy(v)
      object.quaternion.copy(rot.setFromEuler(tilt).premultiply(camera.quaternion))
      object.scale.copy(base).multiplyScalar(width*.65)
      object.visible=!w.rides.active
    }
    if(owner)owner.rotation.y=Math.atan2(camera.position.x-owner.position.x,camera.position.z-owner.position.z)
    stations.forEach(({g,ring},j)=>{
      g.visible=order[s.data.contacts[i]]===j
      g.quaternion.copy(camera.quaternion)
      ring.rotation.y=time*2
    })
  })
  return {root,id,
    instruction(act:string){
      if(!home)return delivery?address(i).clue:'Return to '+book[i].title+' through the journal.'
      const a=target()
      close=a.distanceTo(camera.position)<2.7
      if(close)return (act==='double-tap'?'Double-tap':'Press '+act)+' to '+(delivery?'return the '+cast[book[i].room].item:'close this contact')+'.'
      return (delivery?'Find '+address(i).name:'Contact '+(s.data.contacts[i]+1)+' of 3')+' · '+direction(e,a)
    },
    interact(){
      if(!close||id!==s.data.job)return ''
      close=false
      if(!delivery&&++s.data.contacts[i]<3){
        w.play('organ',camera.position,2*s.data.contacts[i])
        s.data.load=Math.max(0,s.data.load-2)
        s.save()
        return 'Contact restored'
      }
      if(!delivery)s.data.contacts[i]=0
      s.data.job=-1
      s.data.nights[i]|=delivery?2:4
      s.data.load=0
      s.save()
      w.play('convergence',camera.position,1)
      return delivery?address(i).name+' takes back the '+cast[book[i].room].item+'.':'All six windows are lit again.'
    }
  }
}
