import {icon,home,game,entry,lobby,book,archive,guide,heading,esc,relicText} from './manual-view.mjs'
import {sound} from './manual-audio.mjs'

const $=id=>document.getElementById(id)
const stage=$('stage'),panel=$('panel'),inside=$('inside')
const key=code=>'manual:'+code
let room=new URL(location.href).searchParams.get('room')
let auth=room&&sessionStorage.getItem(key(room))?{code:room,token:sessionStorage.getItem(key(room))}:null
let v,u={},busy=false,polling=false,muted=localStorage.getItem('manualMuted')==='1',toastTimer,lookup=0
let failed=false,lastTap=0
const play=kind=>{if(!muted)sound(kind)}
const invite=()=>`${v.inviteOrigin||location.origin}/manual?room=${v.code}`
const toast=$('toast')
function notify(message){
 clearTimeout(toastTimer)
 const layer=panel.open?panel:document.body
 layer.append(toast)
 toast.textContent=message
 toast.hidden=false
 toastTimer=setTimeout(()=>toast.hidden=true,3500)
}
function modal(html){
 inside.innerHTML=html
 if(!panel.open)panel.showModal()
 panel.scrollTop=0
}
function nav(){
 document.querySelector('.brand').innerHTML=icon('mount')+'<span>武林</span>'
 $('nav').innerHTML=`${v?`<button class="roomLink" data-do="menu">${v.solo?'单人试炼':'房间 '+v.code}</button>`:''}
 <button class="tool" data-do="guide">${icon('book')}玩法指南</button>
 <button class="round" aria-label="${muted?'开启音效':'关闭音效'}" title="${muted?'开启音效':'关闭音效'}" data-do="sound">${icon(muted?'mute':'sound')}</button>`
}
function render(){
 document.body.className=!v?'home':v.phase==='lobby'?'camp':'playing'
 nav()
 stage.innerHTML=!v?home():v.phase==='lobby'?lobby(v,invite()):game(v,u)
 if(!v&&sessionStorage.getItem('manualResume')){
  const resume=document.createElement('button')
  resume.dataset.do='resume'
  resume.textContent='重返房间 · '+sessionStorage.getItem('manualResume')
  resume.className='resume'
  $('nav').prepend(resume)
 }
}
async function post(route,body){
 const ac=new AbortController(),timer=setTimeout(()=>ac.abort(),8000)
 try{
  const res=await fetch('/manual/'+route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:ac.signal})
  const data=await res.json()
  if(!res.ok)throw Error(data.error)
  return data
 }finally{clearTimeout(timer)}
}
function accept(next){
 if(auth?.code!==next.code||v&&next.rev<=v.rev)return
 const advance=!v||next.step!==v.step
 if(advance){
  u={cards:[0,1,2]}
  if(v&&next.phase==='report')play('sweep')
  if(v&&next.phase!==v.phase&&panel.open)panel.close()
 }
 const prior=v
 v=next
 if(!advance&&prior.phase==='report'&&v.pending.includes(v.me))return
 render()
 if(advance)window.scrollTo(0,0)
}
function reset(){
 if(v&&v.phase!=='end')sessionStorage.setItem('manualResume',v.code)
 else sessionStorage.removeItem('manualResume')
 auth=null;v=null;room=null;history.replaceState(null,'','/manual')
 panel.close();render()
}
async function sync(){
 if(!auth||polling||busy)return
 polling=true
 const original=auth
 try{
  const next=await post('state',auth)
  if(auth!==original)return
  if(failed){failed=false;notify('已重新连上')}
  accept(next)
 }catch(e){
  if(auth!==original)return
  if(e.message.includes('席位')){v=null;reset();notify(e.message)}
  else if(!failed){failed=true;notify('连接中断，正在重试。请保留本页。')}
 }finally{polling=false}
}
async function inspectTable(input){
 const form=input.form,code=input.value.trim(),id=++lookup
 if(!/^\d{6}$/.test(code))return
 try{
  const {taken}=await post('table',{code})
  if(id!==lookup||!form.isConnected||code!==input.value.trim())return
  const selected=form.elements.school.value
  const radios=[...form.querySelectorAll('[name=school]')]
  for(const r of radios){
   r.disabled=taken.includes(r.value)
   const label=r.nextElementSibling.querySelector('small')
   label.dataset.move ||= label.textContent
   label.textContent=r.disabled?'已选':label.dataset.move
  }
  if(taken.includes(selected))radios.find(r=>!r.disabled).checked=true
 }catch(e){if(id===lookup&&input.isConnected)notify(e.message)}
}
function showEntry(mode,code=''){
 modal(entry(mode,code,[],localStorage.getItem('manualName')||''))
 const form=$('enter')
 if(code)inspectTable(form.elements.code)
}
document.addEventListener('submit',async e=>{
 e.preventDefault()
 if(busy)return
 const form=e.target,data=Object.fromEntries(new FormData(form))
 data.solo=form.dataset.mode==='solo'
 if(!data.school){notify('请先选门派');return}
 busy=true
 try{
  const {code,token}=await post('join',data)
  localStorage.setItem('manualName',data.name)
  sessionStorage.setItem(key(code),token)
  sessionStorage.removeItem('manualResume')
  auth={code,token}
  history.replaceState(null,'','/manual?room='+code)
  panel.close();play('sweep')
 }catch(e){
  notify(e.message)
  if(data.code)inspectTable(form.elements.code)
 }finally{busy=false}
 await sync()
})
async function act(action,extra={}){
 if(!v||busy)return
 busy=true
 try{
  const next=await post('act',{...auth,step:v.step,action,...extra})
  accept(next)
 }catch(e){notify(e.message);failed=true}
 finally{busy=false}
}
document.addEventListener('input',e=>{
 if(e.target.name==='code')inspectTable(e.target)
 if(e.target.name==='relic')$('relicInfo').textContent=relicText(e.target.value)
})
document.addEventListener('change',e=>{
 if(e.target.id==='school')act('school',{school:e.target.value})
})
async function copy(){
 try{await navigator.clipboard.writeText(invite());notify('已复制邀请链接')}
 catch{
  const field=$('invite')
  field.select();field.setSelectionRange(0,field.value.length)
  notify(document.execCommand('copy')?'已复制邀请链接':'长按复制选中的链接')
 }
}
document.addEventListener('click',async e=>{
 if(e.target===panel){panel.close();return}
 const b=e.target.closest('button')
 if(!b||busy||b.disabled)return
 const {do:id,act:action,i,secret,event,player,name}=b.dataset
 if(action){
  if(Date.now()-lastTap<250)return
  lastTap=Date.now()
  play()
  const payload={}
  if(action==='pack')payload.cards=u.cards
  if(secret)payload.secret=true
  if(i!=null)payload.index=Number(i)
  if(event!=null)Object.assign(payload,{event:Number(event),player:Number(player)})
  await act(action,payload)
  return
 }
 if(id!=='sound')play()
 switch(id){
 case 'close':panel.close();break
 case 'sound':muted=!muted;localStorage.setItem('manualMuted',muted?'1':'0');nav();play();break
 case 'guide':modal(guide());break
 case 'create':case 'solo':case 'join':showEntry(id);break
 case 'menu':
  if(!v){modal(guide());break}
  modal(heading('行囊')+`<p>当前房间　${v.code}</p><p>返回主菜单后，可用此标签页的原房间链接重返。进行中的对局会等待你。</p><input readonly value="${esc(location.href)}" aria-label="本页链接"><button class="primary" data-do="close">继续游戏</button><button class="light" data-do="home">回到主菜单</button>`)
  break
 case 'home':reset();break
 case 'resume':{
  const code=sessionStorage.getItem('manualResume')
  auth={code,token:sessionStorage.getItem(key(code))}
  history.replaceState(null,'','/manual?room='+code)
  await sync();break
 }
 case 'copy':copy();break
 case 'relic':modal(heading(esc(name))+`<p>${relicText(name)}</p><p>救成后夹在收招那一页，移页时一起搬走。起手不触发。</p>`);break
 case 'page':case 'book':{
  const top=panel.open?panel.scrollTop:0
  modal(book(v,Number(i)))
  panel.scrollTop=top
  break
 }
 case 'archive':modal(archive(v));break
 case 'card':{
  const n=Number(i),a=u.cards
  if(v.collection.length===3){notify('正好三张，可直接锁定。');break}
  if(a.includes(n))a.splice(a.indexOf(n),1)
  else if(a.length<3)a.push(n)
  else {notify('先点一张已选的招式放回。');break}
  render();break
 }
 case 'preview':u.publish=Number(i);render();document.querySelector('.changes')?.scrollIntoView({block:'nearest'});break
 case 'replay':render();play('sweep');break
 }
})
if(!auth){
 render()
 if(room)showEntry('join',room)
}else{
 stage.innerHTML='<p class="loading">正在重返江湖…</p>'
 sync()
}
setInterval(()=>{if(!document.hidden&&(!v?.solo||failed))sync()},950)
window.addEventListener('focus',sync)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()})
