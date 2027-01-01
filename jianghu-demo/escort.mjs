import {randomInt} from 'node:crypto'
import {cards,canRob,follow,stakes,moves,handIds} from './escort-cards.mjs'
export {stakes,moves}

export function settle(played,amount){
  const shown=played.map(id=>cards[id].role)
  const hands=played.filter(id=>!moves.includes(id)).length
  const count=(row,k)=>row.filter(x=>x===k).length
  const grabs=count(shown,'rob'),blocks=count(shown,'counter')
  // Read the printed intentions once. No reaction can trigger a second reaction.
  const resolved=played.map((id,i)=>{
    const neighbor=shown[(i+1)%shown.length]
    switch(id){
      case 'rush': if(grabs===2)return 'counter';break
      case 'flow': if(!grabs&&blocks===1)return 'guard';break
      case 'redirect': if(grabs===1)return 'counter';break
      case 'quake': if(!blocks&&count(shown,'guard')>1)return 'rob';break
      case 'lotus': if(!grabs&&blocks>1)return 'guard';break
      case 'staff': if(blocks)return 'guard';break
      case 'ribbon': if(neighbor==='counter')return 'guard';break
      case 'echo': if(!grabs&&neighbor==='guard')return 'rob';break
      case 'switch': if(hands===1&&!grabs)return 'rob';break
    }
    return shown[i]
  })
  const rob=count(resolved,'rob'),counter=count(resolved,'counter')
  const win=rob&&counter?'counter':rob===1?'rob':'guard'
  const reason=rob&&counter?'intercept':rob===1?'take':rob?'clash':counter?'miss':'share'
  const base=resolved.flatMap((role,i)=>role===win?[i]:[])
  // Sharing always refers to the original winners. No cascading payouts.
  const extra=played.flatMap((id,i)=>{
    if(base.includes(i))return []
    const triggers={
      heavy:reason==='intercept',
      return:reason==='miss'&&base.length>0,
      yin:reason==='take',
      bond:base.includes((i+1)%played.length),
      net:reason==='clash',
      scavenge:!rob&&counter>=2,
      bowl:base.length===1,
      moon:hands===1&&base.length>0,
      ambush:base.some(j=>!moves.includes(played[j]))
    }
    return triggers[id]?[i]:[]
  })
  const winners=[...base,...extra]
  return {reason,resolved,extra,awards:played.map((_,i)=>winners.includes(i)?amount/winners.length:0)}
}

// Estimate alternatives only from visible seats and the cards they could play.
// No secret choices or tokens reach this function.
export function companion(seats,i,round,random=()=>randomInt(10000)/10000,combo=false){
  const me=seats[i], rivals=seats.filter((_,j)=>j!==i)
  const threats=rivals.filter(canRob).length
  const next=combo&&follow(me)
  if(next&&me.school){
    const options=handIds(me,true)
    const totals=options.map(()=>0)
    for(let t=0;t<18;t++){
      const guessed=seats.map((p,j)=>{
        if(i===j)return 'guard'
        const moves=handIds(p,true)
        if(follow(p)&&random()<.38)return follow(p)
        return moves[Math.floor(random()*moves.length)]
      })
      for(const [k,id] of options.entries()){
        guessed[i]=id
        totals[k]+=settle(guessed,stakes[round]).awards[i]
      }
    }
    // Save the once-only technique if it changes little on the second leg.
    const lift=(totals.at(-1)-Math.max(...totals.slice(0,-1)))/18
    const chance=lift>1.5 ? .88 : lift<0 ? .10 : round===1 ? .25 : .56
    if(random()<chance)return next
  }else if(next&&random()<(round===1 ? .48 : .74))return next
  const behind=me.total<Math.max(...rivals.map(p=>p.total))
  const rob=!canRob(me)?0:(round===0?22:33)+(behind?8:0)+(me.style==='敢抢'?14:0)
  const counter=threats===0?0:18+threats*5+(me.style==='善截'?13:0)
  const guard=32+(me.style==='稳守'?18:0)
  const roll=random()*(guard+rob+counter)
  return roll<rob?'rob':roll<rob+counter?'counter':'guard'
}
