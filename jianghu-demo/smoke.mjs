import assert from 'node:assert/strict'
import {server} from './server.mjs'
import {create,act,join} from './game.mjs'

function battle(choices) {
  const g=create('test')
  for(const name of ['甲','乙','丙','丁'])join(g,name)
  const players=g.players
  act(g,players[0],{step:g.step})
  players.forEach((p,i)=>act(g,p,{step:g.step,hero:i}))
  for(const p of players)act(g,p,{step:g.step,sect:0,types:[0],op:'跳过',amount:0})
  for(const p of players)act(g,p,{step:g.step,ids:[]})
  g.fight.enemy.need=[{attr:0,value:0}]
  for(const p of players)act(g,p,{step:g.step,ids:[]})
  assert.equal(g.phase,'retreat')
  g.fight.items.push({name:'测试宝藏',type:'宝藏',points:4})
  for(const [i,p] of players.entries())act(g,p,{step:g.step,leave:choices.includes(i)})
  return g
}
const solo=battle([0])
assert.equal(solo.players[0].silver,10)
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
      assert.ok(v.players.every(p=>!('token' in p || 'choice' in p || 'stock' in p)))
      if(!v.players[i].required)continue
      const d={}
      if(s.phase==='choose') d.hero=i
      if(s.phase==='supply') Object.assign(d,{sect:i,types:[0,1],op:'借款',amount:v.debt<10?1:0})
      if(s.phase==='pack') d.ids=v.stock.slice(0,3).map(c=>c.id)
      if(s.phase==='fight') d.ids=v.bag.slice(0,2).map(c=>c.id)
      if(s.phase==='retreat') d.leave=i===0
      if(s.phase==='market') d.ids=v.players[i].silver>=2?[v.market.at(-1).id]:[]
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
  assert.equal(market,7)
  assert.equal(rounds,7)
  assert.equal(sites,42)
  assert.ok(s.points.every((p,i)=>i===0||p.total<=s.points[i-1].total))
  assert.equal((await submit(0,s)).phase,'choose')
  console.log(count+' 席 · 7 轮 · 42 地点 · 7 次黑市 · 结束及重开通过')
}
try {
  for(const n of [4,5,6]) await run(n)
} finally {server.close()}
