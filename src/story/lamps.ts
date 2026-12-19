// Fixed seeds make the same lamp and its unfinished moves portable across visits.
export const kinds=['Filaments','Night windows','Chimes'] as const
const turns=[1,2,4,8]
export const rotate=(v:number)=>((v<<1)&15)|(v>>3)
function neighbours(n:number,i:number,wrap=false){
  if(wrap)return [(i+n*n-n)%(n*n),i%n===n-1?i-n+1:i+1,(i+n)%(n*n),i%n?i-1:i+n-1]
  return [i>=n?i-n:-1,(i+1)%n?i+1:-1,i+n<n*n?i+n:-1,i%n?i-1:-1]
}
export function lit(n:number,cells:number[],wrap=false){
  const seen=new Set([0])
  for(const i of seen)neighbours(n,i,wrap).forEach((j,d)=>{
    if(j>=0&&(cells[i]&turns[d])&&(cells[j]&turns[(d+2)%4]))seen.add(j)
  })
  return seen
}

export function runs(row:number[]){
  const groups=row.map(x=>Number(x===1)).join('').match(/1+/g)
  return groups?groups.map(g=>g.length).join(' '):'0'
}
export function clues(n:number,arr:number[]){
  const indices=Array.from({length:n},(_,i)=>i)
  return [...indices.map(i=>runs(arr.slice(i*n,i*n+n))),...indices.map(i=>runs(indices.map(j=>arr[j*n+i])))]
}

// Reject pictures that would require guesses. For each line keep every pattern
// consistent with its numbers and the intersections fixed by the other lines.
const patterns=new Map<number,Map<string,number[][]>>()
function deducible(n:number,arr:number[]){
  if(!patterns.has(n)){
    const map=new Map<string,number[][]>()
    for(let i=0;i<2**n;i++){
      const row=Array.from({length:n},(_,j)=>(i>>j)&1)
      const key=runs(row)
      if(!map.has(key))map.set(key,[])
      map.get(key)!.push(row)
    }
    patterns.set(n,map)
  }
  const lines=clues(n,arr).map(c=>patterns.get(n)!.get(c)!)
  const cells=arr.map(()=>-1)
  let changed=true
  while(changed){
    changed=false
    lines.forEach((options,i)=>{
      const index=(j:number)=>i<n?i*n+j:j*n+i-n
      const valid=lines[i]=options.filter(row=>row.every((v,j)=>cells[index(j)]<0||cells[index(j)]===v))
      valid[0].forEach((v,j)=>{
        if(cells[index(j)]<0&&valid.every(row=>row[j]===v)){
          cells[index(j)]=v
          changed=true
        }
      })
    })
  }
  return !cells.includes(-1)
}

function ring(n:number,cells:number[],i:number,diagonal:boolean){
  cells[i]^=1
  if(diagonal){
    for(const j of [i-n-1,i-n+1,i+n-1,i+n+1])
      if(j>=0&&j<n*n&&Math.abs(j%n-i%n)===1)cells[j]^=1
  }else for(const j of neighbours(n,i))if(j>=0)cells[j]^=1
}

export function lamp(index:number,slot:number){
  let seed=1057+index*313+slot*1777
  function random(max:number){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return Math.floor(max*seed/4294967296)
  }
  const kind=(index+slot)%3
  const altered=slot>=6
  const n=slot<3?Math.min(7,3+Math.floor(index/7)):Math.min(10,6+Math.floor((slot-3)/2)+Math.floor(index/20))
  const blank=Array<number>(n*n).fill(0)
  let solution=blank.slice(),initial=blank.slice()
  if(kind===0){
    // Growing a tree gives every star a path to the lamp in the corner.
    const tree=[0]
    while(tree.length){
      const k=random(tree.length),i=tree[k]
      const adjacent=neighbours(n,i,altered)
      const edges=adjacent.filter(j=>j>0&&!solution[j])
      if(!edges.length){tree.splice(k,1);continue}
      const j=edges[random(edges.length)],d=adjacent.indexOf(j)
      solution[i]|=turns[d]
      solution[j]=turns[(d+2)%4]
      tree.push(j)
    }
    do initial=solution.map(v=>{
      for(let k=random(4);k>0;k--)v=rotate(v)
      return v
    });while(lit(n,initial,altered).size===n*n)
  }else if(kind===1){
    do solution=blank.map(()=>Number(random(100)<58))
    while(!solution.includes(1)||!solution.includes(0)||!deducible(n,solution))
  }else{
    // Store which chimes have been struck, so every move is reversible.
    do{
      solution=blank.slice()
      for(let j=0;j<n+(altered?3:0);j++)solution[random(n*n)]=1
    }while(!lights(n,solution,altered).includes(1))
  }
  return {n,kind,solution,initial,altered}
}
export type Lamp=ReturnType<typeof lamp>
export function lights(n:number,switches:number[],diagonal:boolean){
  const cells=switches.map(()=>0)
  switches.forEach((v,i)=>{if(v)ring(n,cells,i,diagonal)})
  return cells
}
export function view({n,kind,solution,altered}:Lamp,cells:number[]){
  if(kind===0)return lit(n,cells,altered)
  const values=kind===1?cells:lights(n,cells.map((v,i)=>v^solution[i]),altered)
  return new Set(values.flatMap((v,i)=>v===1?[i]:[]))
}
export function solved(board:Lamp,cells:number[],on=view(board,cells)){
  if(board.kind===0)return on.size===cells.length
  if(board.kind===1)return board.solution.every((v,i)=>v===Number(cells[i]===1))
  return !on.size
}
export function move(board:Lamp,cells:number[],i:number){
  cells[i]=board.kind===0?rotate(cells[i]):board.kind===1?(cells[i]+1)%3:cells[i]^1
}
