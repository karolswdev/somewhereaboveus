// THE TAPE LOADING. The first time a machine meets a room the picture stops while the driver makes its programs, and
// nothing that runs here can move it. This is the deck's own display over the stopped picture: one word, a scale of
// ticks and an index that hunts along it. It is moved by the compositor alone (transform and opacity, on layers drawn
// beforehand), so it goes on while everything else stands still. When the room has come up the index finds the middle
// and the display goes with the dissolve.
const ink='cubic-bezier(.22,1,.36,1)',swing='cubic-bezier(.45,.05,.55,.95)'
/** Where the index is and when, as parts of half the scale: never the same stroke twice running, and never at rest. */
const hunt=[[0,.1],[.18,-.72],[.42,.6],[.62,-.38],[.82,.8],[1,.1]]
const reach=90
/** Milliseconds a wait has gone on before anything is said of it. Shorter ones are over before a word could be read, and
 * a word that is gone again before that only points at a pause nobody would have noticed. */
export const patience=430

export class Loading{
  private el=document.getElementById('loading')!
  private index=this.el.querySelector<HTMLElement>('i')!
  private calm=matchMedia('(prefers-reduced-motion:reduce)')
  private moves:Animation[]=[]
  private leaving?:Animation
  /** Asked for, and not yet told to go. */
  on=false
  /** When the first of it is to be seen (performance.now). The compositor keeps to this whatever the page is doing, and
   * what the page can read of it is as old as the frame it is in: this is what says whether it has been seen. */
  private due=0
  private get unseen(){return performance.now()<this.due}
  /** It comes up `delay` ms from now whatever the page is doing by then: `ready` or `drop` in time, and it was never there. */
  up(delay=0){
    if(this.on)return
    this.clear()
    this.on=true
    const from=performance.now()
    this.due=from+delay
    this.el.hidden=false
    const {el,index,calm}=this
    this.moves=[el.animate([{opacity:0},{opacity:1}],{duration:240,delay,easing:ink,fill:'both'})]
    // (Counted from here, and not from whichever frame next gets through.)
    this.moves[0].startTime=from
    if(calm.matches)this.moves.push(index.animate([{opacity:1},{opacity:.6}],{duration:1400,easing:'ease-in-out',iterations:Infinity,direction:'alternate'}))
    else this.moves.push(
      index.animate(hunt.map(([offset,x])=>({offset,transform:`translateX(${x*reach}px)`,easing:swing})),{duration:4200,iterations:Infinity,iterationStart:.1}),
      el.querySelector('b')!.animate([{transform:'translateY(0)'},{transform:'translateY(-126vh)'}],{duration:5200,iterations:Infinity,iterationStart:.3}))
  }
  /** The room has been drawn. If nothing has been seen by now, nothing will be. */
  ready(){if(this.on&&this.unseen)this.away()}
  /** The tape has caught: the index comes to the middle from wherever it was, and the display goes. */
  settle(){
    if(!this.on)return
    if(this.unseen){this.away();return}
    this.on=false
    const {el,index}=this,seen=getComputedStyle(el).opacity,at=getComputedStyle(index).transform
    if(!this.calm.matches)this.moves.push(index.animate([{transform:at},{transform:'translateX(0)'}],{duration:300,easing:ink,fill:'forwards'}))
    const out=this.leaving=el.animate([{opacity:seen},{opacity:0}],{duration:420,easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'})
    out.onfinish=()=>{if(this.leaving===out)this.clear()}
  }
  /** Not needed after all: gone at once if it was never seen, and as it always goes if it was. */
  drop(){this.settle()}
  private away(){this.on=false;this.clear()}
  private clear(){
    this.leaving=undefined
    for(const m of this.moves)m.cancel()
    this.moves=[]
    for(const m of this.el.getAnimations())m.cancel()
    this.el.hidden=true
  }
}
