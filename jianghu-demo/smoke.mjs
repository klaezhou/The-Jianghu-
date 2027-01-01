import assert from 'node:assert/strict'
import {choices,growthRounds} from './progression.mjs'
import {server} from './server.mjs'
import {create,act,join} from './game.mjs'

function battle(choices) {
  const g=create('test')
  for(const name of ['甲','乙','丙','丁'])join(g,name)
  const players=g.players
  act(g,players[0],{step:g.step})
  players.forEach((p,i)=>act(g,p,{step:g.step,sect:i}))
  for(const p of players)act(g,p,{step:g.step,focus:0,training:0,op:'跳过',amount:0})
  for(const p of players)act(g,p,{step:g.step,ids:[]})
  g.fight.enemy.need=[{attr:0,value:0}]
  for(const p of players)act(g,p,{step:g.step,ids:[]})
  assert.equal(g.phase,'retreat')
  assert.equal(g.fight.items.length,1)
  for(const [i,p] of players.entries())act(g,p,{step:g.step,leave:choices.includes(i)})
  return g
}
const test=create('sects')
for(const name of ['小鱼','小鹿','小陆','小七'])join(test,name)
const play=(p,d)=>act(test,p,{step:test.step,...d})
play(test.players[0],{})
play(test.players[0],{sect:0})
assert.throws(()=>play(test.players[1],{sect:0}),/门派/)
test.players.slice(1).forEach((p,i)=>play(p,{sect:i+1}))
assert.equal(test.pool.length,60)
assert.equal(test.players[0].name,'小鱼')
const solo=battle([0])
assert.equal(solo.players[0].silver,8)
assert.equal(solo.players[0].items.length,1)
assert.equal(solo.fight.silver,0)
const multi=battle([0,1])
assert.equal(multi.fight.silver,1)
assert.equal(multi.fight.items.length,1)
assert.equal(multi.players[1].silver,6)
multi.fight.enemy.need=[{attr:0,value:99}]
for(const p of multi.players.filter(p=>p.active)) act(multi,p,{step:multi.step,ids:[]})
assert.equal(multi.phase,'result')
assert.equal(multi.fight.silver,0)
assert.equal(multi.fight.items.length,0)
assert.equal(multi.players[1].silver,6)
const all=battle([0,1,2,3])
assert.equal(all.phase,'result')
assert.equal(all.players.flatMap(p=>p.items).length,1)
assert.equal(all.fight.silver,0)

// Resolve a real two-wave fight without lowering the target.
function opening(leavers) {
  const g=create('goals')
  const submit=(p,d)=>act(g,p,{...d,step:g.step})
  for(const n of ['少','武','丐','日'])join(g,n)
  submit(g.players[0],{})
  g.players.forEach((p,i)=>submit(p,{sect:[0,1,3,5][i]}))
  for(const p of g.players)submit(p,{focus:1,training:0,op:'跳过',amount:0})
  for(const p of g.players)submit(p,{ids:p.stock.slice(0,3).map(c=>c.id)})
  g.players.forEach((p,i)=>submit(p,{ids:i===1?[]:[p.bag[i===0?0:1].id]}))
  assert.equal(g.phase,'retreat')
  assert.equal(g.players[0].guard,3)
  assert.ok(g.players[1].charged)
  for(const [i,p] of g.players.entries())submit(p,{leave:leavers.includes(i)})
  for(const p of g.players.filter(p=>p.active))submit(p,{ids:[p.bag[0].id],spend:p.sect===0?3:0})
  assert.ok(g.report.win)
  assert.equal(g.players[0].merit,3)
  assert.equal(g.players[1].merit,3)
  assert.equal(g.players[1].charged,false)
  return g.players
}
const ambush=opening([3])
assert.equal(ambush[3].silver,11)
assert.equal(ambush[3].merit,2)
const split=opening([2,3])
assert.equal(split[2].silver,8)
assert.equal(split[2].merit,2)
assert.equal(split[3].merit,0)
assert.equal(split[3].silver,6)

await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const url='http://127.0.0.1:'+server.address().port
async function request(path,body) {
  const res=await fetch(url+'/'+path,{method:'POST',body:JSON.stringify(body),headers:{'content-type':'application/json'}})
  return await res.json()
}
async function run(count) {
  const seats=[]
  for(let i=0;i<count;i++)seats.push(await request('join',{code:seats[0]?.code,name:'玩家'+i}))
  const read=i=>request('state',seats[i])
  const submit=(i,s,data={})=>request('act',{...seats[i],step:s.step,...data})
  let s=await read(0)
  assert.equal(s.players.length,count)
  const start=await submit(0,s)
  assert.equal(start.phase,'choose')
  assert.ok((await submit(0,s)).error)
  assert.ok((await request('state',{code:seats[0].code,token:'wrong'})).error)
  let market=0,rounds=0,sites=0
  for(let turn=0;turn<600;turn++) {
    s=await read(0)
    if(s.phase==='end')break
    if(s.phase==='market')market++
    if(s.phase==='supply')rounds++
    if(s.phase==='pack')sites++
    for(const [i,seat] of seats.entries()) {
      const v=await read(i)
      assert.equal(v.me,i)
      if(v.step!==s.step)break // Automatic moves may finish the wave before the last seat.
      assert.ok(v.players.every(p=>!('token' in p || 'choice' in p || 'stock' in p || 'presets' in p || 'deck' in p || 'pinned' in p || 'core' in p)))
      if(!v.players[i].required||v.players[i].done)continue
      const d={option:0}
      if(s.phase==='choose') d.sect=i
      if(s.phase==='supply'){
        Object.assign(d,{training:s.round===4?1:0,op:'借款',amount:v.debt<10?1:0})
        if(!s.round)d.focus=i%3
        else d.learn=choices(v.players[i],v.deck).at(-1).key
        if(growthRounds.includes(s.round))d.grow=growthRounds.indexOf(s.round)
        if(s.round===4)d.core='scheme'
      }
      if(s.phase==='pack') {assert.ok(v.fight.enemy.item); d.ids=v.stock.slice(0,2).map(c=>c.id)}
      if(s.phase==='fight') d.ids=v.bag.slice(0,2).map(c=>c.id)
      if(s.phase==='retreat') {assert.ok(v.fight.next); d.leave=i===0}
      if(s.phase==='market') d.ids=v.players[i].silver>=v.market.at(-1).price?[v.market.at(-1).id]:[]
      const response=await submit(i,v,d)
      assert.ok(!response.error,response.error)
      if(i===0 && s.phase==='pack'){
        const q=await read(1)
        assert.ok(!JSON.stringify(q).includes(d.ids[0]))
        assert.ok((await submit(i,v,d)).error)
      }
    }
  }
  assert.equal(s.phase,'end')
  assert.equal(s.points.length,count)
  assert.equal(s.deck.length,12)
  assert.equal(s.core,'scheme')
  assert.ok(s.players.every(p=>p.growth.every(n=>n===1)))
  assert.equal(market,7)
  assert.equal(rounds,7)
  assert.equal(sites,21)
  assert.ok(s.points.every((p,i)=>i===0||p.total<=s.points[i-1].total))
  assert.ok(s.players.every(p=>p.training[0]===2&&p.training[1]===1))
  assert.ok(s.points.every(p=>p.extra===s.players[p.id].merit))
  const reset=await submit(0,s)
  assert.equal(reset.phase,'choose')
  assert.ok(!reset.deck.length&&!reset.core&&!reset.presets.length&&!reset.pinned)
  assert.ok(reset.players.every(p=>p.growth.every(n=>n===0)))
  assert.ok(reset.players.every(p=>p.sect===null&&p.merit===0&&p.training.every(n=>n===0)))
  console.log(count+' 席 · 7 轮 · 21 地点 · 7 次黑市 · 结束及重开通过')
}
try {
  for(const n of [2,3,4]) await run(n)
} finally {server.close()}
// A wager and a cached card stay private until the retreat resolves.
function wager(collide) {
  const g=create('wager')
  const send=(p,d)=>act(g,p,{step:g.step,...d})
  for(const name of ['日','丐','峨','华'])join(g,name)
  const [sun,beggar,healer,sword]=g.players
  send(sun,{})
  g.players.forEach((p,i)=>send(p,{sect:[5,3,4,2][i]}))
  for(const p of g.players)send(p,{focus:0,training:0,op:'跳过',amount:0})
  const saved=beggar.stock[2].id
  for(const p of g.players)send(p,{ids:p.stock.slice(0,3).map(c=>c.id),cache:p===beggar?saved:null})
  assert.throws(()=>send(sun,{ids:[],spend:3}))
  send(sun,{ids:[sun.bag[1].id]})
  send(beggar,{ids:[beggar.bag[1].id]})
  send(healer,{ids:[healer.bag[1].id],partner:0})
  send(sword,{ids:sword.bag.slice(0,2).map(c=>c.id)})
  assert.equal(healer.merit,3)
  assert.equal(sword.blades,1)
  assert.throws(()=>send(sun,{leave:true,bet:3}))
  send(sun,{leave:true,bet:2})
  assert.equal(sun.silver,5)
  send(beggar,{leave:collide});send(healer,{leave:false});send(sword,{leave:false})
  assert.equal(sun.silver,collide?4:15)
  if(collide)assert.ok(beggar.stock.some(c=>c.id===saved))
}
wager(true);wager(false)
