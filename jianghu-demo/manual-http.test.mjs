import test from 'node:test'
import assert from 'node:assert/strict'
import {server} from './server.mjs'

await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const url='http://127.0.0.1:'+server.address().port+'/manual/'
test.after(()=>{server.close();server.closeAllConnections()})

async function post(path,body,fail=false){
  const r=await fetch(url+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)})
  const data=await r.json()
  assert.equal(r.status,fail?400:200,JSON.stringify(data).slice(0,350))
  return data
}
const state=u=>post('state',u)
const act=(u,v,action,params={},fail=false)=>post('act',{...u,step:v.step,action,...params},fail)

test('2～4 人建房、选派、身份隔离、相同师父同步暗选、过期重放与重开',async()=>{
  for(const size of [2,3,4]){
    const a=await post('join',{name:'小宁'}),code=a.code
    const seats=[a]
    await post('state',{code},true)
    await act(a,await state(a),'start',{},true)
    assert.deepEqual((await post('table',{code})).taken,['华山'])
    await post('join',{name:'小宁',code},true)
    await post('join',{name:'阿甲',school:'华山',code},true)
    for(let i=1;i<size;i++)seats.push(await post('join',{code,name:'剑客'+i}))
    if(size===4)await post('join',{code},true)
    const b=seats[1],initial=await state(b)
    await act(b,initial,'start',{},true)
    const start=await act(a,initial,'start')
    assert.equal(start.age,18)
    assert.equal(start.event.title,'渡船断缆')
    await post('join',{code},true)
    await act(a,start,'pack',{cards:[1,1,2]},true)
    for(const seat of seats)await act(seat,start,'pack',{cards:[0,1,2]})
    const before=await state(b)
    assert.equal(before.teacher,'劈浪')
    assert.ok(before.draw)
    await act(a,before,'stay')
    await act(a,before,'go',{},true)
    const after=await state(b)
    assert.equal(after.players[0].ready,true)
    assert.equal(after.players[0].learned,null)
    assert.ok(!('draw' in after.players[0]))
    assert.equal(JSON.stringify(after).includes(a.token),false)
    assert.equal(JSON.stringify(after).includes('snapshot'),false)
    for(const seat of seats.slice(1))await act(seat,before,'go')
    const next=await state(b)
    assert.equal(next.phase,'road')
    assert.equal(next.players[0].learned,'劈浪')
    await act(b,before,'stay',{},true)
    const end=await complete(seats)
    assert.equal(end.history.length,6)
    assert.ok(end.duels.length>=2&&end.duels.length<=3)
    assert.equal(Math.max(...end.score),2)
    assert.ok(['lu','team'].includes(end.winner))
    await act(b,end,'again',{},true)
    const fresh=await act(a,end,'again')
    assert.equal(fresh.age,18)
    assert.deepEqual(fresh.history,[])
    await act(a,start,'pack',{cards:[0,1,2]},true)
  }
})
test('单人自动轮控双席、全员拜师无人救场、无帖判负、无可用师父仍可结算',async()=>{
  const a=await post('join',{solo:true,relic:'春秋笔'})
  await post('join',{code:a.code},true)
  const v=await state(a)
  assert.equal(v.phase,'pack')
  assert.equal(v.players.length,2)
  assert.equal(v.relic,'春秋笔')
  const w=await act(a,v,'pack',{cards:[0,1,2]})
  assert.notEqual(w.me,v.me)
  await act(a,v,'pack',{cards:[0,1,2]},true)
  const done=await complete([a],true)
  assert.deepEqual(done.score,[0,2])
  assert.ok(done.history.every(h=>!h.steps.length&&!h.attendees.length&&!h.success))
  assert.equal(done.lu.length,7)
})
test('单人六趟与论剑，三次保底师父、请帖资格和赠宝',async()=>{
  const a=await post('join',{solo:true})
  const end=await complete([a],false,true)
  assert.deepEqual(end.history.slice(0,3).map(h=>h.luLearned),['劈浪','听雨','照影'])
  assert.ok(end.history[0].success)
  assert.equal(end.treasures.归燕.name,'走马灯')
  assert.equal(end.treasures.裂石.name,'买命钱')
  assert.ok(end.history[4].success)
  assert.ok(end.duels.every(d=>!d.attendees.length||end.history[d.id].attendees.includes(d.attendees[0])))
})
async function complete(seats,allStay=false,allGo=false){
  let v=await state(seats[0])
  for(let n=0;n<200;n++){
    assert.equal(new Set(v.ring).size,12)
    if(v.phase==='end')return v
    assert.ok(v.pending.length)
    const seat=v.solo?seats[0]:seats[v.pending[0]]
    if(!v.solo)v=await state(seat)
    const action=(name,p)=>act(seat,v,name,p)
    switch(v.phase){
      case 'pack':case 'finalPack':v=await action('pack',{cards:[0,1,2]});break
      case 'road':v=await action(allStay||(!allGo&&v.round%v.players.length===v.me)?'stay':'go');break
      case 'report':v=await action('next');break
      case 'study':v=await (v.options.length&&v.round%2===0?action('publish',{index:0}):action('train'));break
      case 'insight':v=await action('learn',{index:0});break
      case 'ticket':{
        const t=v.tickets[0]
        await act(seat,v,'choose',{event:t.id,player:44},true)
        v=await action('choose',{event:t.id,player:t.attendees[0]})
        break
      }
      case 'duel':v=await action('fight');break
      default:assert.fail('Unexpected phase: '+v.phase)
    }
  }
  assert.fail('游戏没有结束')
}

test('四人每趟逐人拜师，24 张耗尽后仍能遇师，暗牌不增发请帖',async()=>{
  const a=await post('join',{name:'甲'})
  const seats=[a]
  for(const name of ['乙','丙','丁'])seats.push(await post('join',{code:a.code,name}))
  let v=await act(a,await state(a),'start')
  for(let n=0;n<140&&v.phase!=='finalPack';n++){
    const seat=seats[v.pending[0]]
    v=await state(seat)
    if(v.phase==='road'){
      assert.ok(v.teacher)
      v=await act(seat,v,v.pending.length===1?'stay':'go')
    }else if(v.phase==='report'){
      assert.ok(v.last.luLearned)
      assert.ok(!v.last.success)
      v=await act(seat,v,'next')
    }else if(v.phase==='study')v=await act(seat,v,'train')
    else v=await act(seat,v,'pack',{cards:[0,1,2]})
  }
  assert.equal(v.phase,'finalPack')
  assert.equal(v.collection.length,9)
})
test('同师多人拜师，传世一回，第二位只能自练，前帖不变',async()=>{
  const a=await post('join',{name:'甲'})
  const seats=[a]
  for(const name of ['乙','丙'])seats.push(await post('join',{code:a.code,name}))
  let v=await act(a,await state(a),'start')
  for(const seat of seats)v=await act(seat,v,'pack',{cards:[0,1,2]})
  for(const seat of seats)v=await act(seat,v,seat===a?'go':'stay')
  v=await act(a,v,'go')
  const old=v.last
  for(const seat of seats)v=await act(seat,v,'next')
  const first=await state(seats[1])
  assert.equal(first.phase,'study')
  assert.ok(first.options.length)
  await act(seats[1],first,'publish',{index:0})
  v=await state(seats[2])
  assert.equal(v.phase,'study')
  assert.equal(v.options.length,0)
  await act(seats[2],v,'publish',{index:0},true)
  v=await act(seats[2],v,'train')
  assert.deepEqual(v.history[0],old)
  assert.equal(v.collection.at(-1),'劈浪')
})

test('单人首年双席教学，随后自动备招直至亲自论剑',async()=>{
  const a=await post('join',{solo:true})
  let v=await state(a)
  for(const i of [0,1]){
    assert.equal(v.phase,'pack')
    assert.equal(v.me,i)
    v=await act(a,v,'pack',{cards:[0,1,2]})
  }
  for(const age of [18,21,24,27,30,33]){
    for(const i of [0,1]){
      assert.equal(v.age,age)
      assert.equal(v.phase,'road')
      assert.equal(v.me,i)
      assert.ok(v.collection.includes(v.draw))
      const before=v
      v=await act(a,v,'go')
      await act(a,before,'go',{},true)
    }
    assert.equal(v.phase,'report')
    v=await act(a,v,'next')
  }
  assert.equal(v.phase,'ticket')
  assert.equal(v.draw,null)
  v=await act(a,v,'choose',{event:0,player:1})
  assert.equal(v.phase,'duel')
  assert.equal(v.me,1)
  assert.equal(v.draw,null)
  assert.deepEqual(v.cards,v.collection)
  v=await act(a,v,'fight')
  assert.equal(v.phase,'report')
  assert.ok(v.last.duel)
  assert.equal((await complete([a])).phase,'end')
})
test('混合备招仅等有选择的席位，自动抽取不泄露、不重抽，三擂前同样跳过',async()=>{
  const a=await post('join',{name:'甲'})
  const b=await post('join',{name:'乙',code:a.code})
  let v=await act(a,await state(a),'start')
  for(const seat of [a,b])v=await act(seat,v,'pack',{cards:[0,1,2]})
  v=await act(a,v,'go')
  v=await act(b,v,'stay')
  v=await act(a,v,'go')
  for(const seat of [a,b])v=await act(seat,v,'next')
  v=await act(b,v,'train')
  for(const age of [21,24,27,30,33,36]){
    assert.deepEqual(v.pending,[1])
    assert.equal(v.age,age)
    assert.equal(v.phase,age===36?'finalPack':'pack')
    assert.equal(v.teacher,null)
    assert.equal(v.players[0].ready,true)
    assert.ok(!('draw' in v.players[0]))
    assert.ok(!('cards' in v.players[0]))
    const auto=await state(a)
    assert.deepEqual(auto.collection,auto.cards)
    if(age===36)assert.equal(auto.draw,null)
    else assert.ok(auto.cards.includes(auto.draw))
    await act(a,v,'pack',{cards:[0,1,2]},true)
    assert.equal((await state(a)).draw,auto.draw)
    v=await act(b,v,'pack',{cards:[1,2,3]})
    assert.equal((await state(a)).draw,auto.draw)
    if(age===36)break
    assert.equal(v.phase,'road')
    assert.deepEqual(v.pending,[0,1])
    for(const seat of [a,b])v=await act(seat,v,'go')
    for(const seat of [a,b])v=await act(seat,v,'next')
  }
  assert.notEqual(v.phase,'finalPack')
  assert.equal((await complete([a,b])).phase,'end')
})

test('拜师前看见真实旧事的悟招机会，不泄露旧手牌',async()=>{
  const a=await post('join',{solo:true})
  let v=await state(a)
  for(let i=0;i<2;i++)v=await act(a,v,'pack',{cards:[0,1,2]})
  for(let i=0;i<2;i++)v=await act(a,v,'go')
  v=await act(a,v,'next')
  assert.equal(v.age,21)
  assert.equal(v.teacher,'听雨')
  v=await act(a,v,'go')
  assert.ok(v.opportunities.some(o=>o.title==='渡船断缆'&&o.from==='归燕'&&o.to==='听雨'))
  assert.deepEqual(Object.keys(v.opportunities[0]).sort(),['event','from','slot','title','to'])
  v=await act(a,v,'stay')
  v=await act(a,v,'go')
  v=await act(a,v,'next')
  const possible=v.opportunities
  v=await act(a,v,'train')
  assert.equal(v.phase,'insight')
  assert.deepEqual(v.options,possible)
})
