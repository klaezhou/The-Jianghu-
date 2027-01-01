import assert from 'node:assert/strict'
import {act,create,join,view} from './game.mjs'
import {signatures} from './content.mjs'
function duel(sect,focus=0){
 const g=create('test')
 join(g,'甲');join(g,'乙')
 const [a,b]=g.players
 const send=(p,d)=>act(g,p,{...d,step:g.step})
 send(a,{});send(a,{sect});send(b,{sect:sect===0?3:0})
 const pick={training:2,focus,tactic:3,op:'跳过',amount:0}
 assert.throws(()=>send(a,{...pick,tactic:5}))
 send(a,pick);send(b,pick)
 assert.equal(a.stock.length,6)
 assert.equal(a.stock[5].name,signatures[sect][0])
 for(const p of [a,b])send(p,{ids:[0,2,5].map(i=>p.stock[i].id)})
 g.fight.enemy.need[0].value=0
 const play=(x=[2],y=[],partner=null)=>{
   send(a,{ids:x.map(i=>a.bag[i].id),partner})
   assert.ok(!JSON.stringify(view(g,b)).includes(a.bag[2].id))
   send(b,{ids:y.map(i=>b.bag[i].id)})
 }
 const retreat=(x,y)=>{send(a,{leave:x});send(b,{leave:y})}
 return {g,a,b,play,retreat,send}
}
{
 const {a,b,g,play}=duel(0)
 a.guard=3;g.fight.enemy.need[0].value=99
 play();assert.equal(a.guard,0);assert.equal(a.stock.length,5);assert.equal(b.stock.length,6)
}
for(const helper of [false,true]){
 const {g,play}=duel(1)
 play([2],helper?[0]:[])
 assert.equal(g.report.played[0].power,helper?5:1)
}
{
 const {a,play}=duel(2)
 play([0,2]);assert.equal(a.blades,1);assert.ok(a.bag.some(c=>c.temporary&&c.key==='art'))
}
{
 const {a,play,retreat}=duel(3)
 play();retreat(false,true);assert.ok(a.bag.some(c=>c.temporary&&c.key==='art'))
}
for(const leave of [true,false]){
 const {a,b,play,retreat}=duel(4)
 play([2],[],1);retreat(leave,!leave)
 assert.ok((leave?b:a).bag.some(c=>c.temporary&&c.key==='secret'))
 assert.ok((leave?a:b).stock.some(c=>c.key==='art'))
}
for(const leave of [true,false]){
 const {a,b,play,retreat}=duel(5)
 play();retreat(leave,true)
 assert.equal(a.silver,leave?6:7)
 assert.equal(b.silver,6)
}
{
 const {a,play}=duel(1)
 play([1]);assert.ok(a.bag.some(c=>c.temporary&&c.key==='late'))
}
{
 const {a,b,play}=duel(2,2)
 play([1],[0]);for(const p of [a,b])assert.ok(p.bag.some(c=>c.temporary&&c.key==='salvage'))
}
console.log('六派招牌锦囊、双向同渡、截银、独自开路与双人配合通过')
{
 const {g,a,b,send}=duel(5)
 a.bag.push(a.stock.splice(a.stock.findIndex(c=>c.key==='seal'),1)[0])
 send(a,{ids:a.bag.slice(-2).map(c=>c.id)});send(b,{ids:[]})
 send(a,{leave:false,feint:true});send(b,{leave:true})
 assert.equal(g.fight.silver,2)
 assert.equal(a.silver,5)
 assert.equal(b.silver,5)
 assert.equal(b.items.length,0)
}
{
 const {a,b,play,retreat,send,g}=duel(1,1)
 play([0]);retreat(false,true)
 g.fight.enemy.need[0].value=0
 const n=g.pool.length
 send(a,{ids:[a.bag.find(c=>c.key==='late').id]})
 assert.equal(g.pool.length,n-1)
 assert.ok(!b.active)
}
console.log('假退先于截银、追风索接镖兑现通过')
{
 const {g,a,b,send}=duel(1)
 const extra={...b.bag[0],id:'extra'}
 b.bag.push(extra)
 send(a,{ids:[a.bag[2].id]});send(b,{ids:[b.bag[0].id,extra.id],spend:0})
 assert.equal(g.report.played[0].power,9)
}
{
 const {g,a,b,play}=duel(0)
 g.fight.enemy.need[0].value=99
 play([0,2])
 assert.equal(a.guard,3)
 assert.equal(b.stock.length,3)
}
{
 const {a,b,play}=duel(1,2)
 play([1],[1])
 for(const p of [a,b])assert.equal(p.bag.filter(c=>c.key==='salvage').length,1)
}
{
 const {a,b,play,retreat}=duel(4)
 play([2],[],1);retreat(false,false)
 for(const p of [a,b])assert.ok(!p.bag.some(c=>c.temporary))
}
console.log('借力上限、新护体不可预支、双针去重、同渡落空通过')
