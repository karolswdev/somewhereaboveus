import {reflections} from './reflections'
import type {Story} from '../story'
import {address} from './rounds'
import {cast} from './cast'
import {book,leader,morning,movement,recording} from './book'
import {exchanges,shifts} from './choices'
import {lamp,kinds,clues,move,view,solved} from './lamps'
import {choiceStep,doors,exits,fresh,nightNames,parse,route} from './save'
import {otherEar,splice,listeners,addresses} from './other-ear'
import {sketch} from './prints'
import {overhears} from './overhears'
import {zones} from '../world'

const el=(tag:string,text='',cls='')=>{
  const node=document.createElement(tag)
  node.textContent=text
  node.className=cls
  return node
}
const button=(text:string,go:()=>void,cls='')=>{
  const b=document.createElement('button')
  b.textContent=text;b.className=cls;b.onclick=go
  return b
}
const title=(id:string)=>zones.find(z=>z.id===id)!.title
const number=(n:number)=>String(n+1).padStart(2,'0')

export function journal(s:Story,refresh:()=>void,close:()=>void,go:(id:string)=>void,tone:(v:number)=>void,
  listen:(index:number,line:string)=>void=()=>{},finish:(step:number,reply?:string,voice?:number)=>void=()=>{},
  question:(step:number)=>void=()=>{},location:()=>string=()=>'',
  preview:(i:number,k:number)=>void=()=>{},
  startAgain:()=>void=()=>{s.save();refresh();go('mall')}){
  const dialog=document.querySelector<HTMLDialogElement>('#journal')!
  const body=document.getElementById('pages')!
  const head=document.getElementById('journalTitle')!
  const add=(...nodes:HTMLElement[])=>body.append(...nodes)
  const p=(text:string,cls='')=>el('p',text,cls)
  function page(name:string){
    delete dialog.dataset.sent
    dialog.removeAttribute('aria-describedby')
    dialog.classList.remove('encounter','index','repair')
    head.textContent=name
    body.replaceChildren()
    if(s.warning)add(p(s.warning,'warning'))
    dialog.scrollTop=0
    head.focus({preventScroll:true})
  }
  function download(){
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([JSON.stringify(s.data)],{type:'application/json'}))
    a.download='last-call-'+s.percent+'-percent.json'
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
  }
  function restart(back:()=>void){
    page('Start over?')
    add(p('This replaces your Last Call ticket, including choices, repairs, night shifts and crossings. Download a copy first to keep your place.'),
      button('Download ticket',download),button('Go back',back),
      button('Replace this save and start again',()=>{
        s.data=fresh()
        s.resetField()
        close()
        startAgain()
      },'primary'))
  }
  function home(){
    page('Last Call')
    dialog.classList.add('index')
    const d=s.data
    add(p('Side '+(s.index<17?'A':'B')+'    /    Take 115','folio'))
    if(d.step>=6){
      const insert=document.createElement('canvas')
      insert.width=760;insert.height=164;insert.className='leader'
      insert.setAttribute('aria-label','A pencil tracing of the walk through Skymall and six strips of film')
      insert.setAttribute('role','img')
      const c=insert.getContext('2d')!
      c.fillStyle=c.strokeStyle='#ffcf91'
      sketch(c,d.prints,18,23,126,112)
      for(const [i,room] of listeners.entries()){
        const x=184+96*i,heard=!!(d.reverse&(1<<i))
        c.fillStyle=heard?'#ffe9b9':'#f3d9ac77'
        for(let j=0;j<4;j++)for(const y of [12,133])c.fillRect(x+6+22*j,y,11,8)
        c.lineWidth=1;c.strokeStyle=c.fillStyle;c.strokeRect(x,27,90,98)
        c.font='23px Italiana, Georgia';c.textAlign='center'
        c.fillText(heard?room.toUpperCase():number(i),x+45,83,78)
      }
      add(insert)
    }
    if(s.percent===100)add(el('h3','Morning shift'),p(morning,'prose'))
    if(s.done){
      const choice=exchanges[5],answer=d.answers[5]
      add(el('h3',choice.replies[answer]),p(choice.later[answer],'prose'),
        button('Play the ending',()=>listen(108+answer,choice.later[answer])))
    }else{
      const hint=s.scene.hint.replace(/\{[aA]ct\}/g,'use the action control')
      add(p(s.chapter?leader[d.step]:s.reading?title(s.scene.room):s.scene.line,'prose'))
      if(!s.chapter&&s.index>=0&&s.page>0)add(p(book[s.index].pages[s.page-1],'transcript'))
      add(p(hint))
    }
    if(s.percent===100)add(button('Play the morning tape',()=>listen(107,morning)))
    if(d.step>0||s.chapter){
      const cut=s.chapter?d.step:d.step-1
      const {take,text}=recording(cut,d.answers)
      add(button('Replay last recording',()=>listen(take,text),'playback'))
    }
    if(d.load>0)add(p(d.load+' of 6 windows are dark. Sound an arch before you cross it to return power. Each finished chapter also gives a light back.','folio'))
    if(d.job>=0){
      if(d.job<book.length)add(p(address(d.job).clue,'prose'))
      add(button('Pause shift',()=>{d.job=-1;s.resetField();s.save();refresh();home()}))
    }
    if(d.relay>=0)add(button('Pause relay and return to the story',()=>{d.relay=-1;s.save();refresh();home()}))
    if(d.job>=0&&d.job<book.length){
      const reveal=button('Reveal the address',()=>{
        const travel=button('Travel to '+title(s.destination),()=>go(s.destination),'primary')
        reveal.replaceWith(travel)
        travel.focus()
      })
      add(reveal)
    }else if(location()!==s.destination)add(button('Travel to '+title(s.destination),()=>go(s.destination),'primary'))
    if(s.canRead)add(button('Resume here',read))
    if(d.step>=6){
      const channel=el('details')
      channel.append(el('summary','The other ear  ·  '+otherEar.filter((_,i)=>d.reverse&(1<<i)).length+' / 6'))
      channel.append(p('On the back of the ticket, in pencil','folio'),p('“When the tape stops, stand near me. Look at my headphones. You’ll hear what she said before she pressed Record.”','transcript'))
      for(const [i,room] of listeners.entries()){
        if(d.reverse&(1<<i))channel.append(button(number(i)+' · '+title(room),()=>listen(127+i,otherEar[i]),'playback'),p(otherEar[i],'transcript'))
        else if(s.index>addresses[i]||s.index===addresses[i]&&s.page>0)
          channel.append(button('Find the listener in '+title(room),()=>go(room)))
      }
      if(d.reverse===63)channel.append(button('The missing frames',()=>listen(133,splice),'playback'),p(splice,'transcript'))
      add(channel)
    }
    const fold=el('details')
    fold.append(el('summary','Claim ticket 115'),
      p(s.percent+'% complete · '+Math.max(0,s.index)+' / 34 chapters · '+s.nightCount+' / 238 shifts · '+d.crossed.length+' / '+doors.length+' doors','folio'),
      p('Saved on this device. Download a copy to take it with you.'))
    add(fold)
    const status=p('','warning')
    const upload=document.createElement('input')
    upload.hidden=true;add(upload)
    upload.type='file';upload.accept='.json'
    upload.onchange=async()=>{
      const f=upload.files?.[0]
      if(!f)return
      try{
        if(f.size>300000)throw Error()
        const incoming=parse(await f.text())
        status.replaceChildren(button('Replace this story save with the uploaded ticket',()=>{
          s.data=incoming;s.resetField();s.save();refresh();home()
        }))
      }catch{status.textContent='That file is not a valid Last Call ticket. Your save is unchanged.'}
    }
    fold.append(button('Download ticket',download),button('Load ticket',()=>upload.click()),status)
    add(button('Start over',()=>restart(home)))
    const cuts=el('details')
    cuts.append(el('summary','Opening recordings'))
    leader.slice(0,d.step+1).forEach((line,n)=>{
      cuts.append(button(line,()=>listen(n,line),'transcript'))
    })
    add(cuts)
    shifts.forEach((text,j)=>{
      if(book.every((_,i)=>cleared(i,j)))add(p(text,'prose'))
    })
    for(const [i,b] of book.entries()){
      if(i>s.index||i===s.index&&!s.page)break
      if(i===0||movement(i)!==movement(i-1))add(el('h3',movement(i)))
      const row=button(number(i)+'   '+b.title,()=>entry(i),'register')
      const visited=exits(i).filter(id=>d.crossed.includes(b.room+'/'+id)).length
      if(i<s.index)row.append(el('span',nightNames.filter((_,k)=>cleared(i,k)).length+'/7 shifts · '+visited+'/'+exits(i).length+' doors'))
      add(row)
    }
  }
  function cleared(i:number,k:number){
    return k===6?s.data.legs[i]===5:!!(s.data.nights[i]&(1<<k))
  }
  function entry(i:number){
    const d=s.data,b=book[i]
    page(title(b.room))
    add(button('Back to journal',home),button('Visit this room',()=>go(b.room)))
    add(el('h3','Doorways'),p('Walk through each arch to mark it here.'))
    for(const id of exits(i)){
      const key=b.room+'/'+id,crossed=d.crossed.includes(key)
      add(p(title(id)+' · '+(crossed?'crossed':'unseen'),'door'))
      if(crossed&&overhears[key])add(p(overhears[key]))
    }
    if(s.index<i||s.index===i&&s.page===0){add(p('Reach this chapter to read its pages.'));return}
    add(el('h3',b.title))
    b.pages.slice(0,s.index>i?3:s.page).forEach((_,j)=>{
      const {take,text}=recording(5+i*3+j,d.answers)
      add(p(text,'prose'),button('Play cut '+(j+1),()=>listen(take,text),'playback'))
    })
    exchanges.forEach((e,j)=>{
      const answer=d.answers[j]
      if(answer===undefined)return
      if(e.room===b.room)add(p(e.speaker+' · '+e.answers[answer]),p(e.replies[answer],'folio'))
      if(e.echo===b.room&&j<5)add(p(e.later[answer],'folio'))
    })
    if(s.index<=i)return
    if(cleared(i,0))add(el('h3','On the box'),p(b.postcard,'prose'))
    add(el('h3','Night shifts'),p('The first repair reveals a postcard. Finish the same shift in all 34 rooms to recover a page of the night register. Each relay follows five arches on foot.'))
    nightNames.forEach((name,k)=>{
      const field=(k===1||k===2)&&!d.moves[i+'/'+(3+k)]
      const label=name+' · '+(k===6?d.legs[i]+'/5 crossings':field?k===1?address(i).name:d.contacts[i]+'/3 contacts':kinds[(i+3+k)%3])
      if(cleared(i,k))add(p(label+' · done','folio'))
      else if(field)add(button(label,()=>{
        const job=k===1?i:i+book.length
        page(name)
        add(p(k===1?'Return the '+cast[b.room].item+' to '+address(i).name+'. '+address(i).clue:'Close three contacts in '+title(b.room)+'. Each one brings two windows back to life.','prose'),
          button('Start shift',()=>{
            d.job=job;d.relay=-1;s.resetField();s.save();refresh();go(b.room)
          },'primary'),button('Back',()=>entry(i)))
      }))
      else if(k===6)add(button(label,()=>{
        d.relay=i;d.job=-1;s.resetField();s.save();refresh();go(route(i)[d.legs[i]])
      }))
      else add(button(label,()=>puzzle(i,3+k)))
    })
  }
  function read(){
    if(!s.canRead){home();return}
    const i=s.index
    if(s.page===2&&(['cathedral','temple','cloud','disc'].includes(s.nextRoom)||s.data.moves[i+'/2'])){
      puzzle(i,2);return
    }
    passage(i)
  }
  function passage(i:number){
    const step=s.data.step
    const choice=exchanges.find(e=>choiceStep(e.room)===step)
    const witness=choice?exchanges.indexOf(choice):-1
    const voice=110+witness*3
    function commit(answer?:number){
      if(s.data.step!==step)return
      if(answer!==undefined){
        s.data.answers.push(answer)
        dialog.dataset.sent=String(answer+1)
        body.querySelectorAll('.reply').forEach((el,k)=>el.classList.toggle('heard',answer===k))
      }
      s.completePage()
      if(choice&&dialog.open&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
        // Native dialog close immediately removes the top layer in some
        // browsers. Finish this particular answer before releasing it.
        const selected=body.querySelector('.heard')!
        const dissolve=dialog.animate([{opacity:1,offset:0},{opacity:1,offset:.49},{opacity:0}],{duration:940,easing:'ease-in-out'})
        dissolve.onfinish=()=>{
          if(dialog.open&&body.contains(selected))close()
        }
      }else if(dialog.open)close()
      if(!choice)body.replaceChildren()
      refresh()
      finish(step,answer===undefined?undefined:choice?.replies[answer],answer===undefined||s.done?-1:voice+answer+1)
    }
    if(!choice){commit();return}
    page(choice.speaker)
    dialog.classList.add('encounter')
    const last=choice.room==='maze'
    const ask=p(last?book[i].pages[2]:choice.question,'prose')
    ask.id='question'
    dialog.setAttribute('aria-describedby',ask.id)
    const answers=choice.answers.map((text,k)=>button(text,()=>commit(k),'reply'))
    add(ask,reflections(dialog,witness,answers,preview))
    question(last?step:voice)
  }
  function puzzle(i:number,slot:number){
    const board=lamp(i,slot),{n,kind,solution,initial,altered}=board
    const id=i+'/'+slot
    const cells=s.data.moves[id]??initial.slice()
    const main=slot===2
    page(kinds[kind])
    dialog.classList.add('repair')
    add(p((main?book[i].title:nightNames[slot-3])+' · '+title(book[i].room),'folio'))
    add(p([
      'Turn the pieces to carry light from the top left to every star. Gold pieces are connected.',
      'Light the windows in each row and column. Numbers give the lengths of lit groups in order, separated by at least one dark window. Tap again to mark a gap, then again to clear it.',
      'Quiet every glowing chime. Tap to switch it and its '+(altered?'diagonal neighbours.':'neighbours above, below, left and right.')+' Tap again to undo.'
    ][kind]))
    if(altered)add(p([
      'The two sides of the board join, as do the top and bottom.',
      'Read the column numbers from the bottom up. Row numbers still run left to right.',
      'The light travels in an X.'
    ][kind],'folio'))
    const grid=el('div','','lampGrid')
    grid.style.setProperty('--size',String(n))
    const numbers=clues(n,solution)
    const items:HTMLButtonElement[]=[]
    const labels:HTMLElement[]=[]
    if(kind===1){
      grid.classList.add('windows')
      grid.append(el('span'))
      for(let j=0;j<n;j++){
        labels[j+n]=el('span',(altered?numbers[j+n].split(' ').reverse().join(' '):numbers[j+n]).replaceAll(' ','\n'))
        grid.append(labels[j+n])
      }
    }
    const status=p('','folio')
    status.setAttribute('aria-live','polite')
    function paint(){
      const on=view(board,cells)
      if(solved(board,cells,on)){
        delete s.data.moves[id]
        tone(7)
        if(main){
          // Keep the repair if the player closes the page before reading it.
          s.data.moves[id]=cells;s.save();passage(i)
        }else{
          s.data.nights[i]|=1<<(slot-3);s.save();refresh()
          page('Shift complete')
          const count=book.filter((_,j)=>cleared(j,slot-3)).length
          if(slot===3)add(p(book[i].postcard,'prose'))
          if(count===book.length)add(p(shifts[slot-3],'prose'))
          if(s.percent===100)add(p(morning,'prose'))
          add(p(nightNames[slot-3]+' · '+count+' / 34 rooms restored.'),
            button('Return to '+title(book[i].room),()=>entry(i),'primary'),button('Journal',home))
        }
        return
      }
      const current=kind===1?clues(n,cells):[]
      labels.forEach((node,j)=>node.classList.toggle('matched',numbers[j]===current[j]))
      items.forEach((item,j)=>{
        const v=cells[j],lit=on.has(j)
        item.classList.toggle('lit',lit)
        const state=kind===1&&v===2?'gap':lit?'lit':'dark'
        item.setAttribute('aria-label','Row '+(Math.floor(j/n)+1)+', column '+(j%n+1)+', '+state+(kind===0?', '+['up','right','down','left'].filter((_,k)=>v&(1<<k)).join(' '):''))
        if(kind===0)item.innerHTML='<svg viewBox="0 0 32 32"><path d="'+['M16 16V0','M16 16H32','M16 16V32','M16 16H0'].filter((_,k)=>v&(1<<k)).join('')+'"/><circle cx="16" cy="16" r="'+(j?3:6)+'" fill="currentColor"/></svg>'
        else item.innerHTML=state==='gap'?'<svg><use href="#close"/></svg>':'<i></i>'
      })
      status.textContent=on.size+' lit'
    }
    cells.forEach((_,j)=>{
      if(kind===1&&j%n===0){
        labels[j/n]=el('span',numbers[j/n]);grid.append(labels[j/n])
      }
      const item=button('',()=>{move(board,cells,j);tone(j%8);store()})
      items.push(item);grid.append(item)
    })
    function store(){
      s.data.moves[id]=cells;s.save();paint()
    }
    add(grid,status,button('Hint',()=>{
      const j=solution.findIndex((v,j)=>kind===1?v!==Number(cells[j]===1):v!==cells[j])
      if(j>=0){
        items[j].focus()
        status.textContent='Row '+(Math.floor(j/n)+1)+', column '+(j%n+1)+' · '+(kind===0?'turn until it connects '+['up','right','down','left'].filter((_,k)=>solution[j]&(1<<k)).join(' and '):kind===1?solution[j]?'light this window':'leave this window dark':'strike this chime once')
      }
    }),button('Reset board',()=>{cells.splice(0,cells.length,...initial);store()}),button('Save and close',close))
    paint()
  }
  function needsPanel(){
    return exchanges.some(e=>choiceStep(e.room)===s.data.step)||
      s.page===2&&(['cathedral','temple','cloud','disc'].includes(s.nextRoom)||!!s.data.moves[s.index+'/2'])
  }
  return {home,read,needsPanel,restart}
}
