import {insights,styleIndex} from './progression.mjs'
import {stats,sects,baseStats,schoolLine,goals,paths,pathText,disciplines} from './content.mjs'
import {forms,moveName,moves,relicText} from './builds.mjs'
import {powerRange} from './decision.mjs'
import {art} from './art.mjs'

export function sheetModel(v){
  const p=v.players[v.me]
  const active=p.active&&['pack','fight','retreat'].includes(v.phase)
  const next=v.phase==='retreat'
  const target=active?(next?v.fight.next:v.fight.enemy):null
  const focus=target?.need[0].attr??null
  const resource=[
    '护体 '+p.guard+' / 6',
    active&&p.charged?'已蓄气 1 / 1':'蓄气 0 / 1',
    '剑意 '+p.blades+' / 2',
    active&&v.bag.some(c=>c.id===v.cache)?'已藏 1 张':'藏牌 0 / 1',
    active&&v.mode?.partner!=null?'已选搭档':active&&v.players.filter(q=>q.active).length===1?'独自迎敌':'暗选搭档',
    active&&v.bet?'已押 '+v.bet+' 银':active&&v.players.filter(q=>q.active).length>1&&v.fight.wave<v.fight.count?'可押 '+Math.min(2,p.silver)+' 银':'独退押银'
  ][p.sect]
  return {values:baseStats(p.sect,p.growth),focus,label:next?'下波':'本波',resource,active}
}

export function personalTotal(v,ids,mode){
  const {values,focus}=sheetModel(v)
  if(focus===null)return ''
  const {min,max,text}=powerRange(v,ids,mode)
  const base=values[focus]
  const total=min===max?base+min:(base+min)+'～'+(base+max)
  return '我的'+stats[focus]+' '+base+' ＋ 出力 '+text+' ＝ '+total
}

export function playerSheet(v,esc,itemList){
  const p=v.players[v.me]
  if(p.sect==null||v.phase==='choose')return ''
  const route=schoolLine(p.sect,p.lineage)
  const {values,focus,label,resource,active}=sheetModel(v)
  const taught=paths[p.sect].flatMap(([name],i)=>p.training[i]?
    [name+' · '+p.training[i]+' 重　'+pathText(p.sect,i,p.training[i])]:[])
  const mastered=forms[p.sect].flatMap(([name,text],i)=>p.mastered&(1<<i)?
    [moveName(p.sect,moves[i])+' · '+name+(active&&(p.usedForms&(1<<i))?'（本地已用）':'')+'　'+text]:[])
  const statRow=values.map((n,i)=>`<span class="ability ${i===focus?'tested':''}">${i===focus?'<em>'+label+'</em>':''}${stats[i]} <strong>${n}</strong></span>`).join('')
  const held=active&&p.relic
  return `<details class="self-sheet" id="self-sheet">
    <summary>
      <span class="self-badge">${art([2,4,0,6,3,8][p.sect])}</span>
      <span class="self-id"><b>${esc(p.name)}</b><small>${sects[p.sect]} · ${route.name}</small></span>
      <span class="ability-row">${statRow}</span>
      <span class="self-funds">现银 <strong>${p.silver}</strong>　声望 <strong>${p.merit}</strong></span>
      <span class="self-focus" id="self-focus">${resource}</span>
      <span class="self-toggle">我的属性</span>
    </summary>
    <div class="self-body">
      <p><b>基础属性</b>　初始擅长项 5，其余 4。每波只取高亮项，再加出力。修炼累计　${stats.map((s,i)=>s+' ＋'+p.growth[i]).join(' · ')}。</p>
      <div class="self-grid">
        <section><h3>师门目标 · ${p.completed?'已获 2 声望':'本轮可得 2 声望'}</h3><p>${goals[p.sect]}</p>
        <p>${disciplines[p.sect]}</p><p>${route.plan}</p></section>
        <section><h3>我的钱庄</h3><p>现银 ${p.silver}　存款 ${v.bank}　欠款 ${v.debt}</p>
        <p>若现在结算，未抵清的债务扣 ${Math.max(0,v.debt-v.bank-p.silver)} 分。</p>
        <p>随身宝藏　${held?held+' · '+relicText(held):'未携带'}</p></section>
      </div>
      <h3>${v.round<2?'24 岁领悟':'流派心诀'} · ${insights[styleIndex(p)][0]}</h3><p>${insights[styleIndex(p)][1]}每地一次。</p>
      <details><summary>本局常备 ${v.deck.length} 张 · 本命 ${v.deck.find(c=>c.key===v.core)?.name??'30 岁选定'}</summary>
        <p>${v.deck.map(c=>c.name+' · '+(v.stock.some(x=>x.id===c.id)?'可带':v.bag.some(x=>x.id===c.id)?'在手':c.key===v.core||v.slot>=2?'下地可带':v.phase==='pack'&&!p.done?'调息中':'已离手')).join('<br>')}</p></details>
      <h3>心法与精进</h3><p>${[...taught,...mastered].join('<br>')||'尚未修习'}</p>
      <details><summary>库存 ${v.stock.length} 张 · 入场 ${v.bag.length} 张</summary><p>库存　${itemList(v.stock)}</p><p>入场　${itemList(v.bag)}</p></details>
      <details><summary>人脉与藏品 · ${v.items.length} 件</summary><p>${itemList(v.items)}</p></details>
    </div>
  </details>`
}
