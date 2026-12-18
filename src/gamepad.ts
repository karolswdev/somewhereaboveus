import {Vector2} from 'three'

function stick(pad:Gamepad,index:number,v:Vector2,squared=false){
  v.set(pad.axes[index]||0,pad.axes[index+1]||0)
  const amount=Math.max(0,(Math.min(1,v.length())-.15)/.85)
  v.setLength(squared?amount*amount:amount)
}

export class Controller {
  move=new Vector2()
  look=new Vector2()
  rise=false
  sprint=false
  private held=0
  poll(press:(button:number)=>void){
    const pads=navigator.getGamepads?.()
    const pad=pads&&Array.from(pads).find(p=>p?.connected!==false&&p!=null)
    if(!pad){
      this.held=0
      this.move.set(0,0);this.look.set(0,0);this.sprint=this.rise=false
      return false
    }
    stick(pad,0,this.move)
    stick(pad,2,this.look,true)
    let held=0
    for(let i=0;i<pad.buttons.length;i++){
      const b=pad.buttons[i]
      if(b&&(b.pressed||b.value>.16)){
        held|=1<<i
        if(!(this.held&(1<<i)))press(i)
      }
    }
    this.held=held
    this.rise=!!(held&((1<<4)|(1<<5)))
    this.sprint=!!(held&((1<<6)|(1<<7)|(1<<10)))
    return !!(held||this.move.lengthSq()||this.look.lengthSq())
  }
}
