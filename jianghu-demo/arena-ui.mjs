import {judge,moveArt} from './arena-art.mjs'
import {cards,marks} from './arena.mjs'

const $=id=>document.getElementById(id)
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const phases={open:'亮招',answer:'应变',chase:'去留',end:'战果'}
const sceneName={free:'自由切磋',assist:'同救一剑',hold:'留招试探',double:'四人双封'}
const code=new URL(location.href).searchParams.get('room')
const session=k=>'arena:'+k
const opponent=judge()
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
  const change=!state||state.phase!==v.phase||state.round!==v.round
  if(change){selected=v.selected||'';back=false;targetCard=''}
  state=v
  render()
  if(change){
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
    history.replaceState(null,'','/arena?room='+code)
    accept(await post('state',auth))
  }catch(e){message(e.message)}finally{busy=false}
}
async function send(id){
  if(!id||busy)return
  busy=true
  try{
    message()
    accept(await post('act',{...auth,round:state.round,step:state.step,id}))
  }catch(e){message(e.message);if(state.solo)accept(await post('state',auth))}
  finally{busy=false}
}
function home(){
  $('game').innerHTML=`<div class="intro">
    <div class="poster">${opponent}</div>
    <section><div class="eyebrow">第一战　／　铁面判官</div>
    <h1>见招拆招</h1><p>一剑被架，谁会替你解围？<br>留住一招，或许能独追。</p></section>
  </div>
  ${code?joinForm():''}
  <div class="heading"><h2>选一派出战</h2><span>双人切磋 · 对阵陪练</span></div>
  <div class="schools">
  ${[['华山','fly','飞燕剑','燕返','赌同伴出手，借力拦路'],['武当','qi','归元诀','两仪剑','蓄气救人，或留剑独追']].map(([name,id,a,b,t])=>`<button class="school" data-school="${name}"><span class="schoolArt">${moveArt(id)}</span><span><b>${name}</b><strong>${a} → ${b}</strong><small>${t}</small></span><em>出战 ›</em></button>`).join('')}
  </div>
  <div class="heading"><h2>拆招练习</h2><span>指定局面 · 陪练按剧本出招</span></div>
  <div class="drills">${[['assist','华山','同救一剑','燕返接剑穗，试试撞招'],['hold','华山','留招试探','武当会留招，你救不救？'],['double','武当','四人双封','太极镜接回风掌，救两处']].map(([id,s,name,t])=>`<button data-scene="${id}"><span>${s}</span><b>${name} ›</b><small>${t}</small></button>`).join('')}</div>
  ${code?'':joinForm()}`
}
function joinForm(){
  return `<details class="lan" ${code?'open':''}><summary>同桌联机　<small>2～4 人 · 建房或加入</small></summary>
  <form id="lan"><input id="name" aria-label="江湖名" maxlength="12" placeholder="江湖名，可留空">
  <input id="code" maxlength="6" pattern="[0-9]{6}" inputmode="numeric" aria-label="房间号" value="${esc(code||'')}" placeholder="留空建房，填号加入">
  <select aria-label="房主门派" id="school"><option>华山</option><option>武当</option></select>
  <select aria-label="房间人数" id="size"><option value="2">2 人</option><option value="3">3 人</option><option value="4">4 人</option></select>
  <button class="primary" id="enter"></button></form><small id="hint"></small></details>`
}
function toggleJoin(){
  const joining=!!$('code').value
  $('size').hidden=$('school').hidden=joining
  $('enter').textContent=joining?'加入房间':'创建房间'
  $('hint').textContent=joining?'按入座顺序自动分派，满员即开打。':'第二席为另一派。第三席少林、第四席峨眉，使用通用试牌。'
}
function lobby(){
  const invite=(state.inviteOrigin||location.origin)+'/arena?room='+state.code
  return `<section class="waiting"><div class="eyebrow">同桌交锋 · ${state.names.length} / ${state.size}</div><h1>房间 ${state.code}</h1>
    <div class="seats">${state.schools.map((s,i)=>`<span>${s} · ${esc(state.names[i]||'等待入席')}</span>`).join('')}</div>
    <p>同一局域网打开邀请链接，满员即开打。</p>
    <input aria-label="邀请链接" id="invite" readonly value="${esc(invite)}"><button class="primary" id="copy">复制邀请链接</button></section>`
}
function header(){
  const v=state
  return `<div class="progress"><span>${v.solo?sceneName[v.scene]:'房间 '+v.code} · 第 ${v.round} 场</span>
    <div>${Object.entries(phases).map(([k,label],i)=>`<b class="${k===v.phase?'current':''}">${i+1} ${label}</b>`).join('')}</div></div>`
}
function board(){
  const v=state,m=chosen(),open=v.phase==='open'
  const targets=v.targets.map(k=>{
    const ok=!open&&!v.missing.includes(k)
    const preview=m&&(m.slot===k||m.fill===k||m.free!=null&&v.moves[m.free].slot===k)
    const owners=v.moves.filter(x=>x.slot===k)
    return `<div class="goal ${ok?'ok':preview?'preview':''}">
      <strong>${marks[k]} <em>${ok?'已成':preview?'预演':open?'待出':'待救'}</em></strong>
      ${owners.map(x=>`<span class="${x.sealed?'sealed':''}">${x.sealed?'封 · ':''}${x.name}</span>`).join('')}
      ${v.fills.filter(x=>x.slot===k).map(x=>`<span>${v.schools[x.seat]}补位</span>`).join('')}</div>`
  }).join('')
  return `<section class="board">
    <div class="judge">${opponent}<h2>铁面判官</h2></div>
    <div class="enemy"><div class="counter"><b>架剑</b> 封住首张击中牌${v.size===4?'，再封首张破甲牌':''}。</div>
    <div class="goals">${targets}</div>
    <div class="prizes"><span>首赏　<b>秘籍 5 分</b> ＋ 2 银</span><span>追赏　<b>人脉 3 分</b> ＋ 4 银</span></div></div>
  </section>`
}
function seats(){
  const v=state
  return `<div class="seats">${v.players.map((p,i)=>`<span class="${i===v.me?'mine':''}">
    <b>${p.school} · ${i===v.me?'我':esc(v.names[i])}</b>${i===v.lead?'<i>先</i>':''}
    <small>${p.token?'◆ 可变招':'◇ 已变招'}${p.shadow?' · 剑影':''}${p.qi?' · 有气':''}</small>
    <small>${v.moves[i]?v.moves[i].name+(v.moves[i].sealed?'（被封）':''):''}${p.ready?' · 已锁定':''}</small></span>`).join('')}</div>`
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
  const chain=!!list[0]?.parent
  const tag=on?'已选':back?'救场':chain?'接招':state.phase==='open'&&slot?marks[slot]:list.length?'可出':'候招'
  const hint=chain||state.phase!=='open'&&list.length===1?list[0].tip:rule
  return `<button data-card="${key}" class="card ${on?'played':chain?'link':list.length?'':'dim'}" aria-pressed="${on}" ${!list.length&&!on?'disabled':''}>
    <span class="picture">${moveArt(key)}<em>${tag}</em></span>
    <strong>${name}</strong><small>${hint}</small></button>`
}
function hand(){
  const v=state,p=me()
  const lead=v.scene==='double'?'试试归元诀，留回风掌接镜。':v.solo&&v.scene!=='free'?'先出飞燕剑，让判官架住它。':'暗出一招，和同伴一起填满上方目标。'
  const advice=v.phase==='open'?lead:targetCard?'先选一个目标，再决定是否接招。':back?'选一张手牌当作代价，再选要救的招式或空位。':
    v.options.some(x=>x.parent===selected)?'接招牌已亮起。继续出牌，或直接锁定当前一招。':'变招只有一次。现在救场，还是留到追击？'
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
  const blocked=v.players[v.me].shadow&&v.moves[v.me].sealed
  return `<div class="heading"><h2>拿了就走，还是追？</h2></div>
    <p class="prompt">${v.block?'剑穗已拦路，只差追斩。':blocked?'飞燕剑仍被封，无法用燕返独追。':!me().token?'变招已用，普通追击需要同伴接应。':'有人拦路、有人追斩才算追成。'} 追成分追赏和未领首赏。</p>
    <div class="paths">${v.options.map(x=>btn(x.id,`<b>${x.both?x.name+' · 独追':x.name}</b><small>${x.tip}</small>`,x.both?'ultimate':'')).join('')}</div>`
}
function command(){
  const v=state,m=targetCard?null:chosen()
  const label=m?.parent?'撤回后招':'撤回'
  return `<div class="command"><div aria-live="polite"><b>${m?m.name:targetCard?'请选目标':'尚未出招'}</b><small>${m?m.tip:v.phase==='chase'?'与同伴同时亮出决定':'点选后可改招，锁定后同时揭晓。'}</small></div>
  ${m||targetCard?`<button id="undo">${label}</button>`:''}
  <button class="primary" id="commit" ${m?'':'disabled'}>${m?.parent?'锁定连招':v.phase==='chase'?'锁定去留':'锁定出招'}</button></div>`
}
function result(){
  const v=state
  return `<section class="result"><div class="eyebrow">第 ${v.round} 场　／　战果</div><h2>${v.result}</h2>
    ${reveals(v.history.at(-1))}
    ${v.players.map((p,i)=>`<div class="score"><span><b>${p.school} · ${i===v.me?'我':esc(v.names[i])}</b><small>${p.items.map(x=>x.name+' ＋'+x.points).join(' · ')||'未得物品'}${p.merit?' · 救场 ＋1':''}${p.saved.length?' · 收回'+p.saved.join('、'):''}</small></span><strong>${p.score} 分</strong><span>${p.silver} 银</span></div>`).join('')}
    <small>单场试打 · 银两与收牌只作记录，重赛重置手牌。</small>
    <div class="aux"><a href="/arena">换派 / 返回</a><button class="primary" id="again" ${v.again.includes(v.me)?'disabled':''}>${v.again.includes(v.me)?'等同伴 '+v.again.length+'/'+v.size:'再战一场'}</button></div></section>
    <h3>交锋回顾</h3>${recap()}`
}
function render(){
  const v=state
  $('game').classList.remove('revealed')
  $('exit').href='/arena'
  $('exit').textContent='返回试招场'
  if(v.phase==='lobby'){$('game').innerHTML=lobby();return}
  const reports=v.history.at(-1)
  const last=reports?.phase==='answer'?reveals(reports):''
  $('game').innerHTML=header()+(v.phase==='end'?result():board()+seats()+last+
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
  if(school||scene)return join({solo:true,school:school||(scene==='double'?'武当':'华山'),size:scene==='double'?4:2,scene:scene||'free'})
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
$('game').oninput=e=>{if(e.target.id==='code')toggleJoin()}
$('game').onsubmit=e=>{
  e.preventDefault()
  join({name:$('name').value,school:$('school').value,size:Number($('size').value),code:$('code').value.trim()})
}
$('help').onclick=()=>$('rules').showModal()
if(auth){$('game').innerHTML='<p>正在重回牌桌… <a href="/arena">返回试招场</a></p>';poll()}
else{home();toggleJoin()}
setInterval(poll,850)
