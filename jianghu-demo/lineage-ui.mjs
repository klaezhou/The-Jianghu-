import {sects,schoolLine,electives,lineages,lineCards,common,commonKeys,tacticOptions} from './content.mjs'
import {face} from './art.mjs'

export function lineageChoices(sect,prior=0){
  return `<h3>${sects[sect]} · 选择本局流派</h3><p class="muted">同门二选一，拜师后本局固定。每轮可领这对专属牌，也可以换通用牌。</p><div class="lineage-grid">${[0,1].map(i=>{
    const route=schoolLine(sect,i)
    return `<label class="lineage-option"><input type="radio" name="lineage" value="${i}" ${i===prior?'checked':''}><b>${route.name}</b>
      <p>${route.plan}</p><div class="duet">${electives(sect,i).map(face).join('')}</div>
      <small>试试　${route.example}</small></label>`
  }).join('')}</div>`
}
export function lineSupply(p){
  const [weapon,trick]=electives(p.sect,p.lineage)
  const l=schoolLine(p.sect,p.lineage)
  const group=(c,name,value,options,caption)=>`<section class="elective">
    <label class="tile"><input type="radio" name="${name}" value="${value}" checked>${face(c)}</label>
    <details><summary>${caption}</summary><div class="deck">${options.map((card,i)=>`<label class="tile"><input type="radio" name="${name}" value="${i}">${face(card)}</label>`).join('')}</div></details>
    <small data-pick="${name}">已选 · ${c.name}</small></section>`
  const choices=common.map(([name,text],i)=>({name,text,key:commonKeys[i],source:'江湖',type:'锦囊'}))
  const tactical=tacticOptions(p.sect).map(([name,text,key],i)=>({name,text,key,type:'锦囊',source:i===3?sects[p.sect]:'战术'}))
  return `<h3>${l.name} · 本轮配牌</h3><p>${l.plan}　<small>${l.example}</small></p><div class="lineage-grid loadout">
    ${group(weapon,'focus',common.length,choices,'换江湖锦囊 · 九选一')}
    ${group(trick,'tactic',4,tactical,'换本门奇招或通用战术')}</div>`
}
export function lineageBook(){
  return '<h3>六派十二流 · 专属牌</h3>'+lineages.map((l,i)=>`<details><summary>${sects[i>>1]} · ${l.name}　${l.plan}</summary><div class="duet">${lineCards.slice(i*2,i*2+2).map(face).join('')}</div><p>试试　${l.example}</p></details>`).join('')
}
