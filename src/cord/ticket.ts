import type {Story} from './director'

// The ticket is the visitor's to keep: as a file, from a file, or not at all.
// This is the only panel the story has, and it says nothing about the story.
const el=<K extends keyof HTMLElementTagNameMap>(tag:K,text='',cls='')=>{
  const node=document.createElement(tag)
  node.textContent=text
  if(cls)node.className=cls
  return node
}

export function ticket(story:Story,pages:HTMLElement,changed:()=>void,close:()=>void){
  function download(){
    const a=el('a')
    a.href=URL.createObjectURL(new Blob([story.export()],{type:'application/json'}))
    a.download='silver-cord-ticket.json'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }
  function confirm(host:HTMLElement,question:string,yes:string,then:()=>void){
    host.querySelector('.confirm')?.remove()
    const ask=el('div','','confirm'),ok=el('button',yes),no=el('button','Keep it')
    ok.onclick=then
    no.onclick=()=>ask.remove()
    ask.append(el('p',question),ok,no)
    host.append(ask)
    ok.focus()
  }
  function render(){
    const box=el('section','','ticket'),actions=el('div','','actions')
    box.append(el('p',story.started?'Your night is kept in this browser and nowhere else. A file of it is yours to keep.':
      'Nothing is kept yet. A ticket begins with the story, or comes from a file.'))
    if(story.warning)box.append(el('p',story.warning==='unread'?'A ticket stored in this browser could not be read. It has been left as it was.':
      'This browser is not keeping the ticket. Download it to keep your place.','warning'))
    const save=el('button','Download ticket'),load=el('button','Load ticket'),over=el('button','Start over'),file=el('input')
    save.onclick=download
    save.hidden=over.hidden=!story.started
    file.type='file';file.accept='application/json,.json';file.hidden=true
    load.onclick=()=>file.click()
    file.onchange=async()=>{
      const text=await file.files?.[0]?.text().catch(()=>undefined)
      file.value=''
      if(text===undefined)return
      const take=()=>{
        if(story.restore(text)){close();changed()}
        else{box.querySelector('.confirm')?.remove();box.append(el('p','That file is not a Silver Cord ticket.','warning'))}
      }
      if(story.started)confirm(box,'Replace the ticket in this browser with the one from the file?','Replace',take)
      else take()
    }
    over.onclick=()=>confirm(box,'Erase this ticket and begin a new night? Download it first if you want it back. Free Explore is not affected.',
      'Erase and start again',()=>{story.restart();close();changed()})
    actions.append(save,load,file,over)
    box.append(actions)
    pages.replaceChildren(box)
  }
  return {render}
}
