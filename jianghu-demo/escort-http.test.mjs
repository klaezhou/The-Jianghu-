import {server} from './server.mjs'
import assert from 'node:assert/strict'
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const url='http://127.0.0.1:'+server.address().port+'/escort'
async function post(path,data,fails=false){
 const res=await fetch(url+'/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
 const v=await res.json()
 assert.equal(res.status,fails?400:200,JSON.stringify(v))
 return v
}
const state=a=>post('state',a)
const act=(a,round,id,fail=false,match=1)=>post('act',{...a,round,id,match},fail)
try{
 for(const ext of ['','.css','-picker.mjs','-cards.mjs','-ui.mjs']){
  const res=await fetch(url+ext)
  assert.equal(res.status,200,ext||'/escort')
 }
 for(const size of [2,3,4]){
  const host=await post('join',{size,name:'小刀'})
  const {code}=host
  assert.equal((await state(host)).phase,'lobby')
  await act(host,0,'guard',true)
  await post('join',{code,name:'小刀'},true)
  await post('state',{code},true)
  const seats=[host]
  for(let i=1;i<size;i++)seats.push(await post('join',{code,name:'伙伴'+i}))
  await post('join',{code},true)
  const opponent=seats.at(-1)
  const before=await state(opponent)
  assert.equal(before.phase,'play')
  await act(host,0,'unknown',true)
  await act(host,0,'rob')
  await act(host,0,'guard',true)
  const hidden=await state(opponent)
  before.players[0].ready=true;before.rev++
  assert.deepEqual(hidden,before)
  assert.equal((await state(host)).choice,'rob')
  for(const a of seats.slice(1))await act(a,0,'guard')
  const next=await state(host)
  assert.equal(next.round,1)
  assert.equal(next.players[0].total,12)
  assert.equal(next.players[0].last,'rob')
  await act(host,0,'guard',true)
  await act(host,1,'rob',true)
  await act(host,1,'guard')
  await act(seats[1],1,'rob')
  for(const a of seats.slice(2))await act(a,1,'guard')
  await act(host,2,'rob')
  for(const a of seats.slice(1))await act(a,2,'guard')
  const done=await state(host)
  assert.equal(done.phase,'end')
  assert.equal(done.history.length,3)
  assert.deepEqual(done.winners,[0,1])
  await act(host,2,'rob',true)
  for(const a of seats)await act(a,3,'again')
  const fresh=await state(host)
  assert.equal(fresh.match,2)
  assert.equal(fresh.history.length,0)
  assert.ok(fresh.players.every(p=>p.total===0&&!p.last&&!p.ready))
  await act(host,0,'rob',true)
  const solo=await post('join',{solo:true,size})
  await post('join',{code:solo.code},true)
  const initial=await state(solo)
  assert.ok(initial.players.slice(1).every(p=>p.ready))
  assert.equal(initial.choice,null)
  for(let round=0;round<3;round++)await act(solo,round,'guard')
  assert.equal((await state(solo)).phase,'end')
  assert.equal((await act(solo,3,'again')).match,2)
 }
 {
  const a=await post('join',{size:2,combo:true})
  const b=await post('join',{code:a.code})
  await act(a,0,'heavy',true)
  await act(a,0,'guard');await act(b,0,'rob')
  await act(a,1,'return',true)
  await act(a,1,'heavy')
  assert.equal((await state(b)).players[0].spent,false)
  const v=await act(b,1,'return')
  assert.deepEqual(v.history[1].awards,[12,12])
  assert.ok(v.players.every(p=>p.spent))
  await act(a,2,'rob',true);await act(b,2,'yin',true)
  await act(a,2,'guard');await act(b,2,'rob')
 }
 {
  const a=await post('join',{size:2,school:'峨眉',combo:true})
  const code=a.code
  const info=await post('table',{code})
  assert.deepEqual(info.taken,['峨眉'])
  assert.ok(info.schools&&!info.token&&!info.players)
  await post('join',{code,school:'峨眉'},true)
  const b=await post('join',{code,school:'丐帮'})
  await post('table',{code},true)
  await act(a,0,'rob');await act(b,0,'guard')
  await act(a,1,'net',true)
  await act(a,1,'bond')
  const v=await act(b,1,'net')
  assert.deepEqual(v.history[1].awards,[12,12])
  assert.equal(v.players[0].school,'峨眉')
  await act(b,2,'rob',true)
 }
 console.log('夺镖 · 2～4 人联机与单人，暗选、禁抢、过期重发、并列、重开通过')
}finally{server.close();server.closeAllConnections()}
