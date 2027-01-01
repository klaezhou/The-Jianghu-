import {journeyScreen,ledger,stockCost,updateForm,journeyData} from './campaign-ui.mjs'
import {foeArt,moveArt} from './arena-art.mjs'
import {cards,marks,kits} from './arena.mjs'
import {schools,styles,order,foes,paths,master,rewards} from './arena-content.mjs'
import {frees,fills} from './arena-styles.mjs'
import {readSeat,previewAnswer,actionText} from './arena-reading.mjs'

const $=id=>document.getElementById(id)
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const phases={open:'亮招',answer:'应变',chase:'去留',end:'战果'}
const longGame=location.pathname==='/campaign'
const hub=longGame?'/campaign':'/arena'
const sceneName={campaign:'七轮争盟',tour:'三战历练',free:'自由切磋',assist:'同救一剑',hold:'留招试探',double:'四人双封'}
const code=new URL(location.href).searchParams.get('room')
const session=k=>'arena:'+k
const trait=(s,t)=>t==='master'?cards[master(s)]:paths[s][Number(t.at(-1))]
const numberOptions=[2,3,4].map(n=>'<option value="'+n+'">'+n+' 人</option>').join('')
const schoolOptions=schools.map(s=>'<option>'+s+'</option>').join('')
let auth=code&&sessionStorage.getItem(session(code))?{code,token:sessionStorage.getItem(session(code))}:null
let state,selected='',back=false,targetCard='',busy=false,pending=false
const me=()=>state.players[state.me]
const chosen=()=>state.options.find(m=>m.id===selected)
const btn=(id,name,cls='')=>`<button data-move="${id}" class="${cls} ${id===selected?'selected':''}" aria-pressed="${id===selected}">${name}</button>`
function message(s=''){$('error').textContent=s;$('error').hidden=!s}
async function post(path,payload){
  const res=await fetch('/arena/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(7500)})
  const v=await res.json()
  if(v.error)throw Error(v.error)
  return v
}
function accept(v){
  if(state&&v.rev<=state.rev)return
  const reviewing=$('game').querySelector('.review[open]')
  const change=!state||state.phase!==v.phase||state.round!==v.round||state.match!==v.match
  // Peer locks must not erase an unfinished bank form or a market selection.
  if(!change&&v.campaign&&$('journey')&&!v.voted){state=v;return}
  if(change||v.selected){selected=v.selected||'';back=false;targetCard=''}
  state=v
  render()
  if(!change&&reviewing&&$('game').querySelector('.review'))$('game').querySelector('.review').open=true
  if(change){
    $('intel').close()
    scrollTo(0,0)
    $('game').classList.add('revealed')
  }
}
async function poll(){
  if(!auth||pending||busy||state?.solo)return
  pending=true
  try{accept(await post('state',auth));message()}catch(e){message(e.message)}finally{pending=false}
}
async function join(data){
  if(busy)return
  busy=true
  try{
    message()
    const {code,token}=await post('join',data)
    auth={code,token}
    sessionStorage.setItem(session(code),token)
    history.replaceState(null,'',hub+'?room='+code)
    accept(await post('state',auth))
  }catch(e){message(e.message)}finally{busy=false}
}
async function send(id,data){
  if(!id||busy)return
  busy=true
  try{
    message()
    accept(await post('act',{...auth,match:state.match,round:state.round,step:state.step,id,data}))
  }catch(e){message(e.message);if(state.solo)accept(await post('state',auth))}
  finally{busy=false}
}
function home(){
  $('game').innerHTML=`${code?joinForm():''}
    <div class="intro tour">
      <section><div class="eyebrow">六派试招　／　暗出 · 接招 · 去留</div>
      ${longGame?'<h1>七轮争盟</h1><p>一起破敌，猜谁先撤。<br>七轮后，得分最高者当盟主。</p><a href="/escort">试试短局 · 夺镖 ›</a>':'<h1>三战历练</h1><p>前两战各选一次修习。<br>第三战，试试你的成名绝技。</p>'}</section>
      <div class="route">${order.map((id,i)=>`<div>${foeArt(id)}<span><b>${foes[id].name}</b><small>${['架住首剑','封重复起手','多人争斩就逃'][i]}</small></span></div>`).join('')}</div>
    </div>
    <div class="heading start"><h2>选派出战</h2><div class="config"><input id="alias" aria-label="单人江湖名" placeholder="江湖名（可选）" maxlength="12">
      <select aria-label="历练模式" id="mode"><option value="campaign" ${longGame?'selected':''}>七轮争盟</option><option value="tour" ${longGame?'':'selected'}>三战历练</option>${order.map(id=>`<option value="${id}">单战 · ${foes[id].name}</option>`).join('')}</select>
      <select aria-label="陪练人数" id="count">${[1,2,3].map(n=>`<option value="${n+1}">${n} 名陪练</option>`).join('')}</select></div></div>
    <div class="fast" id="quickStart" ${longGame?'':'hidden'}><label><input id="quick" type="checkbox" checked> 快速入门</label>选派直接开打，首轮带遁影烟，跳过钱庄。取消勾选可自配。</div>
    <div class="schools">${schools.map(s=>{
      const [a,b,tip]=styles[s]
      const easy={华山:'剑被封了，自己接招救回来',武当:'先蓄气，救人或独追',少林:'故意吃封，再反震对手',峨眉:'替同伴解围，连救两处',丐帮:'猜谁也来救，撞招有奖',日月:'趁别人不出手，埋伏追击'}
      return `<button class="school" data-school="${s}"><span class="schoolArt">${moveArt(kits[s][0])}</span><span><b>${s}</b><strong>${longGame?easy[s]:a+' · '+b}</strong><small>${longGame?(s==='华山'?'推荐新手 · '+a:a+' · '+b):tip}</small></span><em>›</em></button>`
    }).join('')}</div>
    ${code?'':joinForm()}
    <div class="heading"><h2>拆招练习</h2><span>指定局面 · 陪练按剧本出招</span></div>
    <div class="drills">${[['assist','华山','同救一剑','燕返接剑穗，试试撞招'],['hold','华山','留招试探','武当会留招，你救不救？'],['double','武当','四人双封','太极镜接回风掌，救两处']].map(([id,s,name,t])=>`<button data-scene="${id}"><span>${s}</span><b>${name} ›</b><small>${t}</small></button>`).join('')}</div>`
}
function joinForm(){
  return `<details class="lan" ${code?'open':''}><summary>同桌联机　<small>2～4 人 · 建房或加入</small></summary>
  <form id="lan"><input id="name" aria-label="江湖名" maxlength="12" placeholder="江湖名，可留空">
  <input id="code" maxlength="6" pattern="[0-9]{6}" inputmode="numeric" aria-label="房间号" value="${esc(code||'')}" placeholder="留空建房，填号加入">
  <select aria-label="门派" id="school"><option value="">自动选派</option>${schoolOptions}</select>
  <select aria-label="房间人数" id="size">${numberOptions}</select>
  <select aria-label="联机模式" id="lanMode"><option value="campaign" ${longGame?'selected':''}>七轮争盟</option><option value="tour" ${longGame?'':'selected'}>三战历练</option>${order.map(id=>`<option value="${id}">单战 · ${foes[id].name}</option>`).join('')}</select>
  <button class="primary" id="enter"></button></form><small id="hint"></small></details>`
}
function toggleJoin(){
  const joining=!!$('code').value
  $('size').hidden=$('lanMode').hidden=joining
  $('school').options[0].disabled=!joining
  if(!joining&&!$('school').value)$('school').value='华山'
  if(joining&&!$('size').dataset.joining)$('school').value=''
  $('size').dataset.joining=joining?'yes':''
  $('enter').textContent=joining?'加入房间':'创建房间'
  $('hint').textContent=joining?'每派仅一席。可指定门派或自动选空席，满员开打。':'选好门派和人数，建房后把邀请链接发给同桌。'
}
function lobby(){
  const invite=(state.inviteOrigin||location.origin)+(state.scene==='campaign'?'/campaign':'/arena')+'?room='+state.code
  return `<section class="waiting"><div class="eyebrow">${sceneName[state.scene]} · ${state.names.length} / ${state.size}</div><h1>房间 ${state.code}</h1>
    <div class="seats">${Array.from({length:state.size},(_,i)=>`<span>${state.schools[i]||'待定'} · ${esc(state.names[i]||'等待入席')}</span>`).join('')}</div>
    <p>同一局域网打开邀请链接，满员即开打。</p>
    <input aria-label="邀请链接" id="invite" readonly value="${esc(invite)}"><button class="primary" id="copy">复制邀请链接</button></section>`
}
function header(){
  const v=state
  return `<div class="progress"><span>${v.solo?sceneName[v.scene]:'房间 '+v.code} · ${v.campaign?'第 '+(v.campaign.slot+1)+' 战':'第 '+v.round+(v.scene==='tour'?' / 3':'')+' 场'}</span>
    <div>${Object.entries(phases).map(([k,label],i)=>`<b class="${k===v.phase?'current':''}">${i+1} ${label}</b>`).join('')}</div></div>`
}
function board(){
  const v=state,m=targetCard?null:chosen(),open=v.phase==='open',foe=foes[v.foe],[first,extra]=v.prizes??rewards(v.foe)
  const targets=v.targets.map(k=>{
    const ok=!open&&!v.missing.includes(k)
    const preview=m&&(m.slot===k||fills(m,k)||v.moves.some(x=>x.slot===k&&x.sealed&&frees(m,x.seat,v.me)))
    const owners=v.moves.filter(x=>x.slot===k)
    return `<div class="goal ${ok?'ok':preview?'preview':''}">
      <strong>${marks[k]} <em>${ok?'已成':preview?'预演':open?'待出':'待救'}</em></strong>
      ${owners.map(x=>`<span class="${x.sealed?'sealed':''}">${x.sealed?'封 · ':''}${x.name}</span>`).join('')}
      ${v.fills.filter(x=>x.slot===k).map(x=>`<span>${v.schools[x.seat]}补位</span>`).join('')}</div>`
  }).join('')
  return `<section class="board">
    <div class="judge">${foeArt(v.foe)}<h2>${foe.name}</h2></div>
    <div class="enemy"><div class="counter"><b>${foe.move}${v.reverse?" · 逆序封招":""}</b>　${foe.rule}${v.size===4?foe.extra:''}</div>
    <div class="goals">${targets}</div>
    <div class="prizes"><span>首赏　<b>${first.type||first.name} ${first.points} 分</b> ＋ 2 银</span><span>追赏　<b>${extra.type||extra.name} ${extra.points} 分</b> ＋ 4 银</span></div></div>
  </section>`
}
function seats(){
  const v=state
  if(v.campaign)return briefSeats(v)
  return `<div class="seats">${v.players.map((p,i)=>`<button data-seat="${i}" aria-label="查看${p.school}公开招式和线索" class="${i===v.me?'mine':''}">
    <b>${p.school} · ${i===v.me?'我':esc(v.names[i])}</b>${i===(v.reverse?(v.lead+v.size-1)%v.size:v.lead)?'<i>先</i>':''}
    <small>${v.scene==='tour'||v.campaign?`累计 ${v.totals[i].score} 分 · `:''}${p.token?'◆ 可变招':'◇ 已变招'}${p.shadow?' · 剑影':''}${p.qi?' · 有气':''}</small>
    ${p.traits.length?'<small>'+p.traits.map(t=>trait(p.school,t)[0]).join(' · ')+'</small>':''}
    <small>${v.moves[i]?v.moves[i].name+(v.moves[i].sealed?'（被封）':''):''}${p.ready?(v.moves[i]?' · ':'')+'已锁定':''}</small><em>${readSeat(v,i)} ›</em></button>`).join('')}</div>`
}
function inspectSeat(i){
  const v=state,p=v.players[i],s=p.school
  const pool=[...kits[s],...(p.traits.includes('master')?[master(s)]:[])]
  const seen=v.history.flatMap(h=>h.lines[i].art)
  $('intelBody').innerHTML=`<div class="eyebrow">公开线索 · ${esc(v.names[i])}</div>
    <h2>${s} · ${readSeat(v,i)}</h2>
    <p>${v.campaign||v.scene==='tour'?'累计 '+v.totals[i].score+' 分 · ':''}${p.token?'可变招':'已变招'}${p.qi?' · 已蓄气':''}${p.shadow?' · 有剑影':''}</p>
    ${recent(v,i)?`<p>最近去留，从左到右 · 撤为撤出，拦为只拦路，斩含独追。</p>${recent(v,i)}`:''}
    <p>${v.history.map(h=>phases[h.phase]+' · '+h.lines[i].name).join('　')||'还没有揭晓起手'}</p>
    ${p.traits.map(t=>{const [name,rule]=trait(s,t);return `<p><b>${name}</b>　${rule}</p>`}).join('')}
    <h3>本战招式图鉴</h3><small>只标记公开打出的牌。背面弃牌与未揭晓的选择保密。</small>
    ${pool.map(k=>`<div class="entry"><div>${moveArt(k)}</div><div><b>${cards[k][0]}</b>${seen.includes(k)?' · 已亮出':''}<small>${cards[k][1]}</small></div></div>`).join('')}`
  $('intel').showModal()
  $('intel').scrollTop=0
}
function reveals(r){
  return `<div class="reveal-grid">${r.lines.map(x=>`<div class="reveal">
    ${x.art.length?'<div class="mini">'+x.art.map(moveArt).join('')+'</div>':'<i>'+x.name[0]+'</i>'}
    <span><b>${x.school} · ${x.name}</b><small>${x.detail}</small></span>
    </div>`).join('')}</div>`
}
function recap(){
  return state.history.map((r,j)=>`<details class="log" ${state.phase==='end'&&j===state.history.length-1?'open':''}><summary>${phases[r.phase]}　${r.text}</summary>
    ${r.lines.map(x=>`<div>${x.school}　<b>${x.name}</b>　${x.detail}</div>`).join('')}</details>`).join('')
}
function available(key){
  const v=state
  if(back)return v.options.filter(x=>x.back&&x.cost[0]===key)
  const follow=v.options.filter(x=>x.parent&&x.cost[1]===key&&(x.parent===selected||x.parent===chosen()?.parent))
  return follow.length?follow:v.options.filter(x=>!x.back&&!x.parent&&x.cost[0]===key)
}
function card(key){
  const [name,rule,slot]=cards[key],list=available(key)
  const on=chosen()?.cost.includes(key)||targetCard===key
  const chain=!!list[0]?.parent&&!on
  const tag=on?'已选':back?'救场':chain?'接招':state.phase==='open'&&slot?marks[slot]:list.length?'可出':'候招'
  const current=chosen()
  let hint=rule
  if(back)hint='背面弃掉此牌，救一招或补一处。不触发原牌效果。'
  else if(on&&current?.cost.at(-1)===key&&!targetCard)hint=current.tip
  else if(state.phase!=='open'&&list.length)hint=actionText(key,list)
  hint=stockCost(state.campaign,key)+hint
  return `<button data-card="${key}" class="card ${on?'played':chain?'link':list.length?'':'dim'}" aria-pressed="${on}" ${!list.length&&!on?'disabled':''}>
    <span class="picture">${moveArt(key)}<em>${tag}</em></span>
    <strong>${name}</strong><small>${hint}</small></button>`
}
function lesson(v){
 const p=me(),x=v.moves[v.me]
 if(v.phase==='open'){
   if(v.campaign?.age===18&&v.campaign.slot===0){
     const first={
       华山:'试试飞燕剑。它被封后，你可以用燕返救剑，再接剑穗。',
       武当:'试试归元诀。先破甲蓄气，下一手能救同伴，也能留气独追。',
       少林:'试试伏魔杖。要是被封，金钟反震就能派上用场。',
       峨眉:'试试莲灯破甲。等同伴被封，用牵云绫救他。',
       丐帮:'试试打狗棒。待会儿你和同伴救同一处，拾遗手就能赚银。',
       日月:'试试孤月刀。若被封，可用移形换影补上击中，再接伏刃。'
     }
     return '全队凑齐'+v.targets.map(k=>marks[k]).join('、')+'。'+first[p.school]
   }
   return v.foe==='mirror'?'和同伴选到同一位置，两招都会被封。':v.foe==='kite'?'留意破甲会被封。追击时只能有一人出斩。':'第一张击中会被封。另一剑能顶上，也可以等下一手解围。'
 }
 if(x.sealed&&p.shadow&&!p.traits.includes('path0'))return '飞燕剑被封了。燕返能救回原剑，留招则要赌同伴替你解封。'
 if(v.missing.length>1&&v.options.some(m=>m.id.startsWith('heavy:')))return '重剑让剑穗能补任意一处。另一处要靠同伴，别救到一起。'
 if(v.options.some(m=>m.parent&&m.free!=null&&m.fill))return '先点解封牌，再接亮起的后招。整套只用一次变招。'
 if(!v.options.some(m=>m.cost.length&&!m.back))return '没有合适的正面招式。可以弃一张牌救场，也可以等别人出手。'
 return '出手能补缺口。留招能保住追击机会，但全桌都留招就会输。'
}
function recent(v,i){
 if(v.phase!=='chase'||!v.campaign)return ''
 const plays=v.campaign.history.filter(h=>h.actions).slice(-3).map(h=>h.actions[i])
 return plays.length?`<span class="tells" aria-label="此前去留，由早到晚">此前 ${plays.map(k=>`<i class="tell-${k}">${k}</i>`).join('')}</span>`:''
}
function briefSeats(v){
 return `<div class="companions">${v.players.map((p,i)=>{
   const first=(v.reverse?(v.lead+v.size-1)%v.size:v.lead)===i
   const move=v.moves[i]
   const tell=v.phase==='chase'?readSeat(v,i):move?move.name+(move.sealed?' · 被封':' · 生效'):p.ready?'已锁定':'选招中'
   return `<button data-seat="${i}" class="${i===v.me?'mine':''}"><b>${p.school}${i===v.me?' · 我':''}${v.round>1?' '+v.totals[i].score+'分':''}</b>${first?' <i>先</i>':''}<small>${tell}</small>${recent(v,i)}</button>`
 }).join('')}</div>`
}
function focusHand(){
 const v=state,m=chosen(),open=v.phase==='open'
 const opts=targetCard?available(targetCard):[]
 const visible=v.hand.filter(k=>available(k).length||m?.cost.includes(k))
 const rest=v.hand.filter(k=>!visible.includes(k))
 const title=open?'选一招起手':'还缺'+v.missing.map(k=>marks[k]).join('、')+'，你来救吗？'
 const follow=v.options.filter(x=>x.parent===selected)
 const prompt=targetCard?'选择要救的招式或位置。':back?'选一张余牌当作代价，牌面能力不会触发。':m?.parent?'连招已备好。锁定前可以撤回后招。':follow.length?'可接「'+cards[follow[0].cost[1]][0]+'」，也可以只锁定第一招。':lesson(v)
 return `<div class="heading focus"><h2>${title}</h2><span>${open?'① 亮招':'② 应变'} · ${me().school}</span></div>
 <p class="prompt">${prompt}</p>
 ${opts.length?`<div class="targets"><b>${cards[targetCard][0]}</b>${opts.map(x=>btn(x.id,x.name+(x.fill&&x.parent?' · 补'+marks[x.fill]:'')+(x.free!=null?' · '+v.schools[x.free]:''))).join('')}</div>`:''}
 ${visible.length?`<div class="hand active-hand">${visible.map(card).join('')}</div>`:''}
 <div class="aux">${!open?`<button id="back" class="${back?'selected':''}">${back?'取消弃牌':'弃一张救场'}</button>`:''}${v.options.filter(x=>!x.cost.length).map(x=>btn(x.id,x.id==='hold'?'留招 · 等别人救':x.id==='guard'?'护人 · 不耗牌':'基础击 · 不耗牌')).join('')}
 ${rest.length?`<button id="moreCards">看后招 (${rest.length})</button>`:''}</div>`
}
function showRest(){
 const rest=state.hand.filter(k=>!available(k).length&&!chosen()?.cost.includes(k))
 $('intelBody').innerHTML=`<h2>留在手里的后招</h2><small>满足牌面条件时，它们会自动出现在可选区。</small>${rest.map(k=>`<div class="entry"><div>${moveArt(k)}</div><div><b>${cards[k][0]}</b><small>${cards[k][1]}</small></div></div>`).join('')}`
 $('intel').showModal()
}
function hand(){
  if(state.campaign)return focusHand()
  const v=state,p=me()
  const lead=v.scene==='double'?'试试归元诀，留回风掌接镜。':['hold','assist'].includes(v.scene)?'先出飞燕剑，让判官架住它。':foes[v.foe].hint+' 点击席位查看招式。'
  const advice=v.phase==='open'?lead:targetCard?'先选一个目标，再决定是否接招。':back?'选一张手牌当作代价，再选要救的招式或空位。':
    chosen()?.parent?'连招已备好。可撤回后招，或整套锁定。':v.options.some(x=>x.parent===selected)?'接招牌已亮起。继续出牌，或直接锁定当前一招。':'变招只有一次。现在救场，还是留到追击？'
  const opts=targetCard?available(targetCard):[]
  return `<div class="heading"><h2>${v.phase==='open'?'暗选起手':'见招拆招'}</h2><span>${p.school} · 余牌 ${v.hand.length}</span></div>
  <div class="prompt">${advice}</div>
  ${opts.length?`<div class="targets"><b>${cards[targetCard][0]} · 选择目标</b>${opts.map(x=>btn(x.id,x.name+(x.fill&&x.parent?' · 补'+marks[x.fill]:'')+(x.free!=null?' · '+v.schools[x.free]:''))).join('')}</div>`:''}
  <div class="hand">${v.hand.map(card).join('')}</div>
  <div class="aux">${v.phase==='answer'?`<button id="back" class="${back?'selected':''}">${back?'取消背面救场':'背面救场'}</button>`:''}${v.options.filter(x=>!x.cost.length).map(x=>btn(x.id,x.name)).join('')}</div>
  ${v.phase==='answer'&&p.school==='武当'&&!v.options.some(x=>x.parent)&&v.hand.includes('mirror')?'<small class="note">镜接回风掌需要有气、掌在手，且解封后仍缺另一处。</small>':''}`
}
function chase(){
  const v=state
  const blocked=me().shadow&&v.moves[v.me].sealed&&!me().traits.includes('path0')
  return `<div class="heading"><h2>拿了就走，还是追？</h2>${v.campaign?'<span>③ 去留</span>':''}</div>
    <p class="prompt">${v.block?'已替全队拦路，只差追斩。':me().trap?'你已埋下伏刃，追斩自带拦路。':blocked?'飞燕剑仍被封，无法用燕返独追。':'撤出争首赏。追击要一人拦路、一人出斩，独追能包办。'} 追成分追赏和未领首赏。${v.foe==='kite'?'<b>只能有一人出斩，独追也算一斩。</b>':''}</p>
    <div class="paths">${v.options.map(x=>btn(x.id,`<b>${x.both?x.name+' · 独追':x.name}</b><small>${x.tip}</small>`,x.both?'ultimate':'')).join('')}</div>`
}
function command(){
  const v=state,m=targetCard?null:chosen()
  if(v.campaign&&!m&&!targetCard)return ''
  const forecast=previewAnswer(v,m)
  const spending=m?.cost.map(key=>stockCost(v.campaign,key)).join('')||''
  const label=m?.parent?'撤回后招':'撤回'
  return `<div class="command"><div aria-live="polite"><b>${m?m.name:targetCard?'请选目标':'尚未出招'}</b><small>${spending}${m?m.tip:v.phase==='chase'?'与同伴同时亮出决定':'点选后可改招，锁定后同时揭晓。'}</small>${forecast?`<small class="forecast">${forecast}</small>`:''}</div>
  ${m||targetCard?`<button id="undo">${label}</button>`:''}
  <button class="primary" id="commit" ${m?'':'disabled'}>${m?.parent?'锁定连招':v.phase==='chase'?'锁定去留':'锁定出招'}</button></div>`
}
function growth(){
  const v=state,next=foes[order[v.round]]
  const picked=v.upgrades.find(x=>x.id===v.voted)
  return `<section class="grow"><div class="next"><div>${foeArt(order[v.round])}</div><span><b>下一战 · ${next.name}</b><small>${next.rule}${v.size===4?next.extra:''}</small></span></div>
  ${picked?`<p>已选「${picked.name}」 · 等同伴修习　${v.again.length}/${v.size}</p>`:`<h3>${me().school}修习 · 选一项带入后续战斗</h3>
  <div class="paths">${v.upgrades.map(x=>`<button data-upgrade="${x.id}" class="${x.id==='master'?'ultimate':''}"><span class="stamp">${moveArt(x.id==='master'?master(me().school):kits[me().school][Number(x.id.at(-1))+2])}</span>
   <span><b>${x.name}</b>　<em>${x.id==='master'?'绝学 · 添一张牌':'流派 · 常驻'}</em><small>${x.text}</small></span></button>`).join('')}</div>`}</section>`
}
function standings(){
  const v=state,rank=v.totals.map((p,i)=>({...p,i})).sort((a,b)=>b.score-a.score||b.silver-a.silver)
  const top=rank.filter(x=>x.score===rank[0].score&&x.silver===rank[0].silver)
  return `<section class="finish"><div class="eyebrow">三战总榜　／　同分看银两</div>
  <h2>${top.map(x=>v.schools[x.i]+' · '+esc(v.names[x.i])).join('、')}${top.length>1?' 并列第一':' 夺魁'}</h2>
  <div class="standing"><small>门派</small>${v.past.map(h=>`<small>${foes[h.foe].name}</small>`).join('')}<small>合计</small></div>
  ${rank.map(x=>`<div class="standing ${x.i===v.me?'mine':''}"><b>${v.schools[x.i]}${x.i===v.me?' · 我':''}</b>${v.past.map(h=>`<span>${h.scores[x.i]}</span>`).join('')}<strong>${x.score} 分 · ${x.silver} 银</strong></div>`).join('')}</section>`
}
function review(v){
  if(!v.alternatives?.length)return ''
  return `${v.shareNote?`<p class="split-note">${v.shareNote}</p>`:''}
    <details class="review"><summary>换一手看看 · 当时我选了${v.history.at(-1).lines[v.me].name}</summary>
      <small>其他人出招不变。只试算两份赏，共分物品不重抽，不含额外收益。</small>
      ${v.alternatives.map(x=>`<div><b>${x.name}</b><span>${x.text}</span></div>`).join('')}
    </details>`
}
function result(){
  const v=state,tour=v.scene==='tour'||!!v.campaign,final=v.scene==='tour'&&v.round===3
  return `<section class="result">${final?standings():''}
    <div class="eyebrow">第 ${v.campaign?v.campaign.slot+1:v.round} 战　／　${foes[v.foe].name}</div><h2>${v.result}</h2>
    ${v.campaign&&(v.finale||v.turning)?`<div class="turning">${[v.turning,v.finale].filter(Boolean).join(' ')}</div>`:''}
    ${reveals(v.history.at(-1))}
    ${review(v)}
    ${v.upgrades.length?growth():''}
    ${v.players.map((p,i)=>`<div class="score"><span><b>${p.school} · ${i===v.me?'我':esc(v.names[i])}</b><small>${p.items.map(x=>(x.type?x.type+' · ':'')+x.name+' ＋'+x.points).join(' · ')||'未得物品'}${p.merit?' · 声望 ＋'+p.merit:''}${p.bonus?' · '+p.bonus:''}${p.saved.length?' · 收回'+p.saved.join('、')+(tour?' ＋'+p.saved.length+' 银':''):''}</small></span><strong>${p.score} 分</strong><span>${p.silver} 银${tour?`<small>累计 ${v.totals[i].score} 分 · ${v.totals[i].silver} 银</small>`:''}</span></div>`).join('')}
    ${v.campaign?`<div class="aux"><button id="next" class="primary" ${v.voted?'disabled':''}>${v.voted?'等同伴 '+v.again.length+'/'+v.size:v.campaign.slot?'进入黑市':'下一战 · '+foes[v.campaign.route[1].foe].name}</button></div>`:`<small>${tour?'三战累计计分，同分比银两。每场恢复手牌和变招。':'单场试打 · 银两与收牌只作记录，重赛重置手牌。'}</small>
    <div class="aux"><a href="/arena">换派 / 返回</a>${v.upgrades.length?'':`<button class="primary" id="again" ${v.again.includes(v.me)?'disabled':''}>${v.again.includes(v.me)?'等同伴 '+v.again.length+'/'+v.size:final?'重开历练':'再战一场'}</button>`}</div>`}</section>
    <h3>交锋回顾</h3>${recap()}`
}
function training(){
  const p=me()
  if(!p.traits.length)return ''
  return `<div class="training">${p.traits.map(t=>{
    const [name,rule]=trait(p.school,t)
    return `<span><b>${name}</b>　${rule}</span>`
  }).join('')}</div>`
}
function render(){
  const v=state
  $('game').classList.remove('revealed')
  $('game').classList.toggle('guided',!!v.campaign)
  $('exit').href=hub
  $('exit').textContent=longGame?'返回选派':'返回试招场'
  if(v.phase==='lobby'){$('game').innerHTML=lobby();return}
  const prefix=v.campaign?journeyScreen(v):''
  if(v.campaign&&['camp','market','event','crown'].includes(v.phase)){
    $('game').innerHTML=prefix
    updateForm(v,$('journey'))
    return
  }
  const reports=v.history.at(-1)
  const last=v.campaign?(v.turning?`<div class="turning">${v.turning}</div>`:''):reports?.phase==='answer'?reveals(reports):''
  $('game').innerHTML=prefix+(v.campaign?'':header())+(v.phase==='end'?result():board()+seats()+(v.campaign?'':training())+last+
    (v.selected?`<div class="waiting"><h2>已锁定 · ${chosen().name}</h2>等待其他侠客亮招…</div>`:
      (v.phase==='chase'?chase():hand())+command())+recap())
}
function select(id){
  selected=id
  targetCard=''
  back=!!chosen()?.back
  render()
}
$('game').onclick=async e=>{
  const el=e.target.closest('button')
  if(!el||el.disabled||busy)return
  const {school,scene,move,card:key}=el.dataset
  if(el.id==='moreCards')return showRest()
  if(el.id==='ledger'){$('intelBody').innerHTML=ledger(state);$('intel').showModal();$('intel').scrollTop=0;return}
  if(el.id==='next')return send('next')
  if(el.dataset.seat!=null)return inspectSeat(Number(el.dataset.seat))
  if(el.dataset.upgrade)return send(el.dataset.upgrade)
  if(school)return join({solo:true,school,quick:$('quick').checked,name:$('alias').value,size:Number($('count').value),...mode($('mode').value)})
  if(scene)return join({solo:true,school:scene==='double'?'武当':'华山',size:scene==='double'?4:2,scene})
  if(el.id==='copy'){
    $('invite').select()
    try{await navigator.clipboard.writeText($('invite').value);el.textContent='已复制'}catch{message('已选中邀请链接，可直接复制。')}
    return
  }
  if(el.id==='again')return send('again')
  if(el.id==='commit'&&!targetCard)return send(selected)
  if(el.id==='undo')return select(targetCard?selected:chosen()?.parent||'')
  if(el.id==='back'){back=!back;targetCard=selected='';render();return}
  if(move)return select(move===selected?'':move)
  if(key){
    if(chosen()?.cost.includes(key))return select(chosen().cost[1]===key?chosen().parent:'')
    const opts=available(key)
    if(opts.length===1)return select(opts[0].id)
    if(opts.length){
      selected=opts[0].parent||''
      targetCard=key
      render()
      document.querySelector('.targets').scrollIntoView({block:'nearest'})
    }
  }
}
const mode=id=>['tour','campaign'].includes(id)?{scene:id}:{scene:'free',foe:id}
$('game').oninput=e=>{if(e.target.id==='mode')$('quickStart').hidden=e.target.value!=='campaign';if(e.target.id==='code')toggleJoin();if(e.target.form?.id==='journey')updateForm(state,e.target.form)}
$('game').onsubmit=e=>{
  e.preventDefault()
  if(e.target.id==='journey')return send(...journeyData(e.target))
  join({...mode($('lanMode').value),name:$('name').value,school:$('school').value,size:Number($('size').value),code:$('code').value.trim()})
}
$('help').onclick=()=>$('rules').showModal()
if(longGame){
  document.title='武林 · 七轮争盟'
  document.querySelector('.brand').href=hub
  document.querySelector('.brand small').textContent='七轮争盟'
  $('exit').href='/arena'
  $('exit').textContent='三战历练'
}else $('exit').insertAdjacentHTML('beforebegin','<a href="/campaign">七轮争盟</a>')
if(auth){$('game').innerHTML='<p>正在重回牌桌… <a href="/arena">返回试招场</a></p>';poll()}
else{home();toggleJoin()}
setInterval(poll,850)
