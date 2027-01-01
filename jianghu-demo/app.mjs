import {target,choices,growthRounds} from './progression.mjs'
import {playerSheet,personalTotal} from './player-sheet.mjs'
import {lineageChoices,lineageBook,learnPanel,routines,routinePanel,insight} from './lineage-ui.mjs'
import {aloneNext,decision,powerRange,powerMath} from './decision.mjs'
import {advice,buildBook,equipment,mastery,traits} from './build-ui.mjs'
import {links,moveName,relicText} from './builds.mjs'
import {lesson,preview as explainMove} from './guide.mjs'
import {art,face,rival} from './art.mjs'
import {mountPractice} from './practice.mjs'
import {baseStats,ages,stats,sects,schools,tactics,tacticOptions,signatures,variants,encounters,commonKeys,sites,common,paths,pathText,studyRounds,schoolLine,disciplines,goals,patternText} from './content.mjs'
const $=id=>document.getElementById(id)
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const roomCode=new URL(location.href).searchParams.get('room') || ''
const stored=code=>sessionStorage.getItem('seat:'+code)
let auth=stored(roomCode)?{code:roomCode,token:stored(roomCode)}:null
let state, busy=false, pending=false, selected=[], lastKey=''
const me=()=>state.players[state.me]
const school=()=>schools[me().sect]
const sendButton=(label,cls='')=>'<button data-act class="'+cls+'">'+label+'</button>'
const title=(small,main)=>'<div class="line"><small>'+small+'</small></div><h1>'+main+'</h1>'
const cardText=c=>c.key?c.source+' · '+c.type+' '+c.text:c.type+' · '+c.points+' 分'+(relicText(c.name)?' · '+relicText(c.name):'')
const itemList=items=>items.length?items.map(c=>esc(c.name)+'（'+cardText(c)+'）').join('、'):'无'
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
function learned(p) {
  return p.sect===null?'':paths[p.sect].map(([name],i)=>p.training[i]?name+'·'+p.training[i]:'').filter(Boolean).join(' / ')||'尚未修习'
}
function landing() {
  $('room').textContent=''
  $('game').innerHTML=`<div class="landing"><div>
    <p class="muted">单人试局 · 2～4 人联机 · 七轮</p>
    <h1>六派十二流</h1><div class="fan" aria-hidden="true">${[1,5,4].map(i=>tacticFace(signatures[i])).join('')}</div>
    <p>给自己取个江湖名，拜入一派。一起打赢第一波，然后暗中选去留。只有你走，满桌宝物都归你。</p>
    <p class="muted">六张牌起步，练成自己的十二张常备牌。24 岁悟心诀，30 岁定本命。</p>
  </div><form class="panel" id="entry"><h2>进入江湖</h2>
    <label for="name">江湖名</label><input id="name" required maxlength="12" placeholder="单人可留空，默认无名侠客">
    <label for="size">试局人数</label><select id="size"><option value="2">双人对阵 · 1 名陪练</option><option value="3">三人角逐 · 2 名陪练</option><option value="4">四人争盟 · 3 名陪练</option></select>
    <button type="submit" id="solo" formnovalidate>单人开局</button>
    <a href="/campaign" style="display:block;text-align:center;margin:12px 0;color:#75361f;font-weight:700">七轮争盟 · 十四战完整版 ›</a>
    <a href="/arena" style="display:block;text-align:center;margin:12px 0;color:#75361f;font-weight:700">新战斗 · 见招拆招试招场 ›</a>
    <div class="or">多人联机</div>
    <label for="code">房间号</label><input id="code" inputmode="numeric" maxlength="6" placeholder="留空创建新房间" value="${esc(roomCode)}">
    <button id="enter" class="alt">创建房间</button></form></div><section class="panel lab" id="lab"></section>`
  if(roomCode)$('entry').append($('solo'))
  mountPractice($('lab'))
  $('code').oninput=()=>{$('enter').textContent=$('code').value.trim()?'加入房间':'创建房间'}
  $('code').oninput()
  $('entry').onsubmit=async e=>{
    e.preventDefault()
    if(busy)return
    busy=true
    try {
      const solo=e.submitter===$('solo')
      const name=$('name').value.trim()||(solo?'无名侠客':'')
      auth=await request('/join',{name,solo,size:Number($('size').value),code:solo?'':$('code').value.trim()})
      sessionStorage.setItem('seat:'+auth.code,auth.token)
      history.replaceState(null,'','/?room='+auth.code)
      await refresh()
    } catch(e) {msg(e.message)} finally {busy=false}
  }
}
function roster() {
  const rows=state.players.map((p,i)=>{
    const status=state.solo&&i>0?'陪练':!p.online?'离线':state.phase==='lobby'?(i===0?'房主':'已加入'):state.phase==='end'?'已结算':p.done?'已提交':p.required?'待提交':'已撤出'
    return `<div class="member"><div class="line"><b>${esc(p.name)}${i===state.me?' · 我':''}</b><small>${status}</small></div>
      ${p.sect===null?'':`<small>${sects[p.sect]} · ${schoolLine(p.sect,p.lineage).name} · ${p.silver} 银 · 声望 ${p.merit}${p.active&&p.charged?' · 有气':''}${p.active&&p.guard?' · 护体 '+p.guard:''}${p.blades?' · 剑意 '+p.blades:''}</small><small class="task">${baseStats(p.sect,p.growth).map((x,j)=>stats[j]+' '+x).join(' · ')}</small><small class="task">${learned(p)}</small><small class="task">${traits(p)}</small><small class="task">${p.completed?'✓ 已完成':goals[p.sect]}</small>`}</div>`
  }).join('')
  return '<div class="panel"><h3>同桌侠客　'+state.players.length+' / 4</h3>'+rows+'</div>'
}
function lobby() {
  return title('局域网房间','等朋友入席')+`<div class="info"><h2>房间号　${state.code}</h2>
    <p>把链接发给同一局域网的朋友。两人即可开局，最多四人。</p>
    <input id="invite" readonly value="${esc(state.inviteOrigin || location.origin)}/?room=${state.code}"></div>
    <div class="actions"><button class="alt" id="copy">复制邀请链接</button>
    ${state.me===0?'<button data-act '+(state.players.length<2?'disabled':'')+'>开门收徒</button>':'<span>等待房主开局</span>'}</div>`
}
function choose() {
  const list=schools.map((h,i)=>{
    const owner=state.players.find(p=>p.sect===i)
    return `<label class="choice school s${i}"><input type="radio" name="sect" value="${i}" ${owner?'disabled':''}>
      ${art([2,4,0,6,3,8][i])}<small>${h.style} · ${stats[h.attr]} 5</small><b>${sects[i]}</b><p>${h.goal}</p><small>${disciplines[i]}</small>
      <small>${schoolLine(i,0).name} ／ ${schoolLine(i,1).name}</small>
      <small class="task">师门 · ${goals[i]}</small>${owner?'<span class="tag">已收 '+esc(owner.name)+'</span>':''}</label>`
  }).join('')
  return title('十八岁 · 初入江湖',esc(me().name)+'，拜入哪一派？')+'<p>'+(state.solo?'你先选，陪练会自动拜入其他门派。':'每派只收一人，确认后锁定。')+'每轮首次完成师门目标得 2 声望。擅长属性为 5，其余为 4。</p><div class="grid schools">'+list+'</div><div id="lineages"></div><div class="actions">'+sendButton('拜师入门')+'</div>'
}
function options(list) {return list.map((s,i)=>'<option value="'+i+'">'+s+'</option>').join('')}
function studyPanel() {
  if(!studyRounds.includes(state.round))return ''
  return `<h3>${ages[state.round]} 岁 · 选一门心法</h3><p>每路至多二重。全桌补给后公开，立即生效。</p>
    <div class="routes">${paths[me().sect].map(([name],i)=>{
      const n=me().training[i]
      return `<label class="choice route"><input type="radio" name="study" value="${i}" ${n===2?'disabled':''}><b>${name} · ${['入门','升二重','已圆满'][n]}</b><small>${pathText(me().sect,i,Math.min(2,n+1))}</small></label>`
    }).join('')}</div>`
}
function resource(p){
  return [`护体 ${p.guard}/6`,p.charged?'已蓄气 · 1/1':'未蓄气 · 0/1',`剑意 ${p.blades}/2`,'藏牌 · 每场一张','结伴 · 每波暗选','押退 · 最多 2 银'][p.sect]
}
function teaching(){
  const p=me()
  return `<section class="teaching"><div class="line"><b>${sects[p.sect]} · ${resource(p)}</b><span>${p.completed?'✓ 本轮已得 2 声望':'每轮一次 · 2 声望'}</span></div><p>${lesson(p)}</p></section>`
}
function tacticFace([name,text,key]){
  const school=signatures.findIndex(t=>t[2]===key)
  return face({name,text,key,type:'锦囊',source:sects[school]||'战术'})
}
function supply() {
  return title('第一阶段','修炼与组牌')+learnPanel(state)+mastery(me(),state.round)+studyPanel()+`<details class="money"><summary>钱庄 · 现银 ${me().silver}，存款 ${state.bank}，欠款 ${state.debt}</summary>
    <small>每轮办一次。黑市只收现银。借款上限 10 银，终局现银和存款抵债后，每欠 1 银扣 1 分。</small>
    <div class="grid"><div><label for="op">钱庄</label><select id="op">${options(['跳过','存入','取出','借款','还款'])}</select></div>
    <div><label for="amount">金额</label><input id="amount" type="number" min="0" max="999" value="0" disabled></div></div>
    </details>
    <div class="actions">${sendButton('确认补给')}</div>`
}
function cardRack(list,picked) {
  return '<div class="rack">'+list.map(c=>`
    <div class="sleeve">
      <label class="tile"><input type="checkbox" name="card" value="${c.id}" ${picked.includes(c.id)?'checked':''}>${face(c.bound&&state.core===c.key?{...c,core:true}:c)}</label>
      <button data-inspect="${c.id}" aria-label="放大查看${c.name}" title="放大查看"><svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><circle cx="8" cy="8" r="6"/><path d="M13 13l5 5M5 8h6M8 5v6"/></svg></button>
    </div>`).join('')+'</div>'
}
function lastSite() {
  const r=state.lastSite
  if(!r||!['pack','market'].includes(state.phase))return ''
  return `<details class="last-site"><summary>${esc(r.title)} · ${esc(r.summary)}</summary>${r.lines.map(esc).join('<br>')}</details>`
}
function cards(list,limit) {
  const rack=cardRack(state.phase==='fight'&&state.cache?list.map(c=>c.id===state.cache?{...c,cached:true}:c):list,selected)
  if(state.phase==='market')return rack+'<p id="count"></p>'
  const fight=state.phase==='fight'
  return `<div class="hand-head"><b>${fight?'我的手牌':'秘密带牌'} · ${list.length}</b><span>${list.length>2?'<i class="swipe">左右滑动 · </i>':''}点牌选取，再点撤回 · 最多 ${limit} 张</span></div>
    ${list.length?rack:'<p class="no-cards">'+(fight?'手中无牌，可出平招。':'库存已空，可直接入场。')+'</p>'}
    <details class="suggest"><summary>联招与装备</summary><div id="advice"></div></details>`
}
function controls(fight) {
  return `<div class="command">
    ${fight?'<div id="decision" aria-live="polite"></div>':''}
    <div class="play"><div><div id="slots"></div><div id="count" aria-live="polite"></div></div>
      ${sendButton(fight?'确认出牌':'锁定入场牌','commit')}</div>
    </div>`
}
function report() {
  const r=state.report
  if(!r)return ''
  return `<div class="info"><b>第 ${r.wave} 波 · ${r.win?'获胜':'战斗失败'} · ${r.count} 人参战${r.bonus?' · 破敌＋'+r.bonus:''}</b>
    <p>${stats[r.attr]}合计 ${r.totals[r.attr]} / ${r.target} · ${r.win?'达标':'还差 '+(r.target-r.totals[r.attr])+' 点'}</p>
    ${r.played.map(q=>'<small>'+esc(q.name)+(q.effect?' · '+esc(q.effect):'')+(q.action?' · '+esc(q.action):'')+' · 出力 '+powerMath(q.cards,q.additions,q.power)+'　'+(q.cards.length?itemList(q.cards):'平招')+'</small><br>').join('')}</div>`
}
const packLimit=()=>me().sect===3?4:3
function specialty() {
  const {sect,guard,charged,blades}=me()
  const hint=state.phase==='fight'?'':'<small>'+disciplines[sect]+'</small>'
  if(state.phase==='pack'&&sect===3)return hint+'<label for="cache">藏牌 · 先选要带的牌</label><select id="cache"></select>'
  if(state.phase==='retreat'&&sect===5&&state.players.filter(p=>p.active).length>1)
    return hint+'<label for="bet">仅撤出时下注，继续不扣钱</label><select id="bet">'+options(['不押','押 1 银 · 赢 2 / 亏 1','押 2 银 · 赢 4 / 亏 2'].slice(0,me().silver+1))+'</select>'
  if(state.phase!=='fight')return ''
  if(sect===0||sect===2){
    const price=sect===0?[0,3,6].filter(n=>n<=guard):[0,1,2].filter(n=>n<=blades)
    return hint+(price.length>1?'<label for="spend">'+(sect===0?'护体':'剑意')+'</label><select id="spend">'+price.map(n=>`<option value="${n}">${n?'消耗 '+n+' · 出力＋'+(sect===0?n:[0,3,7][n]):'保留'}</option>`).join('')+'</select>':'')
  }
  if(sect===1&&charged&&state.bag.some(c=>c.key==='art'))return '<label for="hold">两仪剑架势 · 选剑后生效</label><select id="hold"><option value="0">阳式 · 耗气，剑力 9</option><option value="1">阴式 · 留气，剑力 4，胜得 2 银</option></select>'
  if(sect===4)return hint+'<label for="partner">暗选搭档</label><select id="partner"><option value="">独行</option>'+state.players.map((p,i)=>p.active&&i!==state.me?`<option value="${i}">${esc(p.name)} · ${sects[p.sect]}</option>`:'').join('')+'</select>'
  return hint
}
function technique() {
  const art=state.bag.some(c=>selected.includes(c.id)&&c.key==='art')
  return {spend:Number($('spend')?.value||0),hold:art&&$('hold')?.value==='1',partner:$('partner')?.value?Number($('partner').value):null}
}
function battle() {
  const f=state.fight
  const route=state.order.map((s,i)=>'<span class="'+(i===state.slot?'now':i<state.slot?'past':'')+'">'+sites[s][0]+'</span>').join('')
  const n=state.players.filter(p=>p.active).length
  const enemy=f.enemy
  const ready=me().required&&!me().done
  const need=enemy.need[0]
  const gap=target(need.value,n)-state.base[need.attr]
  const preview=e=>`${esc(e.name)} · ${stats[e.need[0].attr]}均值 ≥ ${e.need[0].value} · ${e.silver} 银和${itemList([e.item])}<br><small>${e.pattern} · ${patternText[e.pattern]}</small>`
  const packing=state.phase==='pack', fighting=state.phase==='fight'
  const notes=teaching()+'<div class="known">'+paths[me().sect].map(([name],i)=>me().training[i]?'<small>'+name+' · '+pathText(me().sect,i,me().training[i])+'</small>':'').join('')+(me().recovered?'<small>本场已领取二重奖励</small>':'')+'</div>'
  let body=`<div class="site-head"><h1>${f.name}</h1><span>${ages[state.round]} 岁　${state.slot+1} / 3 地　${f.wave} / ${f.count} 波</span>
    <details><summary>行程与心法</summary><div class="chips">${route}</div>${f.story}${notes}</details></div>`
  if(packing||fighting) {
    body+=`<div class="opponent">${rival(enemy.pattern)}
      <div><div class="foe-name"><b>${esc(enemy.name)}</b><span>${stats[need.attr]}均值 ≥ ${need.value}</span></div>
      <div class="pattern"><strong>${enemy.pattern}</strong> · ${patternText[enemy.pattern]}</div>
      <div class="bounty">胜得　${enemy.silver} 银 · ${itemList([enemy.item])}</div></div>
      <div class="target"><small>${n} 人基础差额</small><b>${Math.max(0,gap)}</b> ${stats[need.attr]}</div></div>`
  }
  if(state.round>=2&&me().active&&state.phase!=='result')body+=insight(me(),me().flowUsed)
  if(state.peek)body+='<div class="forecast"><b>侦察 · 仅你可见的下一波</b><br>'+preview(state.peek)+'</div>'
  if(state.phase!=='result')body+='<div class="pot">暂存　<b>'+f.silver+' 银</b>　'+(f.items.length?itemList(f.items):'暂无战利品')+'</div>'
  if(state.phase==='pack') {
    if(ready)body+=routinePanel(state)+'<details class="pack-help"><summary>带入的常备牌隔一地再用 · 轮初全回</summary>带了没出也调息。本命、回收、保护或藏回的牌下地就能带。散牌消耗后不再补发。至少选两张可收藏，锁定后替换旧收藏。最近三套自动记住。</details>'
    if(ready)body+=equipment(state.items)+cards(state.stock,packLimit())+specialty()+controls(false)
  } else {
    if(state.phase==='fight'&&f.reveal)body+='<p class="forecast">'+esc(f.reveal)+'</p>'
    if(state.contract&&me().active&&state.phase!=='result')body+='<div class="oath">押镖中 · 通关得人脉，撤退作废</div>'
    if(state.report)body+=state.phase==='result'?report():`<details class="wave-log"><summary>第 ${state.report.wave} 波 · ${state.report.win?'得胜':'失利'}　查看战报</summary>${report()}</details>`
    if(fighting&&ready) {
      const mode=specialty()
      body+=cards(state.bag,2)+(mode?'<div class="stance">'+mode+'</div>':'')
      if(f.wave===f.count)body+='<div class="final-tip">末波恰出 1 张并获胜，可带回首张未保护的普通余牌。出 2 张求稳，平招不回收。</div>'
      body+=controls(true)+'<details class="reason"><summary>看招式详解</summary><div class="explain" id="explain"></div></details>'
    } else if(state.phase==='retreat') {
      if(ready)body+='<div class="forecast">当前池中有 '+f.silver+' 银、'+f.items.length+' 件物品。'+(n===1?'只有你在场，现在走可全拿，但不算独退。':state.players.length===2?'两人都撤时，每人分 '+Math.floor(f.silver/2)+' 银，物品散失。':'若恰好两人撤且有人继续，每人先分 '+Math.floor(f.silver/2)+' 银。')+'</div>'
      for(const line of state.report.played){
        const used=k=>line.cards.some(c=>c.key===k)
        const only=state.report.played.filter(r=>r.cards.length).length===1
        const promise=(key,condition=true)=>{
          if(used(key)&&condition){
            const c=line.cards.find(c=>c.key===key)
            body+='<div class="oath">'+esc(line.name)+' · '+c.name+'　'+c.text.replace(/^＋\d+，/,'')+'</div>'
          }
        }
        promise('line13');promise('line15');promise('line20',only);promise('line21',only);promise('line23')
        promise('line22',!only)
        promise('line17',line.partner!=null&&state.report.played.some(r=>r.name===state.players[line.partner].name&&r.cards.length))
        if(used('oriole'))body+='<div class="oath">黄雀在后 · 若'+esc(line.name)+'留下且只有一人真撤，截取独退者至多 2 银。先结算假退。</div>'
        if(used('ferry')&&line.partner!=null)body+='<div class="oath">同渡 · '+esc(line.name)+'和'+esc(state.players[line.partner].name)+'若一走一留，走者保一张普通余牌，留者得临时第二武功。</div>'
        if(used('scraps'))body+='<div class="oath">拾荒杖法 · 有人撤而'+esc(line.name)+'留下，下波可用临时游龙杖。</div>'
      }
      if(state.report.played.some(q=>q.cards.some(c=>c.key==='seal'&&c.source==='日月神教')))body+='<div class="oath">假退帖已亮 · 日月可花 1 银假退，拦下独退者的宝物和一半银元（向上取整）。</div>'
      body+='<div class="forecast"><b>下一波</b>　'+preview(f.next)+'</div>'
      const mine=state.report.played.find(q=>q.name===me().name)
      if(ready&&mine){
        const solo=aloneNext(state)
        const cost=solo.spend?' ＋ '+solo.spend+(me().sect===0?' 护体':' 剑意'):''
        body+='<div class="oath"><b>若只剩我 · 最高 '+solo.total+' / '+solo.target+'</b>　'+(solo.names.join(' ＋ ')||'平招')+cost+
          (solo.total<solo.target?'，还差 '+(solo.target-solo.total)+' 点':'，能过下一波')+'。只算现有手牌，不含去留赠牌。</div>'
        const has=k=>mine.cards.some(c=>c.key===k)
        const tips=[]
        if(state.bag.some(c=>c.protected))tips.push('已保护的余牌只要不打出，离场时就会回到库存。')
        for(const l of links){
          if((l.sect===null||l.sect===me().sect)&&l.previous.length&&l.previous.every(k=>me().previous.includes(k))&&l.now.every(k=>state.bag.some(c=>c.key===k))){
            tips.push('留下可接「'+l.name+'」 · 下波打出'+l.now.map(k=>moveName(me().sect,k)).join('＋')+'并获胜，'+l.text+'。')
          }
        }
        if(state.withdraw)tips.push('声东击西 · 这次真撤，得夺宝令入库。')
        if(state.intel)tips.push('暗度陈仓 · 真撤收回听风令，留下则下波继续侦察。')
        if(me().relic==='龙纹印'&&!state.contract)tips.push('龙纹印 · 有人撤而你留下，即可接镖。')
        if(!f.ding&&state.players.some(p=>p.active&&p.relic==='青铜鼎'))tips.push('青铜鼎 · 无人真撤，池中再添一件宝藏。')
        if(has('escape'))tips.push('归鞘符 · 现在真撤可回收 '+state.bag.filter(c=>!c.temporary).length+' 张余牌。')
        if(has('duel'))tips.push('孤城帖 · 若其他人全走，只剩你，可得临时'+school().art+'。')
        if(has('stay'))tips.push('压阵旗 · 如果无人撤，所有人下波都能用开路烟。')
        if(me().sect===3)tips.push('与人同撤完成师门。若只剩自己，无法同撤。')
        if(me().sect===5)tips.push('至少还有一人留下，你真撤且无人跟退，才算独退。')
        if(me().sect===1&&me().charged)tips.push('现在离场就会失去蓄气。')
        if(tips.length)body+='<div class="explain">'+tips.join('<br>')+'</div>'
      }
      if(ready)body+='<h3>撤出，还是继续？</h3><p>独退全拿。撞退只分整银，余银和物品留场。'+(state.players.length===2?'双退只分整银，余银和宝物散失。':'全撤则分完。')+'末波出牌并通关另得 1 声望。</p>'+specialty()+'<div class="actions"><button data-act data-leave="yes" class="danger">现在撤出</button><button data-act data-leave="no">继续迎敌</button>'+(state.bait&&n>1?'<button data-act data-leave="fake" '+(me().silver<1?'disabled':'')+'>假退留场 · 付 1 银</button>':'')+'</div>'
    } else if(state.phase==='result'&&ready) {
      body+='<div class="actions">'+sendButton(state.slot===2?'进入黑市':'下一地点')+'</div>'
    }
  }
  if(state.phase==='result'&&state.solo)body+='<div class="forecast"><b>本场回顾</b><br>'+state.recap.map(esc).join('<br>')+'</div>'
  else if(state.phase==='result')body+='<div class="forecast">'+state.log.slice(0,state.log.findIndex(x=>x.includes(' · 第 '+f.wave+' 波 '))+1).map(esc).join('<br>')+'</div>'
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
    '<div class="scroll"><table><thead><tr><th>侠客</th><th>人脉</th><th>战利品</th><th>姻缘</th><th>声望</th><th>欠款</th><th>总分</th></tr></thead><tbody>'+
    points.map(p=>'<tr><td>'+esc(state.players[p.id].name)+'</td><td>'+p.friends+'</td><td>'+p.loot+'</td><td>'+p.love+'</td><td>'+p.extra+'</td><td>−'+p.debt+'</td><td><b>'+p.total+'</b></td></tr>').join('')+'</tbody></table></div>'+
    points.map(p=>'<details><summary>'+esc(state.players[p.id].name)+' · '+sects[state.players[p.id].sect]+'</summary><p>'+itemList(p.items)+'</p></details>').join('')+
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
  if(phase==='market') return title('第三阶段','地下黑市')+'<p>最多买两件，撞单随机排队，只付实际买到的。公共秘籍只计分，锦囊为散牌，下个地点才能带入。</p>'+cards(state.market,2)+'<div class="actions">'+sendButton('确认购买或跳过')+'</div>'
  if(phase==='event'){
    const [name,story,a,x,b,y,cost,key]=encounters[state.event]
    return title('第四阶段 · 个人奇遇',name)+`<div class="story">${art(state.event)}<p>${story}</p></div><p>${esc(state.notice)} · 现银 ${me().silver}</p>
      <div class="roads"><button data-act data-option="0"><b>${a}</b>${x}</button>
      <button data-act data-option="1" ${me().silver<cost?'disabled':''}><b>${b}</b>${key==='skill'&&state.round===6?'末轮折算为 2 声望':y}${me().silver<cost?' · 现银不足':''}</button></div><p class="muted">秘密选择，所有人选定后公开。</p>`
  }
  return title('第四阶段','本轮事件揭晓')+'<div class="info">'+esc(state.notice)+'</div>'+sendButton(state.round===6?'进入盟主决选':'进入下一轮')
}
function render() {
  const key=state.step+':'+me().done+':'+state.players.map(p=>p.sect).join()+':'+(state.phase==='lobby'?state.players.length:0)
  if(state.solo)$('room').innerHTML='<a href="/" style="color:inherit">单人试局 · 返回首页</a>'
  else $('room').textContent='房间 '+state.code
  const status=state.phase==='lobby'||state.phase==='choose'?'':`<div class="chips">${ages.map((age,i)=>'<span class="'+(state.round===i?'now':state.round>i?'past':'')+'">'+age+' 岁</span>').join('')}</div>`
  if(lastKey!==key) {
    if($('inspect').open)$('inspect').close()
    if(!lastKey || lastKey.split(':')[0]!==String(state.step))selected=[]
    const sheetOpen=$('self-sheet')?.open
    const priorLine=Number(document.querySelector('[name=lineage]:checked')?.value||0)
    const prior=document.querySelector('input[name=sect]:checked')?.value
    $('game').innerHTML='<div class="layout'+(state.fight?' combat':'')+'"><div>'+playerSheet(state,esc,itemList)+'<section class="panel">'+(state.fight?'':status)+lastSite()+phaseContent()+'</section></div><aside></aside></div>'
    const saved=document.querySelector('input[name=sect][value="'+prior+'"]:enabled')
    if(saved){saved.checked=true;$('lineages').innerHTML=lineageChoices(Number(prior),priorLine)}
    if(sheetOpen&&$('self-sheet'))$('self-sheet').open=true
    lastKey=key
    if($('op')) $('op').onchange=()=>{$('amount').disabled=$('op').value==='0';$('amount').value=0}
    if($('invite')) $('invite').onclick=()=>$('invite').select()
    if($('copy')) $('copy').onclick=async()=>{
      try {await navigator.clipboard.writeText($('invite').value);$('copy').textContent='已复制'}
      catch {$('invite').select();msg('已选中链接，请手动复制')}
    }
    if($('count')) updateCount()
    if(!prior)window.scrollTo(0,0)
  }
  const side=roster()+(state.log.length?'<div class="panel"><h3>江湖记录</h3><div class="log">'+state.log.map(s=>'<div>'+esc(s)+'</div>').join('')+'</div></div>':'')
  const aside=document.querySelector('aside')
  if(aside.dataset.content!==side){aside.innerHTML=side;aside.dataset.content=side}
}
function updateCount() {
  const max=state.phase==='pack'?packLimit():2
  if($('advice'))$('advice').innerHTML=advice(me(),state,selected,state.items.find(c=>c.id===$('relic')?.value||(!$('relic')&&c.name===me().relic)))
  if($('cache')) {
    const prior=$('cache').value
    $('cache').innerHTML='<option value="">不藏牌</option>'+state.stock.filter(c=>selected.includes(c.id)).map(c=>`<option value="${c.id}" ${c.id===prior?'selected':''}>${c.name}</option>`).join('')
  }
  if($('self-focus')){
    if($('cache'))$('self-focus').textContent=$('cache').value?'已藏 1 张':'藏牌 0 / 1'
    if($('partner')&&$('partner').options.length>1)$('self-focus').textContent=$('partner').value?'已选搭档':'未选搭档'
  }
  let text='已选 '+selected.length+' / '+max
  if(state.phase==='market') {
    const cost=state.market.filter(c=>selected.includes(c.id)).reduce((n,c)=>n+c.price,0)
    text+=' · 合计 '+cost+' 银 · 现银 '+me().silver
  }
  if(state.phase==='fight') {
    const cards=state.bag.filter(c=>selected.includes(c.id))
    const left=state.players.filter(p=>!p.active).length
    const mode=technique()
    $('decision').innerHTML=decision(state,selected,mode)
    document.querySelector('.commit').textContent=selected.length?'确认出牌':'出平招'
    const n=state.players.length-left
    const last=state.fight.wave===state.fight.count
    const extra=[]
    if(last&&cards.some(c=>['stay','escape','duel','salvage','crowd'].includes(c.key)))extra.push('末波之后没有去留或下一波，这类牌只提供本波出力。')
    if(cards.some(c=>c.key==='purse'))extra.push('必须本人打赢末波才能兑现押镖。')
    if(cards.some(c=>c.key==='scout'))extra.push('打出后不再侦察后续波次。')
    if($('hold'))$('hold').disabled=!cards.some(c=>c.key==='art')
    if(!last&&me().sect===1&&!state.bag.some(c=>c.key==='art'))extra.push('当前没有两仪剑。若出招前有气，回风掌获胜可以补剑。')
    $('explain').textContent=explainMove(me(),cards,mode,last,n)+' '+extra.join(' ')
    for(const input of document.querySelectorAll('input[name=card]')){
      const badge=input.closest('.tile').querySelector('.live-power')
      const pair=selected.length===1&&!input.checked
      const ids=pair?[selected[0],input.value]:input.checked?selected:[input.value]
      const r=powerRange(state,ids,{...mode,hold:ids.some(id=>state.bag.find(c=>c.id===id)?.key==='art')&&$('hold')?.value==='1'})
      badge.hidden=false
      badge.textContent=(ids.length===2?'合出共 ':'单出 ')+r.text+' 点'
    }
    text=personalTotal(state,selected,mode)
    if(cards.some(c=>c.key==='secret')&&me().sect===0&&me().guard-mode.spend>=3)text+='（救场另计）'
  }
  if(state.phase==='pack'){
    const picked=state.stock.filter(c=>selected.includes(c.id))
    $('pin').disabled=picked.length<2
    if($('pin').disabled)$('pin').checked=false
    const rest=picked.filter(c=>c.bound&&c.key!==state.core).map(c=>c.name)
    $('rest-tip').textContent=state.slot===2?'　·　下轮全部恢复':rest.length?'　·　下地调息预估　'+rest.join('、'):''
    const have=k=>picked.some(c=>c.key===k)
    const tip=[
      '想存护体，带伏魔掌或不动明王。',
      have('art')?'先保留两仪剑，首波平招也能蓄气。':'想完成师门，记得带上两仪剑。',
      '想合剑，至少带一张武功和一张锦囊。',
      '先选牌，再从下方指定想藏的那张。',
      '想和搭档共同出手，记得带一张能打的牌。',
      '假退帖用来拦截，夺宝令奖励真撤。'
    ][me().sect]
    const l=schoolLine(me().sect,me().lineage)
    text+=' · '+(picked.some(c=>c.lineName)?l.example:have('scout')?'锁定后可私看第二波。':tip)
  }
  if($('slots')){
    const hand=state.phase==='fight'?state.bag:state.stock
    $('slots').innerHTML=hand.filter(c=>selected.includes(c.id)).map(c=>`<button data-undo="${c.id}" aria-label="撤回${c.name}">${c.name} ×</button>`).join('')
    const first=$('advice').querySelector('b')
    const details=$('advice').parentElement
    details.hidden=!$('advice').innerHTML
    details.querySelector('summary').textContent=first?'联招与装备 · '+first.textContent:'联招与装备'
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
  if(e.target.id==='core')$('core-text').textContent=state.deck.find(c=>c.key===e.target.value).text
  if(e.target.name==='learn')$('learn-picked').textContent=choices(me(),state.deck).find(c=>c.key===e.target.value).name
  if(e.target.name==='sect'){
    $('lineages').innerHTML=lineageChoices(Number(e.target.value))
    $('lineages').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
  }
  if(['focus','tactic'].includes(e.target.name)){
    const label=e.target.closest('label')
    label.closest('.elective').querySelector('[data-pick]').textContent='已选 · '+label.querySelector('.face b').textContent
  }
  if(['partner','hold','spend','relic','cache'].includes(e.target.id))updateCount()
  if(e.target.id==='bet')$('self-focus').textContent='撤退押 '+e.target.value+' 银'
  if(e.target.name==='card') {
    const max=state.phase==='pack'?packLimit():2
    if(e.target.checked&&selected.length>=max) {
      e.target.checked=false
      const warning='最多选 '+max+' 张，请先撤回一张'
      if($('slots'))$('count').textContent=warning
      else msg(warning)
      return
    }
    selected=[...document.querySelectorAll('input[name=card]:checked')].map(x=>x.value)
    updateCount()
    msg('')
  }
}
$('game').onclick=async e=>{
  const b=e.target.closest('button')
  if(!b||busy)return
  if(b.hasAttribute('data-preset')){
    const ids=routines(state)[Number(b.dataset.preset)]?.ids
    if(!ids)return
    selected=ids
    for(const input of document.querySelectorAll('input[name=card]'))input.checked=ids.includes(input.value)
    updateCount()
    msg('')
    return
  }
  if(b.dataset.inspect){
    const input=b.closest('.sleeve').querySelector('input')
    $('enlarged').innerHTML=b.closest('.sleeve').querySelector('.face').outerHTML
    $('pick').textContent=input.checked?'撤回此牌':'选取此牌'
    $('pick').onclick=()=>{$('inspect').close();input.click()}
    $('inspect').showModal()
    return
  }
  if(b.dataset.undo){
    const input=[...document.querySelectorAll('input[name=card]')].find(c=>c.value===b.dataset.undo)
    if(input?.checked)input.click()
    return
  }
  if(!b.hasAttribute('data-act'))return
  const data={...auth,step:state.step}
  if(state.phase==='event')data.option=Number(b.dataset.option)
  if(state.phase==='choose') {
    const h=document.querySelector('input[name=sect]:checked')
    if(!h)return msg('请先选择门派')
    data.sect=Number(h.value)
    data.lineage=Number(document.querySelector('[name=lineage]:checked').value)
  }
  if(state.phase==='supply') {
    if(state.round===1)data.form=Number(document.querySelector('[name=form]:checked').value)
    data.op=$('op').selectedOptions[0].textContent
    data.amount=Number($('amount').value)
    if(!state.deck.length){
      data.tactic=Number(document.querySelector('input[name=tactic]:checked').value)
      data.focus=Number(document.querySelector('input[name=focus]:checked').value)
    }else data.learn=document.querySelector('[name=learn]:checked').value
    if(growthRounds.includes(state.round))data.grow=Number(document.querySelector('[name=grow]:checked').value)
    if($('core'))data.core=$('core').value
    if(studyRounds.includes(state.round)){
      const choice=document.querySelector('input[name=study]:checked')
      if(!choice)return msg('请选择本次修习的心法')
      data.training=Number(choice.value)
    }
  }
  if(['pack','fight','market'].includes(state.phase))data.ids=selected
  if(state.phase==='pack')data.relic=$('relic')?.value||null
  if(state.phase==='pack')data.pin=$('pin').checked
  if(state.phase==='pack')data.cache=$('cache')?.value||null
  if(state.phase==='fight')Object.assign(data,technique())
  if(state.phase==='retreat') {
    data.leave=b.dataset.leave==='yes'
    data.feint=b.dataset.leave==='fake'
    data.bet=data.leave?Number($('bet')?.value||0):0
  }
  busy=true
  b.disabled=true
  msg('')
  try {
    const s=await request('/act',data)
    if(s.revision>=state.revision){state=s;render()}
  } catch(e){msg(e.message)} finally {b.disabled=false;busy=false}
}
$('book').onclick=()=>{
  $('catalog').innerHTML=lineageBook()+'<h3>本门奇招 · 每派独有一张</h3><div class="deck">'+signatures.map(tacticFace).join('')+'</div>'+buildBook()+schools.map((h,i)=>'<h3>'+sects[i]+'</h3><div class="deck">'+[h.art,h.scheme,variants[i][0],variants[i][2]].map((name,j)=>face({name,text:[h.artText,h.schemeText,variants[i][1],variants[i][3]][j],type:j%2?'锦囊':'武功',key:['art','scheme','secret','seal'][j],source:sects[i]})).join('')+'</div>').join('')+'<h3>江湖锦囊</h3><div class="deck">'+common.map(([name,text],i)=>face({name,text,key:commonKeys[i],source:'江湖',type:'锦囊'})).join('')+'</div>'
  $('catalog').innerHTML+='<h3>战术牌</h3><div class="deck">'+tactics.map(tacticFace).join('')+'</div>'
  $('codex').showModal()
}
$('help').onclick=()=>$('guide').showModal()
if(auth)refresh()
else landing()
setInterval(refresh,1000)
