import {sects,treasures} from './content.mjs'
import {collect,forms,links,moveName,moves,needsNext,recipe,relicText} from './builds.mjs'

const title=(s,i)=>moveName(s,moves[i])+' · '+forms[s][i][0]
export function mastery(p,round){
  const s=p.sect
  if(round===1)return '<h3>21 岁 · 先精进一招</h3><p>每地首次打出该武功并获胜时生效，临时武功也算。27 岁补齐另一招。</p><div class="manual">'+forms[s].map(([,text],i)=>
    `<label><input type="radio" name="form" value="${i}" ${i?'':'checked'}> ${title(s,i)}<small>${text}</small></label>`).join('')+'</div>'
  if(round!==3)return ''
  const i=p.mastered===1?1:0
  return '<div class="forecast"><b>27 岁 · 领悟 '+title(s,i)+'</b><br>'+forms[s][i][1]+'。本轮起两招各自每地生效一次。</div>'
}
export function equipment(items){
  const relics=items.filter(c=>c.type==='宝藏')
  if(!relics.length)return ''
  return '<label for="relic">随身宝藏 · 每件每轮用一地，不占牌位</label><select id="relic"><option value="">本地不带</option>'+relics.map(c=>`<option value="${c.id}" ${c.used?'disabled':''}>${c.name}${c.used?' · 本轮已用':''}</option>`).join('')+'</select>'
}
export function traits(p){
  return moves.flatMap((_,i)=>p.mastered&(1<<i)?[forms[p.sect][i][0]]:[]).concat(p.relic||[]).join(' · ')
}
export function advice(p,state,selected,item){
  const pack=state.phase==='pack', s=p.sect
  const pool=(pack?state.stock:state.bag)
  const keys=pool.filter(c=>selected.includes(c.id)).map(c=>c.key)
  if(item?.name==='玄铁剑')keys.push('secret')
  const last=state.fight.wave===state.fight.count
  const rows=[]
  if(item)rows.push('<b>'+item.name+'</b>　'+relicText(item.name))
  const ready=collect(p,keys)
  for(const l of ready){
    const prefix=last&&needsNext(l.action)?'末波无后续':pack?'可发动':'胜后'
    rows.push('<b>'+prefix+' · '+l.name+'</b>　'+l.text)
  }
  for(const l of links){
    if((l.sect!==null&&l.sect!==s)||ready.includes(l))continue
    const have=k=>pool.some(c=>c.key===k)||keys.includes(k)
    const started=l.previous.length&&l.previous.every(k=>p.previous.includes(k))
    if(!pack&&last&&!started&&l.previous.length)continue
    if(!l.now.every(have)||(!started&&!l.previous.every(have)))continue
    if(!pack&&last&&needsNext(l.action))continue
    const step=started?'可接招':l.previous.length?'分两波':'同波出'
    rows.push('<b>'+step+' · '+recipe(l,s)+'</b>　'+l.text)
  }
  for(const [i,key] of moves.entries()){
    if(!(p.mastered&(1<<i))||!pool.some(c=>c.key===key))continue
    if(p.usedForms&(1<<i))rows.push(title(s,i)+' · 本地已触发')
    else if(!keys.includes(key))rows.push(title(s,i)+'　'+forms[s][i][1])
  }
  return rows.length?'<div class="insight">'+rows.map(r=>'<div>'+r+'</div>').join('')+'</div>':''
}
export function buildBook(){
  return '<details open><summary>联招谱 · ＋ 同波打出，→ 连胜两波</summary><p>只算自己的牌。平招断连，换地清空。临时牌也可接招，末波没有下波或撤退收益。</p>'+
    links.map(l=>'<p><b>'+(sects[l.sect]||'江湖')+' · '+l.name+'</b>　'+recipe(l,l.sect??0)+'<br>'+l.text+'</p>').join('')+
    '</details><details><summary>武功精进 · 21 岁选一，27 岁补齐</summary><p>每招每地首次打出并获胜生效。需要下一波的效果在末波无效。</p>'+
    forms.map((pair,s)=>pair.map(([,text],i)=>'<p><b>'+sects[s]+' · '+title(s,i)+'</b><br>'+text+'</p>').join('')).join('')+
    '</details><details><summary>随身宝藏 · 每件每轮用一地</summary><p>每地最多一件，锁定后公开。即使战败也保留宝藏和 4 分。</p>'+
    treasures.map(t=>'<p><b>'+t+'</b>　'+relicText(t)+'</p>').join('')+'</details>'
}
