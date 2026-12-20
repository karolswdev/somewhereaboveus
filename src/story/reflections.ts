// Answer pairs are small parts of the ceiling map. The connections hint
// at the two ways a later room can respond, even with the audio muted.
const pairs=[
  ['27,13 53,13','19,10 61,10 40,23'],
  ['24,5 56,21','13,23 29,16 48,10 67,4'],
  ['28,5 52,5 52,23 28,23 28,5','19,8 30,22 40,4 48,22 62,9'],
  ['18,22 18,12 40,3 62,12 62,22','8,20 21,14 44,6 59,16 72,9'],
  ['8,18 18,8 27,18 40,8 52,18 62,8 72,18','16,6 36,15 57,4 66,21'],
  ['40,3 23,18 57,18 40,3 40,25','8,20 22,19 37,15 57,9 70,3']
]
const pictures=[
  ['lobby','pool'],['masks','organ'],['villa','valley'],
  ['arcade','cloud'],['cloud','disc'],['mall','park']
]
export function constellation(index:number,k:number){
  const points=pairs[index][k]
  const stars=Array.from(new Set(points.split(' '))).map((s,i)=>{
    const [x,y]=s.split(',')
    return '<circle cx="'+x+'" cy="'+y+'" r="'+(i===0?2.45:1.75)+'"/>'
  }).join('')
  const mark=document.createElement('span')
  mark.className='asterism'
  mark.setAttribute('aria-hidden','true')
  mark.innerHTML='<svg viewBox="0 0 80 28"><polyline points="'+points+'"/>'+stars+'</svg>'
  return mark
}
export function reflections(dialog:HTMLDialogElement,index:number,answers:HTMLButtonElement[],sound:(i:number,k:number)=>void){
  const field=document.createElement('div')
  field.className='possibilities'
  let active=-1
  const select=(k:number)=>{
    if(active===k||!dialog.open||dialog.dataset.sent)return
    active=k
    sound(index,k)
    answers.forEach((b,j)=>b.classList.toggle('heard',k===j))
  }
  answers.forEach((b,k)=>{
    b.prepend(constellation(index,k))
    const image=document.createElement('i')
    image.setAttribute('aria-hidden','true')
    image.className='reflection'
    image.style.backgroundImage='url(/atlas/'+pictures[index][k]+'.webp)'
    b.append(image)
    b.onpointerenter=e=>{if(e.pointerType==='mouse')select(k)}
    b.onpointerleave=e=>{if(e.pointerType==='mouse')select(-1)}
    b.onfocus=()=>select(k)
    b.onblur=()=>select(-1)
    field.append(b)
  })
  // Press anywhere on a line, slide across to audition its neighbour,
  // release to answer. Releasing in the intervening space cancels.
  const at=(e:PointerEvent)=>answers.findIndex(b=>b.contains(document.elementFromPoint(e.clientX,e.clientY)))
  field.onpointerdown=e=>{
    if(e.pointerType==='mouse'||!e.isPrimary||at(e)<0)return
    field.setPointerCapture(e.pointerId)
    select(at(e))
  }
  field.onpointermove=e=>{if(field.hasPointerCapture(e.pointerId))select(at(e))}
  field.onpointerup=e=>{
    if(!field.hasPointerCapture(e.pointerId))return
    const k=at(e)
    field.releasePointerCapture(e.pointerId)
    select(k)
    if(k>=0)answers[k].click()
  }
  field.onpointercancel=()=>select(-1)
  return field
}
