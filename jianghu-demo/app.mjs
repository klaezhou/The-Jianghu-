import {ages,stats,sects,heroes,talents,bonuses,sites,tools} from './content.mjs'
const $=id=>document.getElementById(id)
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const roomCode=new URL(location.href).searchParams.get('room') || ''
const stored=code=>sessionStorage.getItem('seat:'+code)
let auth=stored(roomCode)?{code:roomCode,token:stored(roomCode)}:null
let state, busy=false, pending=false, selected=[], filter=0, lastKey=''
const me=()=>state.players[state.me]
const hero=()=>heroes[me().hero]
const sendButton=(label,cls='')=>'<button data-act class="'+cls+'">'+label+'</button>'
const title=(small,main)=>'<div class="line"><small>'+small+'</small></div><h1>'+main+'</h1>'
const cardText=c=>c.value?c.source+' · '+stats[c.attr]+'＋'+c.value:c.type+' · '+c.points+' 分'
const itemList=items=>items.length?items.map(c=>esc(c.name)+'（'+cardText(c)+'）').join('、'):'无'
const attrs=h=>stats.map((s,i)=>s+' '+h.base[i]).join('　')
const ability=h=>h.glow+' · '+talents[h.talent]+' · '+bonuses[h.bonus]
function msg(text) {
  $('alert').hidden=!text
  $('alert').textContent=text
}
async function request(path,data) {
  const response=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(8000)})
  const result=await response.json()
  if(response.status===401) {
    sessionStorage.removeItem('seat:'+auth.code)
    auth=null
    state=null
    landing()
  }
  if(!response.ok) throw Error(result.error)
  return result
}
function landing() {
  $('room').textContent=''
  $('game').innerHTML=`<div class="landing"><div>
    <p class="muted">四至六人 · 局域网联机 · 七轮</p>
    <h1>一起迎敌，谁先撤？</h1>
    <p>六派六十名侠客，与你同岁。每一波胜利之后，只有你一人撤出，就能带走全部暂存奖励。再战一波，可能得宝，也可能一无所获。</p>
    <p class="muted">从十八岁闯到三十六岁，凭人脉、战利品和角色加分争夺盟主。</p>
  </div><form class="panel" id="entry"><h2>进入江湖</h2>
    <label for="name">昵称</label><input id="name" required maxlength="12" placeholder="你的名字">
    <label for="code">房间号</label><input id="code" inputmode="numeric" maxlength="6" placeholder="留空创建新房间" value="${esc(roomCode)}">
    <button id="enter">创建房间</button></form></div>`
  $('code').oninput=()=>{$('enter').textContent=$('code').value.trim()?'加入房间':'创建房间'}
  $('code').oninput()
  $('entry').onsubmit=async e=>{
    e.preventDefault()
    if(busy)return
    busy=true
    try {
      auth=await request('/join',{name:$('name').value,code:$('code').value.trim()})
      sessionStorage.setItem('seat:'+auth.code,auth.token)
      history.replaceState(null,'','/?room='+auth.code)
      await refresh()
    } catch(e) {msg(e.message)} finally {busy=false}
  }
}
function roster() {
  const rows=state.players.map((p,i)=>{
    const status=!p.online?'离线':state.phase==='lobby'?(i===0?'房主':'已加入'):state.phase==='end'?'已结算':p.done?'已提交':p.required?'待提交':'已撤出'
    return `<div class="member"><div class="line"><b>${esc(p.name)}${i===state.me?' · 我':''}</b><small>${status}</small></div>
      ${p.hero===null?'':`<small>${heroes[p.hero].name} · ${sects[heroes[p.hero].sect]} · ${p.silver} 银</small>`}</div>`
  }).join('')
  return '<div class="panel"><h3>同桌侠客　'+state.players.length+' / 6</h3>'+rows+'</div>'
}
function playerPanel() {
  const h=hero()
  if(!h)return ''
  return `<div class="panel"><div class="line"><b>${h.name} · ${sects[h.sect]}</b><small>${me().silver} 银</small></div>
    <p class="muted">${attrs(h)}<br>${h.glow}<br>${talents[h.talent]}<br>${bonuses[h.bonus]}</p>
    <p>存款 ${state.bank} · 欠款 ${state.debt}</p>
    <details><summary>手牌 ${state.stock.length} · 入场 ${state.bag.length}</summary><p>${itemList(state.stock)}</p><p>入场牌　${itemList(state.bag)}</p></details>
    <details><summary>人脉与藏品 ${state.items.length}</summary><p>${itemList(state.items)}</p></details>
  </div>`
}
function lobby() {
  return title('局域网房间','等朋友入席')+`<div class="info"><h2>房间号　${state.code}</h2>
    <p>把链接发给同一局域网的朋友。满四人即可开局，最多六人。</p>
    <input id="invite" readonly value="${esc(state.inviteOrigin || location.origin)}/?room=${state.code}"></div>
    <div class="actions"><button class="alt" id="copy">复制邀请链接</button>
    ${state.me===0?'<button data-act '+(state.players.length<4?'disabled':'')+'>开始选角</button>':'<span>等待房主开局</span>'}</div>`
}
function choose() {
  const taken=state.players.map(p=>p.hero)
  const list=heroes.filter(h=>h.sect===filter).map(h=>`<label class="choice"><input type="radio" name="hero" value="${h.id}" ${taken.includes(h.id)?'disabled':''}>
    <b>${h.name}</b><small>${attrs(h)}</small><small>${h.glow}</small><small>${talents[h.talent]}</small><small>${bonuses[h.bonus]}</small>
    ${taken.includes(h.id)?'<span class="tag">已选</span>':''}</label>`).join('')
  return title('六派 · 六十名人物','选择你的侠客')+'<p>每人一角。剩余人物会成为江湖人脉。</p><div class="row">'+
    sects.map((s,i)=>'<button class="'+(i===filter?'':'alt')+'" data-sect="'+i+'">'+s+'</button>').join('')+
    '</div><div class="grid">'+list+'</div><div class="actions">'+sendButton('确认角色')+'</div>'
}
function options(list) {return list.map((s,i)=>'<option value="'+i+'">'+s+'</option>').join('')}
function supply() {
  return title('第一阶段','钱庄与补给')+`<p>本轮抽取 ${hero().talent===4?3:2} 本武功、三张锦囊。现银 ${me().silver}，存款 ${state.bank}，欠款 ${state.debt}。</p>
    <div class="grid"><div><label for="op">钱庄</label><select id="op">${options(['跳过','存入','取出','借款','还款'])}</select></div>
    <div><label for="amount">金额</label><input id="amount" type="number" min="0" max="999" value="0" disabled></div></div>
    <label for="sect">武功门派</label><select id="sect">${options(sects.map((s,i)=>s+' · '+stats[i%3]+'＋4'))}</select>
    <h3>锦囊类别</h3><p class="muted">选一至两类，按选中顺序轮流抽三张。</p>
    <div class="grid">${tools.map((s,i)=>`<label class="choice"><input type="checkbox" name="type" value="${i}" ${i===0?'checked':''}><b>${s}</b><small>${stats[i]}＋3</small></label>`).join('')}</div>
    <div class="actions">${sendButton('确认补给')}</div>`
}
function cards(list,limit) {
  return '<div class="grid">'+list.map(c=>`<label class="choice"><input type="checkbox" name="card" value="${c.id}" ${selected.includes(c.id)?'checked':''}>
    <b>${c.name}</b><small>${cardText(c)}</small>${c.price?'<span class="tag">'+c.price+' 银</span>':''}</label>`).join('')+'</div>'+
    '<p class="muted" id="count">已选 '+selected.length+' / '+limit+'</p>'
}
function report() {
  const r=state.report
  if(!r)return ''
  return `<div class="info"><b>${r.win?'本波获胜':'战斗失败'} · ${r.count} 人参战</b>
    <p>${stats.map((s,i)=>s+' '+(r.totals[i]/r.count).toFixed(2)).join('　')}</p>
    ${r.played.map(q=>'<small>'+esc(q.name)+'　'+(q.cards.length?itemList(q.cards):'未出牌')+'</small><br>').join('')}</div>`
}
function battle() {
  const f=state.fight
  const route=state.order.map((s,i)=>'<span class="'+(i===state.slot?'now':i<state.slot?'past':'')+'">'+sites[s][0]+'</span>').join('')
  const n=state.players.filter(p=>p.active).length
  const enemy=f.enemy
  const ready=me().required&&!me().done
  let body='<div class="chips">'+route+'</div>'+title('第二阶段 · 第 '+(state.slot+1)+' / 6 地',f.name)+'<p>'+f.story+'</p>'
  if(state.phase==='pack') {
    const max=hero().talent===2?4:3
    body+='<h3>秘密带牌</h3><p class="warn">带入的牌，离场时即使没用也作废。</p>'
    if(ready) body+=cards(state.stock,max)+'<div class="actions">'+sendButton('锁定入场牌')+'</div>'
  } else {
    body+='<div class="line"><h2>'+enemy.name+'</h2><span class="badge">第 '+f.wave+' / '+f.count+' 波</span></div>'
    body+='<p>至少 '+enemy.min+' 人 · '+enemy.need.map(v=>stats[v.attr]+'均值 ≥ '+v.value).join(' · ')+'</p>'
    if(state.phase==='fight') {
      body+='<div class="stats">'+stats.map((s,i)=>'<div><small>'+s+'均值</small><b>'+ (state.base[i]/n).toFixed(2)+'</b></div>').join('')+'</div>'
      body+='<p>本波奖励　'+enemy.silver+' 银 '+(enemy.item?itemList([enemy.item]):'')+'</p>'
    }
    body+='<div class="info">暂存区　<b>'+f.silver+' 银</b>　'+itemList(f.items)+'</div>'+report()
    if(state.phase==='fight'&&ready) {
      body+='<h3>本波出牌</h3><p class="muted">在场 '+n+' 人。上方均值已含光环。每张牌给队伍总值加点。</p>'+cards(state.bag,2)+'<div class="actions">'+sendButton('确认出牌')+'</div>'
    } else if(state.phase==='retreat'&&ready) {
      body+='<h3>撤出，还是继续？</h3><p>独自撤出拿走全部暂存奖励。多人撤出平分银元。继续战斗若失败，暂存区清空。</p><div class="actions"><button data-act data-leave="yes" class="danger">现在撤出</button><button data-act data-leave="no">继续迎敌</button></div>'
    } else if(state.phase==='result'&&ready) {
      body+='<div class="actions">'+sendButton(state.slot===5?'进入黑市':'下一地点')+'</div>'
    }
  }
  if(state.notice) body+='<div class="info">'+esc(state.notice)+'</div>'
  if(!ready) {
    const choice=state.phase==='retreat'&&me().done?(state.choice?'已选撤出':'已选继续'):'已提交'
    body+='<p class="muted">'+(me().required?choice+'，等待其他人':'你已撤出，等待本场结束')+'</p>'
  }
  return body
}
function end() {
  const points=state.points
  return title('三十六岁 · 盟主决选',points.filter(p=>p.total===points[0].total).map(p=>esc(state.players[p.id].name)).join('、')+' 当选盟主')+
    '<div class="scroll"><table><thead><tr><th>侠客</th><th>人脉</th><th>战利品</th><th>姻缘</th><th>角色</th><th>欠款</th><th>总分</th></tr></thead><tbody>'+
    points.map(p=>'<tr><td>'+esc(state.players[p.id].name)+'</td><td>'+p.friends+'</td><td>'+p.loot+'</td><td>'+p.love+'</td><td>'+p.extra+'</td><td>−'+p.debt+'</td><td><b>'+p.total+'</b></td></tr>').join('')+'</tbody></table></div>'+
    points.map(p=>'<details><summary>'+esc(state.players[p.id].name)+' · '+bonuses[heroes[state.players[p.id].hero].bonus]+'</summary><p>'+itemList(p.items)+'</p></details>').join('')+
    '<div class="actions">'+(state.me===0?sendButton('重新开局'):'等待房主重新开局')+'</div>'
}
function phaseContent() {
  const phase=state.phase
  if(phase==='lobby')return lobby()
  if(phase==='end')return end()
  if(state.fight)return battle()
  if(me().done)return title('已提交','等待其他玩家')+'<p>'+esc(state.notice)+'</p>'
  if(phase==='choose')return choose()
  if(phase==='supply')return supply()
  if(phase==='market') return title('第三阶段','地下黑市')+'<p>最多买两件，撞单时随机决定顺序。未买到不扣款。</p>'+cards(state.market,2)+'<div class="actions">'+sendButton('确认购买或跳过')+'</div>'
  if(phase==='event')return title('第四阶段','个人事件')+'<p>'+esc(state.notice)+'</p><p>每人抽一张，所有人确认后公开执行。</p>'+sendButton('抽取事件')
  return title('第四阶段','本轮事件揭晓')+'<div class="info">'+esc(state.notice)+'</div>'+sendButton(state.round===6?'进入盟主决选':'进入下一轮')
}
function render() {
  const key=state.step+':'+me().done+':'+state.players.map(p=>p.hero).join()+':'+(state.phase==='lobby'?state.players.length:0)
  $('room').textContent='房间 '+state.code
  const status=state.phase==='lobby'||state.phase==='choose'?'':`<div class="chips">${ages.map((age,i)=>'<span class="'+(state.round===i?'now':state.round>i?'past':'')+'">'+age+' 岁</span>').join('')}</div>`
  if(lastKey!==key) {
    if(!lastKey || lastKey.split(':')[0]!==String(state.step))selected=[]
    $('game').innerHTML='<div class="layout"><div><section class="panel">'+status+phaseContent()+'</section></div><aside></aside></div>'
    lastKey=key
    if($('op')) $('op').onchange=()=>{$('amount').disabled=$('op').value==='0';$('amount').value=0}
    if($('invite')) $('invite').onclick=()=>$('invite').select()
    if($('copy')) $('copy').onclick=async()=>{
      try {await navigator.clipboard.writeText($('invite').value);$('copy').textContent='已复制'}
      catch {$('invite').select();msg('已选中链接，请手动复制')}
    }
    if($('count')) updateCount()
  }
  const side=roster()+playerPanel()+(state.log.length?'<div class="panel"><h3>江湖记录</h3><div class="log">'+state.log.map(s=>'<div>'+esc(s)+'</div>').join('')+'</div></div>':'')
  const aside=document.querySelector('aside')
  if(aside.dataset.content!==side){aside.innerHTML=side;aside.dataset.content=side}
}
function updateCount() {
  const max=state.phase==='pack'?(hero().talent===2?4:3):2
  let text='已选 '+selected.length+' / '+max
  if(state.phase==='market') {
    const cost=state.market.filter(c=>selected.includes(c.id)).reduce((n,c)=>n+c.price,0)-(selected.length&&hero().talent===3?1:0)
    text+=' · 合计 '+cost+' 银 · 现银 '+me().silver
  }
  $('count').textContent=text
}
async function refresh() {
  if(!auth||pending)return
  pending=true
  try {
    const s=await request('/state',auth)
    if(!state||s.revision>=state.revision){state=s;render()}
    if($('alert').dataset.network){msg('');delete $('alert').dataset.network}
  } catch(e) {msg(e.message);$('alert').dataset.network='1'} finally {pending=false}
}
$('game').onchange=e=>{
  if(e.target.name==='card') {
    const max=state.phase==='pack'?(hero().talent===2?4:3):2
    if(e.target.checked&&selected.length>=max) {e.target.checked=false;msg('最多选择 '+max+' 张');return}
    selected=[...document.querySelectorAll('input[name=card]:checked')].map(x=>x.value)
    updateCount()
    msg('')
  }
}
$('game').onclick=async e=>{
  const b=e.target.closest('button')
  if(!b||busy)return
  if(b.dataset.sect!==undefined){filter=Number(b.dataset.sect);lastKey='';render();return}
  if(!b.hasAttribute('data-act'))return
  const data={...auth,step:state.step}
  if(state.phase==='choose') {
    const h=document.querySelector('input[name=hero]:checked')
    if(!h)return msg('请先选择一名侠客')
    data.hero=Number(h.value)
  }
  if(state.phase==='supply') {
    data.op=$('op').selectedOptions[0].textContent
    data.amount=Number($('amount').value)
    data.sect=Number($('sect').value)
    data.types=[...document.querySelectorAll('input[name=type]:checked')].map(x=>Number(x.value))
  }
  if(['pack','fight','market'].includes(state.phase))data.ids=selected
  if(state.phase==='retreat')data.leave=b.dataset.leave==='yes'
  busy=true
  b.disabled=true
  msg('')
  try {
    const s=await request('/act',data)
    if(s.revision>=state.revision){state=s;render()}
  } catch(e){msg(e.message)} finally {b.disabled=false;busy=false}
}
$('help').onclick=()=>$('guide').showModal()
if(auth)refresh()
else landing()
setInterval(refresh,1000)
