import assert from 'node:assert/strict'
import {battle,lock,options,snapshot} from './arena.mjs'
const deal=(n=2)=>battle(['华山','武当','少林','峨眉'].slice(0,n))
function play(g,...ids){
  const step=g.step
  ids.forEach((id,i)=>lock(g,i,step,id))
}
function open(){
  const g=deal()
  const step=g.step
  lock(g,0,step,'fly')
  const other=snapshot(g,1)
  assert.equal(other.players[0].ready,true)
  assert.ok(!JSON.stringify(other).includes('fly'))
  assert.throws(()=>lock(g,0,step,'heavy'))
  assert.throws(()=>lock(g,1,step,'fly'))
  lock(g,1,step,'qi')
  assert.throws(()=>lock(g,0,step,'return'))
  assert.equal(g.phase,'answer')
  assert.equal(g.moves[0].sealed,true)
  assert.deepEqual(g.missing,['hit'])
  return g
}
{
 const g=open()
 play(g,'return+tassel','mirror:0')
 assert.equal(g.block,true)
 assert.equal(g.players[1].silver,2)
 assert.deepEqual(g.players.map(p=>p.saved),[[],[]])
 assert.deepEqual(g.players.map(p=>p.merit),[0,0])
 assert.ok(!options(g,1).some(x=>x.id==='yin'))
 play(g,'cut','leave')
 assert.deepEqual(g.players.map(p=>p.score),[3,5])
 assert.equal(g.players[1].silver,4)
 assert.equal(g.phase,'end')
}
{
 const g=open()
 play(g,'return','hold')
 assert.deepEqual(g.players[0].saved,['飞燕剑'])
 assert.equal(g.players[0].merit,1)
 play(g,'leave','yin')
 assert.deepEqual(g.players.map(p=>p.score),[6,3])
 assert.equal(g.players[1].qi,false)
}
{
 const g=open()
 play(g,'hold','yin')
 assert.equal(g.moves[0].sealed,true)
 assert.deepEqual(g.missing,[])
 assert.throws(()=>lock(g,0,g.step,'return'))
 play(g,'cut','block')
 assert.equal(g.players.reduce((n,p)=>n+p.score,0),9)
}
{
 const g=open()
 play(g,'hold','mirror:0')
 assert.ok(options(g,0).some(m=>m.id==='return'))
 play(g,'leave','leave')
 assert.deepEqual(g.players.map(p=>p.silver),[1,3])
 assert.ok(g.players.every(p=>!p.items.length))
}
{
 const g=open()
 play(g,'hold','hold')
 assert.equal(g.phase,'end')
 assert.ok(g.players.every(p=>p.score===0))
}
{
 const g=deal(4)
 play(g,'fly','qi','guard','guard')
 assert.deepEqual(g.missing,['break','hit'])
 assert.throws(()=>lock(g,1,g.step,'mirror:0+palm:hit'))
 play(g,'hold','mirror:0+palm:break','hold','hold')
 assert.equal(g.players[1].silver,0)
 assert.equal(g.players[1].qi,false)
 play(g,'leave','leave','cut','block')
 assert.deepEqual(g.players.map(p=>p.silver),[1,1,2,2])
 assert.equal(g.players[2].items.length+g.players[3].items.length,2)
}
{
 const g=deal(3)
 play(g,'heavy','palm','guard')
 assert.ok(!options(g,1).some(m=>m.id.includes('+palm')))
 play(g,'save:return:1','hold','hold')
 play(g,'leave','leave','leave')
 assert.equal(g.players.flatMap(p=>p.items).length,1)
}
{
 const g=open()
 play(g,'return+tassel','hold')
 assert.ok(!g.block)
 play(g,'cut','leave')
 assert.equal(g.players[0].items.length,0)
}
{
 const g=deal(4)
 play(g,'fly','qi','hit','hit')
 assert.ok(options(g,1).some(m=>m.id==='mirror:1+palm:guard'))
 play(g,'hold','mirror:1+palm:guard','hold','hold')
 assert.equal(g.phase,'chase')
 assert.equal(g.players[1].merit,1)
 assert.deepEqual(g.history[1].lines[1].art,['mirror','palm'])
}
{
 const g=open()
 play(g,'save:heavy:0','hold')
 assert.deepEqual(g.history[1].lines[0].art,[])
}
console.log('同时暗选、两派连招、封招与补位、跨派救场、去留分配通过')

// Walk every legal two-player line. All hidden submissions must resolve in either
// order. The same physical card cannot reappear in the same encounter.
let leaves=0
function explore(g){
 if(g.phase==='end'){
   leaves++
   assert.ok(g.step<=4)
   assert.ok(g.players.every(p=>p.score>=0&&p.silver>=0))
   assert.ok(g.players.flatMap(p=>p.items).length<=2)
   return
 }
 const choices=g.players.map((p,i)=>{
   const moves=options(g,i)
   assert.ok(moves.length)
   assert.equal(moves.length,new Set(moves.map(m=>m.id)).size)
   for(const m of moves)assert.ok(m.cost.every(c=>p.hand.includes(c)))
   return moves
 })
 for(const a of choices[0])for(const b of choices[1]){
   const copy=structuredClone(g)
   lock(copy,1,g.step,b.id)
   lock(copy,0,g.step,a.id)
   explore(copy)
 }
}
for(const lead of [0,1])explore(battle(['华山','武当'],lead))
console.log('双人两种先手遍历完成，终局路径',leaves)
