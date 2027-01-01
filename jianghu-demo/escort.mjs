import {randomInt} from 'node:crypto'

import {cards,canRob,follow,stakes,moves} from './escort-cards.mjs'
export {stakes,moves}
export function settle(played,amount){
  const count=k=>played.filter(x=>cards[x].role===k).length
  const rob=count('rob'), counter=count('counter')
  const win=rob&&counter?'counter':rob===1?'rob':'guard'
  const reason=rob&&counter?'intercept':rob===1?'take':rob?'clash':counter?'miss':'share'
  // Determine the original winners first. Follow-ups never cause another response.
  const bonus={intercept:'heavy',miss:'return',take:'yin'}[reason]
  const extra=played.flatMap((k,i)=>k===bonus&&count(win)>0?[i]:[])
  const n=count(win)+extra.length
  return {reason,extra,awards:played.map((k,i)=>cards[k].role===win||extra.includes(i)?amount/n:0)}
}

// Call with public records only. A companion cannot observe a pending choice.
export function companion(seats,i,round,random=()=>randomInt(10000)/10000,combo=false){
  const me=seats[i], rivals=seats.filter((_,j)=>j!==i)
  const threats=rivals.filter(canRob).length
  const next=combo&&follow(me)
  if(next&&random()<(round===1 ? .48 : .74))return next
  const behind=me.total<Math.max(...rivals.map(p=>p.total))
  const rob=!canRob(me)?0:(round===0?22:33)+(behind?8:0)+(me.style==='敢抢'?14:0)
  const counter=threats===0?0:18+threats*5+(me.style==='善截'?13:0)
  const guard=32+(me.style==='稳守'?18:0)
  const roll=random()*(guard+rob+counter)
  return roll<rob?'rob':roll<rob+counter?'counter':'guard'
}
