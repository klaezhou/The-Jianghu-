import {create,act,join,view} from './game.mjs'
import assert from 'node:assert/strict'
function setup(sect,key,other='art'){
 const g=create('test')
 for(const n of ['甲','乙','丙','丁'])join(g,n)
 const play=(p,d)=>act(g,p,{step:g.step,...d})
 const [p,b]=g.players
 play(p,{})
 ;[sect,...[0,1,2,3,4,5].filter(x=>x!==sect)].slice(0,4).forEach((s,i)=>play(g.players[i],{sect:s}))
 for(const q of g.players)play(q,{op:'跳过',amount:0,focus:key==='purse'?8:6,training:2})
 for(const q of g.players){
  const c=q.stock.find(c=>c.key===(q===p?key:other))
  play(q,{ids:[c.id]})
 }
 g.fight.enemy.need[0].value=0
 function wave(){
  for(const q of g.players)play(q,{ids:q.bag.map(c=>c.id),partner:q.sect===4?1:null})
 }
 function exit(feint=false){
  play(p,{leave:false,feint})
  assert.equal(view(g,b).players[0].feint,undefined)
  for(const q of g.players.slice(1))play(q,{leave:q===b})
 }
 return {g,p,b,wave,exit}
}
const bluff=setup(5,'seal')
bluff.wave();bluff.exit(true)
assert.equal(bluff.b.items.length,0)
assert.equal(bluff.g.fight.items.length,1)
assert.equal(bluff.b.silver,6)
assert.ok(bluff.p.active)
const real=setup(5,'seal')
real.wave();real.exit()
assert.equal(real.b.items.length,1)
const boomerang=setup(2,'salvage')
boomerang.wave();boomerang.exit()
assert.equal(boomerang.p.bag[0].key,'salvage')
const monk=setup(0,'secret')
monk.p.guard=3
monk.g.fight.enemy.need[0].value=8.75
monk.g.fight.enemy.need[0].attr=1;monk.g.fight.enemy.pattern='静守'
monk.wave()
assert.equal(monk.p.guard,0)
assert.ok(monk.g.report.win)
const duo=create('duo')
for(const name of ['甲','乙'])join(duo,name)
const both=d=>duo.players.forEach((p,i)=>act(duo,p,{step:duo.step,...d(p,i)}))
act(duo,duo.players[0],{step:0})
both((p,i)=>({sect:i}))
both(()=>({focus:0,training:0,op:'跳过',amount:0}))
both(p=>({ids:[p.stock[0].id]}))
both(p=>({ids:[p.bag[0].id]}))
both(()=>({leave:true}))
assert.equal(duo.phase,'result')
assert.ok(duo.players.every(p=>p.silver===6&&!p.items.length))
const limit=create('limit')
for(const n of ['甲','乙','丙','丁'])join(limit,n)
assert.throws(()=>join(limit,'戊'),/满/)
console.log('护法、假退、回燕、双退及上限通过')
const guard=setup(0,'seal')
const spare=guard.p.stock.pop()
guard.p.bag.push(spare)
guard.g.fight.enemy.need[0].value=99
for(const q of guard.g.players)act(guard.g,q,{step:guard.g.step,ids:[q.bag[0].id]})
assert.ok(guard.p.stock.includes(spare))
const coin=setup(5,'secret')
for(const q of coin.g.players)act(coin.g,q,{step:coin.g.step,ids:q===coin.p?[q.bag[0].id]:[]})
assert.equal(coin.p.silver,8)
assert.equal(coin.g.fight.silver,0)
const pledge=setup(1,'purse')
pledge.wave();pledge.exit()
pledge.g.fight.enemy.need[0].value=0
for(const q of pledge.g.players.filter(q=>q.active))act(pledge.g,q,{step:pledge.g.step,ids:[]})
assert.ok(pledge.p.items.some(c=>c.type==='人脉'))
const bow=setup(2,'seal')
bow.wave()
assert.ok(bow.p.bag[0].temporary)
for(const q of bow.g.players)act(bow.g,q,{step:bow.g.step,leave:true})
assert.equal(bow.p.bag.length,0)
assert.ok(bow.p.stock.every(c=>!c.temporary))
for(let event=0;event<10;event++){
 const g=create('events')
 join(g,'杏');join(g,'枫')
 g.phase='event'
 for(const p of g.players){p.sect=g.players.indexOf(p);p.event=event;p.silver=10}
 const [a,b]=g.players
 assert.equal(view(g,b).players[0].event,undefined)
 if(event===0){
   a.silver=0
   assert.throws(()=>act(g,a,{step:g.step,option:1}),/现银不足/)
   assert.ok(!a.done)
 }
 act(g,a,{step:g.step,option:0})
 act(g,b,{step:g.step,option:1})
 assert.equal(g.phase,'eventResult')
 assert.ok(g.players.every(p=>p.silver>=0&&p.notice&&p.event===null))
}
console.log('战败保牌、截月刀、押镖、临时牌与十种奇遇通过')
