import {insights,gates,growthRounds,choices,styleIndex,defaultGrowth,resolvePreset} from './progression.mjs'
import {moveName,links,recipe} from './builds.mjs'

import {ages,stats,baseStats,sects,schoolLine,electives,lineages,lineCards,common,commonKeys,tacticOptions} from './content.mjs'
import {face} from './art.mjs'

export function lineageChoices(sect,prior=0){
  return `<h3>${sects[sect]} · 选择本局流派</h3><p class="muted">同门二选一，拜师后本局固定。开局可收下这对专属牌，24 岁领悟本流心诀。</p><div class="lineage-grid">${[0,1].map(i=>{
    const route=schoolLine(sect,i)
    return `<label class="lineage-option"><input type="radio" name="lineage" value="${i}" ${i===prior?'checked':''}><b>${route.name}</b>
      <p>${route.plan}</p><div class="duet">${electives(sect,i).map(face).join('')}</div>
      <small>试试　${route.example}</small>${insight({sect,lineage:i})}</label>`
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
  return `<h3>${l.name} · 开局选两张常备牌</h3><small>另有四张本门牌自动入组。学会的牌本局保留，每轮再学一张。</small><p>${l.plan}　<small>${l.example}</small></p><div class="lineage-grid loadout">
    ${group(weapon,'focus',common.length,choices,'换江湖锦囊 · 九选一')}
    ${group(trick,'tactic',4,tactical,'换本门奇招或通用战术')}</div>`
}
export function lineageBook(){
  return '<h3>六派十二流 · 专属牌</h3>'+lineages.map((l,i)=>`<details><summary>${sects[i>>1]} · ${l.name}　${l.plan}</summary><div class="duet">${lineCards.slice(i*2,i*2+2).map(face).join('')}</div><p>试试　${l.example}</p>${insight({sect:i>>1,lineage:i%2})}</details>`).join('')
}

export function insight(p,used=false){
  const [name,text]=insights[styleIndex(p)]
  return `<div class="line-skill"><b>${name} · ${used?'本地已用':'每地一次'}</b>　${text}</div>`
}
export function learnPanel(v){
  const p=v.players[v.me],deck=v.deck,round=v.round
  const gate=gates[round]
  let html=`<div class="journey"><b>${ages[round]} 岁 · ${['初入江湖','精进一招','领悟心诀','两招贯通','定本命牌','修炼圆满','决战江湖'][round]}</b>
    <span>各波均值　${gate.join(' → ')}${round>=4?'　次波起多 2 银':''}</span></div>`
  if(!deck.length)return html+lineSupply(p)
  if(round===2)html+=insight(p)
  if(growthRounds.includes(round)){
    const preferred=defaultGrowth(p)
    html+='<h3>修炼一项 · 本局永久 ＋1</h3><div class="cultivate">'+baseStats(p.sect,p.growth).map((n,i)=>
      `<label><input name="grow" type="radio" value="${i}" ${i===preferred?'checked':''} ${p.growth[i]>=2?'disabled':''}>${stats[i]} <b>${n}${p.growth[i]>=2?' 已满':' → '+(n+1)}</b></label>`).join('')+'</div>'
  }
  if(round===4)html+=`<h3>定一张本命牌</h3><p>从此前学会的常备牌里选一张，以后每地都可带。选定后本局不再更换。</p>
    <select id="core" aria-label="本命牌">${deck.map(c=>`<option value="${c.key}" ${c===deck.find(x=>x.lineName)?'selected':''}>${c.name}</option>`).join('')}</select><small id="core-text">${(deck.find(c=>c.lineName)??deck[0]).text}</small>`
  const options=choices(p,deck)
  const tile=(c,i)=>{
    const combo=links.find(l=>(l.sect==null||l.sect===p.sect)&&[...l.previous,...l.now].includes(c.key)&&[...l.previous,...l.now].every(k=>k===c.key||deck.some(d=>d.key===k)))
    return `<div><label class="tile"><input type="radio" name="learn" value="${c.key}" ${i===0?'checked':''}>${face(c)}</label>${combo?'<small>可接招 · '+recipe(combo,p.sect)+'</small>':''}</div>`
  }
  return html+`<h3>再学一招 · 常备 ${deck.length} → ${deck.length+1} 张</h3><small>推荐三招，点选后确认补给。<span class="swipe">可左右滑动。</span></small>
    <div class="study-cards">${options.slice(0,3).map(tile).join('')}</div>
    <details><summary>另选其他招式 · ${options.length-3} 张</summary><div class="deck">${options.slice(3).map(c=>tile(c,-1)).join('')}</div></details>
    <p class="study-picked" aria-live="polite">本轮学会　<b id="learn-picked">${options[0].name}</b>　·　旧牌全部保留</p>`
}

export function routines(v){
  const p=v.players[v.me]
  const pair=electives(p.sect,p.lineage).map(c=>c.key)
  const basic=links.find(l=>l.sect===p.sect)
  const options=[['收藏',v.pinned],['本流',pair],...v.presets.map(keys=>['最近',keys]),[basic.name,[...basic.previous,...basic.now]]]
  const seen=new Set()
  return options.flatMap(([label,keys])=>{
    if(!keys)return []
    const hash=[...keys].sort().join()
    if(seen.has(hash))return []
    const ids=resolvePreset(v.stock,keys)
    const name=k=>v.deck.find(c=>c.key===k)?.name||v.stock.find(c=>c.key===k)?.name||moveName(p.sect,k)
    if(!ids&&label===basic.name)return []
    if(!ids&&!keys.every(k=>v.deck.some(c=>c.key===k))&&label!=='收藏')return []
    seen.add(hash)
    return [{label,ids,names:keys.map(name).join(' · ')}]
  })
}
export function routinePanel(v){
  const rest=v.deck.filter(c=>!v.stock.some(x=>x.id===c.id))
  const buttons=routines(v).map(({label,ids,names},i)=>
    `<button type="button" data-preset="${i}" ${ids?'':'disabled'}><b>${label}</b>　${names}${ids?'':' · 未齐'}</button>`).join('')
  return `<div class="routines">${buttons?'<span>一键带牌</span>'+buttons:''}
    <label><input type="checkbox" id="pin" disabled>收藏本套</label></div>
    <div class="recover">${rest.length?'<b>调息中</b>　'+rest.map(c=>c.name).join('、')+' · 下地可带':'常备牌全齐'}<span id="rest-tip"></span></div>`
}
