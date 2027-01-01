import assert from 'node:assert/strict'
import {resolveStyle,paths,exitGift} from './content.mjs'
const player=(sect,i,n=1)=>({sect,training:[0,1,2].map(j=>i===j?n:0),guard:0,blades:0,charged:true})
const cases=[
 [['scheme'],{},[],{spend:3}],
 [[],{},['art'],{hold:true}],
 [['art'],{},[],{spend:1}],
 [['scheme'],{left:1},['art'],{helpers:0}],
 [['art'],{partnerPlayed:true},['scheme'],{partner:1,partnerPlayed:false}],
 [['art'],{helpers:0},['scheme'],{helpers:2}]
]
for(let s=0;s<6;s++){
 assert.equal(paths[s].length,3)
 for(let i=0;i<2;i++){
  const keys=cases[s][i*2],ctx=cases[s][i*2+1]
  const run=n=>resolveStyle(player(s,i,n),keys.map(key=>({key})),{wave:1,left:0,helpers:1,...ctx})
  for(const n of [1,2]){
   assert.equal(run(n).power-run(0).power,2*n)
   assert.ok(run(n).effect)
  }
 }
 const context=[{stay:true,leaving:1},{leave:true,leaving:2},{stay:true,leaving:1},{leave:true,leaving:2},{stay:true,leaving:0},{leave:true,leaving:1,remaining:1}][s]
 assert.equal(exitGift(player(s,2,2),context),2)
 assert.equal(exitGift(player(s,2),{}),0)
}
console.log('十八路两重效果通过')
import {act,join,create,view} from './game.mjs'
const g=create('test')
for(const name of ['甲','乙','丙','丁'])join(g,name)
const [a,b]=g.players
const send=(p,d)=>act(g,p,{step:g.step,...d})
send(a,{})
g.players.forEach((p,i)=>send(p,{sect:[2,1,0,3][i]}))
const supply={op:'跳过',amount:0,focus:0,training:0}
assert.throws(()=>send(a,{...supply,training:3}))
send(a,supply)
assert.deepEqual(view(g,b).players[0].training,[0,0,0])
for(const p of g.players.slice(1))send(p,supply)
assert.deepEqual(a.training,[1,0,0])
a.training[0]=2
const id=a.stock[0].id
for(const p of g.players)send(p,{ids:p.stock.slice(0,2).map(c=>c.id)})
for(const p of g.players)send(p,{ids:[p.bag[0].id]})
assert.ok(a.recovered)
assert.equal(a.stock.filter(c=>c.id===id).length,1)
assert.ok(!a.bag.some(c=>c.id===id))
assert.match(g.report.played[0].effect,/回收/)
console.log('修习隔离、回收与战报通过')
