// The realms a visitor has walked through. Skymall reads this to remember
// the journey; nothing here is ever shown as a counter or a list.
const key='skymall.journey.v1'
const seen=new Set<string>()
try{
  const saved=JSON.parse(localStorage.getItem(key)??'[]')
  if(Array.isArray(saved))for(const id of saved)if(typeof id==='string')seen.add(id)
}catch{}
export const journey={
  visit(id:string){
    if(seen.has(id))return
    seen.add(id)
    try{localStorage.setItem(key,JSON.stringify([...seen]))}catch{}
  },
  has:(id:string)=>seen.has(id),
  /** Share of the given realms already visited, 0..1. */
  share:(ids:string[])=>ids.filter(id=>seen.has(id)).length/Math.max(1,ids.length),
  get count(){return seen.size}
}
