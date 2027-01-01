import {cardFor,cards,schools,styles,roles,moves,follow,canRob} from './escort-cards.mjs'
import {moveArt} from './arena-art.mjs'

export function schoolBook(school,seat){
 const style=styles[school]
 return `<h2>${school} · ${style.title}</h2><p>${style.tip}</p>
 ${moves.map(id=>{
   const first=cardFor({school},id),next=cards[first.next]
   return `<div class="lineage ${seat&&follow(seat)===first.next?'available':''}">
    <div>${moveArt(next.art)}</div>
    <div><b>${first.name} → ${next.name}</b>
    <small>${roles[first.role]} → ${roles[next.role]}</small>
    <p>${next.text}</p></div></div>`
 }).join('')}`
}
export function schoolMenu(taken=[],active=schools.find(s=>!taken.includes(s))){
 if(taken.includes(active))active=schools.find(s=>!taken.includes(s))
 return `<div class="school-grid">${schools.map((s,i)=>`<button type="button" data-pick="${s}" aria-pressed="${active===s}" ${taken.includes(s)?'disabled':''}>
   ${moveArt('master'+i)}<span><b>${s}</b><small>${taken.includes(s)?'已入座':styles[s].title}</small></span>
   </button>`).join('')}</div>
   <div class="school-tip"><p>${styles[active].tip}</p><button type="button" data-book="${active}">看三招 ›</button></div>`
}
export function examine(v,i,who){
 const p=v.players[i],special=follow(p)
 const target=p.school==='峨眉'?'下家是'+who((i+1)%v.size)+'。':''
 const clue=p.spent?'接招已用。':special?'本趟可接「'+cards[special].name+'」。':'每局可接一次。'
 const record=v.history.map((h,j)=>{
   const card=cardFor(p,h.played[i])
   return `<p>第${j+1}趟 · ${card.name}　${roles[card.role]}${card.role===h.resolved[i]?'':' → '+roles[h.resolved[i]]}　+${h.awards[i]} 两</p>`
 }).join('')
 return `<div class="scout">${who(i)} · ${p.total} 两　${p.style||''}</div>
   ${record}
   ${v.phase==='end'?'':`<p class="clue">${target}${clue}${canRob(p)?'':'上趟抢过，本趟禁抢。'}</p>`}
   ${schoolBook(p.school,v.phase==='end'?null:p)}`
}
