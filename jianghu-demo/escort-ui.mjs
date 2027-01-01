import {schoolBook,schoolMenu,examine} from './escort-picker.mjs'
import {cardFor,cards,roles,moves,canRob,follow} from './escort-cards.mjs'
import {moveArt} from './arena-art.mjs'

const $=id=>document.getElementById(id)
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const room=new URL(location.href).searchParams.get('room')
const key=code=>'escort:'+code
let auth=room&&sessionStorage.getItem(key(room))?{code:room,token:sessionStorage.getItem(key(room))}:null
let view,selected='',busy=false,reading=false,timer
const table=$('table')
const names=['一','二','三']
const who=i=>i===view.me?'你':esc(view.players[i].name)
const label=(id,i=view.me)=>view.combo?cardFor(view.players[i],id).name:roles[id]
const seatList=ids=>ids.map(who).join('、')
function notice(text){
  clearTimeout(timer)
  $('message').textContent=text
  $('message').hidden=false
  timer=setTimeout(()=>$('message').hidden=true,3400)
}
async function post(action,data){
  const res=await fetch('/escort/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(7000)})
  const body=await res.json()
  if(!res.ok)throw Error(body.error)
  return body
}
const crest=`<svg class="crest" viewBox="0 0 180 124" aria-hidden="true">
<ellipse cx="90" cy="110" rx="86" ry="10" fill="#071211" opacity=".6"/>
<g stroke="#402115" stroke-width="3" stroke-linejoin="round">
<path fill="#953420" d="M23 52Q21 15 48 13H132Q157 15 157 52V102H23Z"/>
<path fill="#d26837" d="M23 52Q21 15 48 13H132Q157 15 157 52Z"/>
<path fill="#8e291e" d="M28 40Q29 18 48 18H132Q148 17 153 40Z"/>
<path fill="#e5ae53" d="M20 47H160V60H20ZM22 94H158V105H22ZM35 48Q34 21 46 13H60Q49 24 50 48V102H35ZM145 48Q146 21 134 13H120Q131 24 130 48V102H145Z"/>
<path fill="#ffd77c" d="M90 30 114 54 90 80 66 54Z"/><path fill="#75401b" d="M90 40 104 54 90 69 76 54Z"/>
</g><path stroke="#ffe594" stroke-width="3" d="M24 51H69M111 51H156M54 16H126M55 97H124"/>
<path fill="#fff2bb" d="M91 43l2 8 9 3-9 2-2 9-3-9-8-2 8-3ZM37 32l4 10 11 4-11 3-4 11-3-11-11-3 11-4ZM143 4l2 7 8 3-8 2-2 8-3-8-7-2 7-3Z"/>
</svg>`
function rules(schools,combo){
 $('skillRules').hidden=schools||!combo
 $('schoolRules').hidden=!schools
}
function home(invite=room,previousName=''){
 let taken=[],mode='schools'
 const choose=()=>{
   $('pick').hidden=mode!=='schools'
   $('introCards').hidden=mode==='schools'
   $('welcome').classList.toggle('school-home',mode==='schools')
   $('pick').innerHTML=mode==='schools'?schoolMenu(taken):''
   $('subtitle').textContent=mode==='schools'?'选一派，走三趟镖。上一招，决定下一招。':'三趟镖，谁能笑着带走最多银两？'
   rules(mode==='schools',mode!=='basic')
 }
 $('back').hidden=true
 table.innerHTML=`<section class="home" id="welcome">
  <div class="kicker">江 湖 短 局　◆　两 至 四 人</div>
  <h1>夺镖</h1>
  <p class="tagline" id="subtitle">三趟镖，谁能笑着带走最多银两？</p>
  <div id="introCards" class="preview">${moves.map(id=>`<div class="mini ${id}">${moveArt(cards[id].art)}<b>${roles[id]}</b></div>`).join('')}</div>
  <div id="pick"></div>
  <form id="entry">
  <input name="name" maxlength="12" placeholder="江湖名（可留空）" aria-label="江湖名" autocomplete="off">
  ${invite?`<button class="gold" name="mode" value="join">入座 · ${esc(invite)} 号桌</button><a href="/escort">另开一桌</a>`:`
  <div class="settings">
  <select name="size" aria-label="同桌人数"><option value="2">双人</option><option value="3" selected>三人</option><option value="4">四人</option></select>
  <select name="kind" aria-label="玩法选择"><option value="schools">六派武功 · 连招</option><option value="combo">原版 · 共用招式</option><option value="basic">纯夺镖 · 三张牌</option></select>
  </div>
  <button class="gold" name="mode" value="solo">单人试招</button>
  <div class="pair"><button name="mode" value="new">邀请朋友</button><button type="button" id="code">输入房号</button></div>
  <div id="joinRow" class="pair" hidden><input name="room" inputmode="numeric" maxlength="6" placeholder="六位房号" aria-label="房号"><button name="mode" value="join">加入</button></div>`}
  </form>
  <a class="long" href="/campaign">七轮争盟 · 选派历练 ›</a>
 </section>`
 $('entry').elements.name.value=previousName
 choose()
 $('entry').elements.kind?.addEventListener('change',e=>{mode=e.target.value;choose()})
 $('pick').onclick=e=>{
   const button=e.target.closest('[data-pick]')
   if(!button)return
   $('pick').innerHTML=schoolMenu(taken,button.dataset.pick)
 }
 async function checkInvitation(){
   const join=$('entry').querySelector('[value=join]')
   join.disabled=true
   try{
     const info=await post('table',{code:invite})
     taken=info.taken
     mode=info.schools?'schools':info.combo?'combo':'basic'
     choose()
     join.disabled=false
   }catch(err){join.textContent=err.message}
 }
 if(invite)checkInvitation()
 $('code')?.addEventListener('click',()=>{
   $('joinRow').hidden=false
   $('entry').elements.room.focus()
 })
 $('entry').onsubmit=async e=>{
   e.preventDefault()
   if(busy)return
   const f=new FormData(e.target),mode=invite||document.activeElement===e.target.elements.room?'join':e.submitter?.value||'solo'
   const data={name:f.get('name')}
   if(mode==='join'){
     data.code=invite||f.get('room')?.trim()
     if(!/^\d{6}$/.test(data.code))return notice('请输入六位数字房号')
     if(!invite)return home(data.code,data.name)
   }else Object.assign(data,{solo:mode==='solo',size:Number(f.get('size')),combo:f.get('kind')!=='basic'})
   data.school=$('pick').querySelector('[aria-pressed=true]')?.dataset.pick
   busy=true
   try{
     auth=await post('join',data)
     sessionStorage.setItem(key(auth.code),auth.token)
     history.replaceState(null,'','/escort?room='+auth.code)
     await refresh()
   }catch(err){notice(err.message);if(invite)await checkInvitation()}
   finally{busy=false}
 }
}
function lobby(v){
 const url=(v.inviteOrigin||location.origin)+'/escort?room='+v.code
 return `<section class="lobby">${crest}<h2>镖桌 · ${v.code}</h2>
  <p>${v.schools?'六派夺镖':v.combo?'共用武功':'纯夺镖'}　${v.players.length} / ${v.size} 入座，满员自动开局</p>
  <p>${v.players.map((p,i)=>who(i)+(p.school?' · '+p.school:'')).join('　')}</p>
  <input id="invite" aria-label="邀请链接" readonly value="${esc(url)}">
  <button id="copy" class="gold">复制邀请链接</button><small>朋友连上同一无线网络后打开链接</small></section>`
}
function recap(h){
 const seats=h.played.map((_,i)=>i)
 const rob=seatList(seats.filter(i=>h.resolved[i]==='rob'))
 const won=seats.filter(i=>h.awards[i])
 const reason={
   intercept:rob+'抢镖，被回马枪拦下',take:rob+'抢镖得手',clash:'多人撞抢',miss:'无人抢镖，回马枪扑空',share:'一路平安'
 }[h.reason]
 const turns=seats.filter(i=>cards[h.played[i]].role!==h.resolved[i])
 const change=turns.map(i=>who(i)+'用'+label(h.played[i],i)+'改为'+roles[h.resolved[i]]+'。').join('')
 const bonus=h.extra.map(i=>who(i)+'用'+cards[h.played[i]].name+(won.length===h.extra.length?'捡回镖箱':'加入分赏')).join('，')
 const allot=!won.length?'镖银散失，无人得银':won.length===1?who(won[0])+'独得 '+h.amount+' 两':seatList(won)+'各得 '+h.awards[won[0]]+' 两'
 return change+reason+'。'+(bonus?bonus+'。':'')+allot+'。'
}
function seats(v){
 const last=v.history.at(-1)
 return `<div class="seats" style="--n:${v.size}">${v.players.map((p,i)=>{
   const k=p.last,seat=v.schools?'button':'article'
   const next=v.combo&&follow(p)
   const clue=!canRob(p)?'禁抢':next?'可接'+cards[next].name:p.spent?'已接招':p.style&&k?p.style:'可抢'
   const medal=v.phase==='end'&&v.winners.includes(i)
   return `<${seat} ${v.schools?`data-seat="${i}"`:''} class="seat ${last?.awards[i]?'won':''} ${i===v.me?'mine':''} ${medal?'medal':''}">
    <strong>${p.school?`<em>${p.school}</em> `:''}${esc(p.name)}${i===v.me?' · 我':''}</strong>
    <span class="total">${p.total} 两</span>
    <div class="face ${k?cards[k].role:'down'}">${k?moveArt(cardFor(p,k).art):'<i>镖</i>'}</div>
    <b>${k?label(k,i)+' · +'+last.awards[i]:p.style||'未出招'}</b>
    <small>${v.phase==='end'?(p.ready?'等重开':medal?'夺魁':'收镖'):(clue+' · '+(p.ready?'已锁':'选牌'))}</small>
   </${seat}>`
 }).join('')}</div>`
}
function hand(v){
 const p=v.players[v.me],special=v.combo&&follow(p)
 const options=special?[...moves,special]:moves
 return `<div class="hand" style="--n:${options.length}">${options.map(id=>{
   const c=cardFor(p,id),ban=id==='rob'&&!canRob(p)
   const later=!ban&&v.combo&&!p.spent&&v.round<2&&c.next
   return `<button class="card ${c.role} ${id===special?'special':''}" data-id="${id}"
     aria-pressed="${selected===id}" ${ban||v.choice?'disabled':''}>
    ${v.combo||ban?`<span class="role">${ban?'本趟禁抢':(id===special?'接 · ':'')+roles[c.role]}</span>`:''}
    ${moveArt(c.art)}<strong class="${c.name.length>4?'long-name':''}">${label(id)}</strong>
    <span class="text">${ban?'上趟已抢，隔一趟恢复。':c.text}</span>
    ${later?`<small>下趟可接 · ${cards[later].name}</small>`:id===special?'<small>本局仅一次</small>':''}
    </button>`
 }).join('')}</div>`
}
function command(){
 const v=view,id=selected,c=cardFor(v.players[v.me],id)
 const me=v.players[v.me]
 const ready=v.players.filter(p=>p.ready).length
 if(v.choice)return `<p>已锁定「${label(v.choice)}」 · 等待同桌 ${ready} / ${v.size}</p>`
 let hint=v.schools?'点同伴看招式。选一张牌，锁定后同时翻开。':'选一张牌，锁定后全桌同时亮招'
 if(id){
   hint=c.text
   if(v.combo&&c.next&&!me.spent&&v.round<2)hint='下趟可接「'+cards[c.next].name+'」 · '+roles[cards[c.next].role]+'。'+cards[c.next].text
   if(!c.next)hint='「'+label(me.last)+'」接「'+c.name+'」，用掉本局唯一一次接招。'
 }else if(!v.players.some((p,i)=>i!==v.me&&canRob(p)))hint='其他人都不能抢，这趟普通回马枪一定扑空。'
 else if(v.combo&&follow(me))hint='可接「'+cards[follow(me)].name+'」。'+(v.round===2?'这是最后一趟。':'每局只能接一次，也可以留到末趟。')
 if(me.school==='峨眉')hint='下家是'+who((v.me+1)%v.size)+'。'+hint
 return `<p>${hint}</p><button class="gold" id="lock" ${id?'':'disabled'}>${id?'锁定 · '+label(id):'等待选牌'}</button>`
}
function game(v){
 const end=v.phase==='end',h=v.history.at(-1)
 const last=h?`<div class="recap" role="status"><b>第${names[v.round-1]}趟揭晓</b> ${recap(h)}</div>`:''
 const heading=end?`<div class="final"><small>三趟收镖 · ${v.winners.length>1?'并列第一':'最终赢家'}</small><h2>${seatList(v.winners)}　${v.players[v.winners[0]].total} 两</h2></div>`:
 `<div class="prize">${crest}<div><small>第${names[v.round]}趟 · ${v.schools?v.players[v.me].school:v.combo?'共用武功':'纯夺镖'}</small><h2>${v.stakes[v.round]} <em>两</em></h2></div></div>`
 return `<div class="board">
  <div class="track">${v.stakes.map((x,i)=>`<span class="${i===v.round?'current':i<v.round?'past':''}">${names[i]}　${x} 两</span>`).join('')}</div>
  ${heading}
  ${seats(v)}
  ${last||'<div class="recap">三趟累计最多者胜。猜猜谁会抢这箱银子？</div>'}
  ${end?`<section class="finish">${v.history.map((turn,i)=>`<div><b>第${names[i]}趟</b> ${turn.played.map((k,j)=>who(j)+' · '+label(k,j)+' +'+turn.awards[j]).join('　')}</div>`).join('')}
  <button class="gold" id="again" ${v.choice?'disabled':''}>${v.choice?'等待重开 · '+v.players.filter(p=>p.ready).length+' / '+v.size:'再走三趟'}</button>
  <a href="/escort">回到镖局</a></section>`:
  hand(v)+'<div class="command" id="action" aria-live="polite">'+command()+'</div>'}
 </div>`
}
function accept(v){
 if(view&&v.rev<=view.rev)return
 const changed=!view||view.round!==v.round||view.match!==v.match
 const flipped=view&&view.match===v.match&&view.round<v.round
 if(changed||v.choice)selected=v.choice||''
 view=v
 $('back').hidden=false
 rules(v.schools,v.combo)
 table.innerHTML=v.phase==='lobby'?lobby(v):game(v)
 if(flipped&&v.round>0&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   // Turn every seat over on the same beat, then show where the silver went.
   for(const node of table.querySelectorAll('.seat b,.seat small,.total,.recap,.finish,.final'))
     node.animate([{opacity:0},{opacity:1}],{delay:310,duration:220,fill:'backwards'})
   for(const seat of table.querySelectorAll('.won'))
     seat.animate([{boxShadow:'0 0 0 transparent'},{boxShadow:'0 0 30px #ffcb60a6',transform:'translateY(-4px)'},{boxShadow:'0 0 0 transparent'}],{delay:300,duration:850})
   for(const face of table.querySelectorAll('.face'))face.animate([
    {transform:'perspective(420px) rotateY(-180deg)',filter:'brightness(0.08)'},
    {transform:'perspective(420px) rotateY(-90deg)',filter:'brightness(0.08)',offset:.48},
    {transform:'perspective(420px) rotateY(0)',filter:'brightness(1)'}
   ],{duration:430,easing:'ease-out'})
 }
 if(changed){$('book').close();scrollTo(0,0)}
}
async function refresh(){
 if(!auth||reading||document.hidden)return
 reading=true
 try{accept(await post('state',auth))}
 catch(err){
   if(err.message.includes('失效')){
     sessionStorage.removeItem(key(auth.code))
     auth=null;view=null;selected=''
     history.replaceState(null,'','/escort')
     home(null)
   }
   notice(err.message)
 }finally{reading=false}
}
async function submit(id){
 if(busy||view.choice||!id)return
 busy=true
 try{accept(await post('act',{...auth,id,match:view.match,round:view.round}))}
 catch(err){notice(err.message);await refresh()}
 finally{busy=false}
}
table.addEventListener('click',async e=>{
 const b=e.target.closest('button')
 if(!b||busy||b.disabled)return
 if(b.dataset.book||b.dataset.seat!=null){
   $('page').innerHTML=b.dataset.book?schoolBook(b.dataset.book):examine(view,Number(b.dataset.seat),who)
   $('book').showModal()
   $('book').scrollTop=0
   return
 }
 if(b.id==='copy'){
   const input=$('invite')
   input.select()
   try{await navigator.clipboard.writeText(input.value);notice('已复制邀请链接')}
   catch{notice(document.execCommand('copy')?'已复制邀请链接':'长按选中的链接即可复制')}
 }
 if(b.dataset.id){
   selected=b.dataset.id===selected?'':b.dataset.id
   for(const node of table.querySelectorAll('[data-id]'))node.setAttribute('aria-pressed',node.dataset.id===selected)
   $('action').innerHTML=command()
 }
 if(b.id==='lock')await submit(selected)
 if(b.id==='again')await submit('again')
})
$('help').onclick=()=>$('rules').showModal()
$('back').onclick=()=>{
 if(view?.solo||view?.phase==='end'||confirm('离桌后同伴需要等你回来。可通过原链接返回，确定离桌？'))location.assign('/escort')
}
if(auth)refresh()
else home()
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
setInterval(()=>{if(auth&&!view?.solo&&!busy)refresh()},800)
