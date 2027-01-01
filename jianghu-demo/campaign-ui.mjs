import {foeArt,moveArt} from './arena-art.mjs'
import {foes,tricks,relics,paths,master} from './arena-content.mjs'
import {cards,kits} from './arena.mjs'

const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const title=(v,i)=>v.schools[i]+' · '+(v.me===i?'我':esc(v.names[i]))
const trait=(s,t)=>t==='master'?cards[master(s)]:paths[s][Number(t.at(-1))]
const stepName={camp:'整备',market:'地下黑市',event:'个人奇遇',crown:'武林盟主'}
const item=x=>x.type+' · '+x.name+' '+x.points+'分'
const gearName=c=>tricks[c.gear]?.[0]
const mark={宝藏:'宝',人脉:'缘',姻缘:'姻',公共秘籍:'卷',锦囊:'计'}
export function stockCost(c,key){
 if(!c?.source||c.gear!==key)return ''
 return c.slot===0&&c.relic==='沉香匣'?'沉香匣保护，本战不耗散牌。':'使用后消耗一张散牌。'
}
function banner(v){
 const c=v.campaign
 return `<div class="season">
   <div><b>${c.age} 岁</b>　${stepName[v.phase]||c.route[c.slot].site} <small>第 ${v.round} / 7 轮${!stepName[v.phase]?' · 第 '+(c.slot+1)+' 战':''}</small></div>
   <div class="years">${Array.from({length:7},(_,i)=>`<i class="${i===v.round-1?'now':i<v.round?'over':''}">${i*3+18}</i>`).join('')}</div>
   <button type="button" id="ledger">${v.schools[v.me]} · ${c.silver} 银　行囊 ›</button>
 </div>`
}
export function ledger(v){
 const c=v.campaign,p=v.players[v.me]
 return `<div class="eyebrow">${c.age} 岁 · ${title(v,v.me)}</div>
 <h2>我的行囊</h2><p>现银 ${c.silver}　存款 ${c.bank}　借款 ${c.debt}　声望 ${c.merit}</p>
 <small>当前 ${v.totals[v.me].score} 分，若现在结算需扣 ${Math.max(0,c.debt-c.bank-c.silver)} 分债务。</small>
 <h3>本轮行程</h3>${c.route.map((x,i)=>`<p>${x.site} · ${foes[x.foe].name}${x.reverse?' · 逆序封招':''}</p><small>首赏 ${item(x.prizes[0])} ／ 追赏 ${item(x.prizes[1])}</small>`).join('')}
 ${c.gear?`<p>随身 · ${gearName(c)}${c.spent?'（已消耗）':c.reserve?'（有备用）':stockCost(c,c.gear)}　${c.relic||''}</p>`:''}
 <h3>所学与收藏</h3>
 ${p.traits.map(t=>{const [name,text]=trait(p.school,t);return `<p><b>${name}</b>　${text}</p>`}).join('')}
 ${c.learned.map(k=>`<small>${tricks[k][0]}${k===c.expert?' · 精通':''}　${tricks[k][1]}</small>`).join('')}
 <p>散牌　${c.stock.map(x=>x.name).join('、')||'无'}</p>
 ${c.items.map(x=>`<p>${item(x)}</p>${x.type==='宝藏'?`<small>${relics[x.name]}</small>`:''}`).join('')||'<small>尚无收藏</small>'}
 <h3>交锋记录</h3>${c.history.slice().reverse().map(x=>`<p>${x.age} 岁 · ${x.site}　+${x.scores[v.me]} 分</p><small>${x.result}</small>`).join('')||'<small>还未出发</small>'}
 <h3>江湖近闻</h3>${c.log.map(x=>`<small>${esc(x)}</small>`).join('')}`
}
function journey(c,size){
 return `<div class="itinerary">${c.route.map((x,i)=>{
  const enemy=foes[x.foe]
  return `<article><div class="portrait">${foeArt(x.foe)}</div><div><small>第${i?'二':'一'}战 · ${x.site}</small>
   <h3>${enemy.name}${x.reverse?' · 逆序':''}</h3><small>${enemy.rule}${size===4?enemy.extra:''}</small>
   <p>首赏 ${x.prizes[0].type} ${x.prizes[0].points} 分　追赏 ${x.prizes[1].type} ${x.prizes[1].points} 分</p>${x.bounty?`<small>${x.bounty.text} ＋2 银</small>`:''}</div></article>`
 }).join('')}</div>`
}
function waiting(v){
 return `<div class="waiting"><h2>已锁定 · ${v.campaign.ready.filter(Boolean).length} / ${v.size}</h2>等待同伴　${v.names.filter((_,i)=>!v.campaign.ready[i]).map(esc).join('、')}</div>`
}
function action(id,text,hint){
 return `<div class="command"><div><small id="summary">${hint}</small></div><button type="submit" class="primary" id="${id}">${text}</button></div>`
}
function camp(v){
 const c=v.campaign
 const owned=[...new Set(c.items.filter(x=>x.type==='宝藏').map(x=>x.name))]
 return journey(c,v.size)+(v.voted?waiting(v):`<form id="journey">
 <div class="heading"><h2>${v.schools[v.me]} · ${c.topic}</h2><span>${c.studies.length?(v.round===6?'选一本，每战都能用':'选一项，保留至终局'):'最后两战'}</span></div>
 <div class="studies">${c.studies.map((x,i)=>`<label class="study"><input type="radio" name="study" value="${x.id}" required>
  <div>${moveArt(tricks[x.id]?x.id:x.id==='master'?master(v.schools[v.me]):kits[v.schools[v.me]][Number(x.id.at(-1))+2])}</div>
  <b>${x.name}</b><small>${x.text}</small></label>`).join('')}</div>
 <details class="settings"><summary>自选锦囊 · 钱庄${owned.length?' · 佩戴宝藏':''}<small>可选</small></summary><section class="provisions">
  <div><h3>随身锦囊</h3><select name="gear" aria-label="随身锦囊"><option value="auto">自动携带 · 优先新学或精通</option>
   ${c.learned.map(k=>`<option value="${k}">${tricks[k][0]} · ${k===c.expert?'精通':'常备'}</option>`).join('')}
   ${c.stock.map(x=>`<option value="${x.id}">${x.name} · ${c.learned.includes(x.key)?'同名备用':'散牌'}</option>`).join('')}</select>
   <small id="gearHint">门派牌每战恢复。锦囊每轮一张，用掉就要等下一轮。散牌用后消耗。</small></div>
  <div><h3>钱庄 <small>存 ${c.bank} · 欠 ${c.debt}</small></h3><div class="bank"><select name="op" aria-label="钱庄操作">${['跳过','存入','取出','借款','还款'].map(x=>`<option>${x}</option>`).join('')}</select>
  <input type="number" name="amount" aria-label="金额" value="0" min="0" max="999" inputmode="numeric"></div><small>最多借 10 银。终局以存款和现银抵债。</small></div>
  ${owned.length?`<div><h3>随身宝藏</h3><select name="relic" aria-label="随身宝藏"><option value="">不佩戴</option>${owned.map(name=>`<option value="${c.items.find(x=>x.name===name).id}">${name}</option>`).join('')}</select><small id="relicHint">每轮选一件，最多触发一次，仍计终局分。</small></div>`:''}
 </section></details>${action('ready','整备出发','选好修习即可出发，门派牌每战恢复。')}</form>`)
}
function market(v){
 const c=v.campaign
 if(v.voted)return waiting(v)
 return `<div class="heading"><h2>地下黑市</h2><span>同时暗购 · 最多两件</span></div><p class="prompt">随机排队结账。被抢先的商品不扣钱。${v.round===7?'最后一次黑市，记得留钱还债。':'购入的宝藏和锦囊下轮可佩带。'}</p>
 <form id="journey"><div class="bazaar">${c.market.map(x=>`<label class="offer">
   <input type="checkbox" name="goods" value="${x.id}" ${x.price>c.silver?'disabled':''}>
   <span class="coin">${x.price} 银</span><i>${mark[x.type]}</i>
   <b>${x.name}</b><small>${x.type}${x.points?' · '+x.points+' 分':x.key===c.expert?' · 已精通，无须买':c.learned.includes(x.key)?' · 已学，可备第二战':' · 一次性散牌'}</small>
   <small>${x.text||relics[x.name]||''}</small></label>`).join('')}</div>
 ${action('buy','跳过黑市','可用 '+c.silver+' 银')}</form>`
}
function event(v){
 const c=v.campaign,e=c.event
 if(v.voted)return waiting(v)
 return `<form id="journey"><div class="destiny"><div class="eyebrow">个人奇遇 · ${c.age} 岁</div>
 <h1>${e[0]}</h1><p>${e[1]}</p><div class="studies">${[0,1].map(i=>`<label class="study"><input required type="radio" name="option" value="${i}" ${i&&e[6]>c.silver?'disabled':''}><b>${e[2+i*2]}</b><small>${e[3+i*2]}${i&&e[6]>c.silver?' · 现银不足':''}</small></label>`).join('')}</div></div>
 ${action('event','锁定选择',v.round===7?'揭晓后进入盟主评选':'揭晓后进入下一轮整备')}</form>`
}
function crown(v){
 const c=v.campaign,top=c.points.filter(x=>x.total===c.points[0].total)
 return `<section class="finish"><div class="eyebrow">七轮十四战 · 武林盟主</div><h2>${top.map(x=>title(v,x.id)).join('、')}${top.length>1?' 并列夺魁':' 夺魁'}</h2>
 ${c.points.map(x=>`<details class="scoreline" ${x.id===v.me?'open':''}><summary><strong>${x.total} 分</strong>${title(v,x.id)}</summary>
  <small>人脉 ${x.friends}　宝藏与秘籍 ${x.loot}　姻缘 ${x.love}　声望 ${x.extra}　余债 −${x.debt}</small>
  <small>${x.items.map(y=>y.name).join('、')||'未获藏品'}</small></details>`).join('')}
 <p class="prompt">现银和存款先抵欠款，每剩 1 银债务扣 1 分。分数相同可并列。</p>
 <div class="aux"><a href="/campaign">换派再来</a><button class="primary" id="again" ${v.voted?'disabled':''}>${v.voted?'等同伴重开':'原班人马重开'}</button></div></section>`
}
export function journeyScreen(v){
 const c=v.campaign
 const panel={camp,market,event,crown}[v.phase]
 const note=c.report&&['camp','event','crown'].includes(v.phase)?`<div class="bulletin">${v.phase==='event'?'黑市':'奇遇'} · ${esc(c.report)}</div>`:''
 if(panel)return banner(v)+note+panel(v)
 const offer=c.route[c.slot].bounty
 return banner(v)+(offer&&v.phase!=='end'?`<div class="packline">${offer.name} · ${offer.text}，额外得 2 银</div>`:'')
}
export function updateForm(v,f){
 if(!f)return
 const c=v.campaign,d=new FormData(f)
 if(v.phase==='market'){
   const ids=d.getAll('goods'),price=c.market.filter(x=>ids.includes(x.id)).reduce((n,x)=>n+x.price,0)
   f.querySelector('#summary').textContent='已选 '+ids.length+' / 2　花费 '+price+' 银　余 '+(c.silver-price)+' 银'
   const b=f.querySelector('#buy')
   b.disabled=price>c.silver||ids.length>2
   b.textContent=ids.length?'锁定抢购':'跳过黑市'
 }else if(v.phase==='camp'){
   const id=d.get('gear'),book=c.stock.find(x=>x.id===id)
   const k=id==='auto'?(tricks[d.get('study')]?d.get('study'):c.expert||c.learned[0]):book?.key||id
   const expert=k===c.expert||v.round===6&&k===d.get('study')
   const backup=book&&(c.learned.includes(k)||k===d.get('study'))
   const y=c.items.find(x=>x.id===d.get('relic'))
   const rule=!expert&&y?.name==='沉香匣'?(book&&!backup?'首战不耗散牌，次战使用才消耗':'两战都能用，不耗散牌'):expert?'已精通，每战恢复':backup?'先用常备，第二次才耗散牌':book?'散牌，用后消耗':'两战限用一次'
   if(k)f.querySelector('#summary').textContent='本轮带「'+tricks[k][0]+'」 · '+rule+(d.get('op')!=='跳过'?' · '+d.get('op')+(d.get('amount')||0)+' 银':'')
   if(k)f.querySelector('#gearHint').textContent=tricks[k].join(' · ')+' '+rule+'。'
   if(f.querySelector('#relicHint'))f.querySelector('#relicHint').textContent=y?relics[y.name]:'可佩一件，每轮最多触发一次。'
   const op=d.get('op'),a=f.elements.amount
   a.disabled=op==='跳过'
   if(a.disabled)a.value=0
 }
}
export function journeyData(f){
 const d=new FormData(f)
 if(f.querySelector('#buy'))return ['buy',{ids:d.getAll('goods')}]
 if(f.querySelector('#event'))return ['event',{option:Number(d.get('option'))}]
 return ['ready',{study:d.get('study'),op:d.get('op'),amount:Number(d.get('amount')),gear:d.get('gear'),relic:d.get('relic')}]
}
