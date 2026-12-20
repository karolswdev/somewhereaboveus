import {main,minute,quiet,route,total,title,byNumber,linesOf} from './script'
import {parse,doors} from './save'
import type {Story} from '../story'

// The take log. Her cards in order, with the gaps left as gaps: a missing
// number is the only clue to a card that was never clipped to the stand.
const el=<K extends keyof HTMLElementTagNameMap>(tag:K,text='',cls='')=>{
  const node=document.createElement(tag)
  if(text)node.textContent=text
  if(cls)node.className=cls
  return node
}
export function journal(story:Story,pages:HTMLElement,changed:()=>void,close:()=>void){
  function download(){
    const a=el('a')
    a.href=URL.createObjectURL(new Blob([JSON.stringify(story.data)],{type:'application/json'}))
    a.download='last-call-ticket.json';a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }
  function render(){
    const d=story.data,c=story.counts
    pages.replaceChildren()
    if(story.warning)pages.append(el('p',story.warning,'warning'))
    const box=el('p','LAST CALL  ·  room tone  ·  Skymall  ·  quarter-inch, 3¾ ips  ·  do not erase','boxLabel')
    pages.append(box)
    const log=el('ol','','takes')
    // Cards not yet found are gathered: a run of missing numbers is one line.
    const gap=(from:number,to:number)=>{
      const row=el('li','','blank')
      row.append(el('span',from===to?String(from).padStart(2,'0'):String(from).padStart(2,'0')+'–'+String(to).padStart(2,'0'),'no'),el('span','','rule'))
      log.append(row)
    }
    let missing=0
    for(let n=1;n<=total;n++){
      if(!d.takes.includes(n)){missing=missing||n;continue}
      if(missing){gap(missing,n-1);missing=0}
      const take=byNumber.get(n)!,row=el('li')
      row.append(el('span',String(n).padStart(2,'0'),'no'))
      const body=el('div')
      const kept=main.includes(take),done=route.indexOf(take.room)<d.at
      body.append(el('small',title(take.room)+(kept?'':'  ·  loose card')))
      const lines=[...(kept?linesOf(take,d.answers):take.lines)]
      if(kept&&take.ask)for(const [k,name] of [[1,'one'],[2,'two'],[0,'none']] as const)
        if(d.replies.includes(n+'/'+k))lines.push((k===1?'One knock.  ':k===2?'Two knocks.  ':'No answer.  ')+take.ask[name].join(' '))
      if(kept&&done&&take.after)lines.push(take.after.join(' ').replace('{notes}',d.notes.split('').join(', ')))
      if(kept&&done&&take.recall)lines.push((take.recall.silent&&!d.answers[take.recall.n]?take.recall.silent:take.recall.then).join(' '))
      for(const l of lines)body.append(el('p',l))
      row.append(body);log.append(row)
    }
    if(missing)gap(missing,total)
    const last=el('li')
    last.append(el('span','60','no'))
    if(story.ended){
      const body=el('div')
      body.append(el('small','Skymall'))
      if(d.endings&1)body.append(el('p',minute.clean.join(' ')))
      if(d.endings&2)body.append(el('p',minute.spoiled.join(' ').replace('{s}',String(d.spoiledAt||11))))
      if(d.leader)body.append(el('p',minute.leader.join(' ')))
      last.append(body)
    }else{last.className='blank';last.append(el('span','','rule'))}
    log.append(last)
    pages.append(log)
    if(story.ended){
      pages.append(el('h3','The quiet ones'))
      const people=el('ol','','takes quiet')
      for(const id of route){
        const row=el('li')
        row.append(el('span',title(id),'no'))
        if(d.quiet.includes(id))row.append(el('p',quiet[id]))
        else{row.className='blank';row.append(el('span','','rule'))}
        people.append(row)
      }
      pages.append(people)
    }
    const ticket=el('section','','ticket')
    ticket.append(el('h3','Claim ticket'))
    const tally=[c.takes+' of '+total+' cards',c.replies+' of 18 replies',c.doors+' of '+doors.length+' arches']
    if(story.ended)tally.push(c.quiet+' of 34 quiet ones','take 60 '+['','clean','spoiled','clean and spoiled'][d.endings])
    ticket.append(el('p',tally.join('  ·  ')))
    const actions=el('div','','actions')
    const save=el('button','Download ticket')
    save.onclick=download
    const load=el('button','Load ticket'),file=el('input')
    file.type='file';file.accept='application/json,.json';file.hidden=true
    load.onclick=()=>file.click()
    file.onchange=async()=>{
      const picked=file.files?.[0]
      if(!picked)return
      try{
        const next=parse(await picked.text())
        confirm(ticket,'Replace the ticket in this browser with the one from the file?','Replace',()=>{story.data=next;story.save();close();changed()})
      }catch{ticket.append(el('p','That file is not a Last Call ticket from this edition.','warning'))}
    }
    const over=el('button','Start over')
    over.onclick=()=>restart(ticket)
    actions.append(save,load,file,over)
    ticket.append(actions)
    if(story.earlier)ticket.append(el('p','A ticket from the first edition of Last Call is still stored in this browser. That story has been replaced and its ticket cannot continue here. It has not been changed or removed.','note'))
    pages.append(ticket)
  }
  function confirm(host:HTMLElement,question:string,yes:string,then:()=>void,cancel?:()=>void){
    host.querySelector('.confirm')?.remove()
    const ask=el('div','','confirm')
    ask.append(el('p',question))
    const ok=el('button',yes),no=el('button','Keep it')
    ok.onclick=then
    no.onclick=()=>{ask.remove();cancel?.()}
    ask.append(ok,no)
    host.append(ask)
    ok.focus()
  }
  /** From the title the question stands alone. Declining closes it. */
  function restart(alone:boolean|HTMLElement=false){
    const host=alone===true?pages:alone||pages
    if(alone===true){
      pages.replaceChildren()
      const keep=el('button','Download ticket')
      keep.onclick=download
      pages.append(keep)
    }
    confirm(host,'Erase this ticket and begin again at take one? Download it first if you want it back. Free Explore is not affected.','Erase and start again',()=>{
      story.restart();close();changed()
    },alone===true?close:undefined)
  }
  return {render,restart}
}
