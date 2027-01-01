import assert from 'node:assert/strict'
import {lineCards,lineages,basePower,resolveStyle,isArt} from './content.mjs'
import {create,join,act,view} from './game.mjs'
import {powerRange} from './decision.mjs'

assert.equal(lineages.length,12)
assert.equal(new Set(lineCards.map(c=>c.name)).size,24)
for(const [i,c] of lineCards.entries()){
  assert.equal(isArt(c),i%2===0)
  assert.equal(basePower(c),Number(c.text.match(/^＋(\d+)/)[1]))
}
function run(n,keys=['weapon'],peer=false,opts={}){
 const g=create('line')
 join(g,'甲');join(g,'乙')
 const [a,b]=g.players
 const send=(p,d)=>act(g,p,{step:g.step,...d})
 const sect=Math.floor(n/2)
 send(a,{})
 assert.throws(()=>send(a,{sect,lineage:2}))
 send(a,{sect,lineage:n%2});send(b,{sect:(sect+1)%6})
 const supply={op:'跳过',amount:0,focus:9,tactic:4,training:2}
 send(a,supply);send(b,supply)
 assert.equal(a.stock.length,6)
 const [art,scheme,weapon,secret,seal,trick]=a.stock
 assert.equal(weapon.key,'line'+2*n)
 assert.equal(trick.key,'line'+(2*n+1))
 const all={art,scheme,weapon,secret,seal,trick}
 send(a,{ids:[weapon,trick,art].map(c=>c.id),cache:sect===3?weapon.id:null})
 send(b,{ids:b.stock.slice(0,2).map(c=>c.id)})
 Object.assign(a,opts.initial)
 g.fight.enemy.need[0].value=opts.fail?99:0
 const ids=keys.map(k=>all[k].id)
 const mode={partner:sect===4?1:null,spend:opts.spend??0}
 const range=powerRange(view(g,a),ids,mode)
 send(a,{ids,...mode});send(b,{ids:peer?[b.bag[0].id]:[]})
 const actual=g.report.played[0].power
 assert.ok(range.min<=actual&&range.max>=actual,n+' preview '+actual)
 const leave=(x,y)=>{send(a,{leave:x});send(b,{leave:y})}
 return {g,a,b,leave,send,actual,all}
}
for(let n=0;n<12;n++){
 for(const keys of [['weapon'],['trick'],['weapon','trick']]){
  const {g,leave}=run(n,keys,true)
  leave(false,true)
  assert.equal(g.phase,'fight')
  assert.ok(Number.isFinite(g.report.totals[g.report.attr]))
 }
}
assert.equal(run(0,['trick']).a.guard,6)
assert.equal(run(0,['weapon'],false,{initial:{guard:3},spend:3}).actual,10)
assert.equal(run(1).a.guard,3)
assert.equal(run(1,['weapon'],true).a.guard,0)
{
 const {a,b}=run(1,['trick'],true,{initial:{guard:3},spend:3})
 assert.ok(a.bag[0].protected&&b.bag[0].protected)
}
{
 const {a,g,leave,send}=run(2,['trick'])
 assert.ok(a.charged)
 leave(false,true)
 const c=a.bag.find(c=>c.temporary)
 assert.equal(c.key,'line4')
 send(a,{ids:[c.id]})
 assert.equal(g.report.played[0].power,10)
 assert.ok(!a.charged)
}
assert.equal(run(3,['weapon'],false,{initial:{charged:true}}).a.silver,7)
{
 const {a,leave,send,g}=run(3,['trick'])
 leave(false,true);send(a,{ids:[]})
 assert.equal(g.report.played[0].power,6)
}
{
 const {a,g,leave,send,all}=run(4)
 assert.ok(a.bag.some(c=>c.key==='line8'&&c.temporary))
 leave(false,true);send(a,{ids:[all.trick.id]})
 assert.equal(g.report.played[0].power,8)
}
assert.equal(run(5,['trick']).a.blades,2)
{
 const {a,all}=run(5,['weapon','trick'],false,{initial:{blades:2},spend:2})
 assert.ok(a.stock.includes(all.trick))
}
{
 const {a,all,leave}=run(6,['weapon','trick'])
 assert.ok(a.stock.includes(all.weapon))
 leave(true,true)
 assert.ok(a.items.some(c=>c.type==='人脉'))
}
{
 const {a,g,leave,send}=run(7,['trick'])
 leave(false,true)
 const both=a.bag.filter(c=>c.temporary)
 assert.deepEqual(both.map(c=>c.key),['line14','scheme'])
 g.fight.enemy.need[0].value=0
 send(a,{ids:[both[0].id,a.bag.find(c=>!isArt(c)&&!c.temporary)?.id??both[1].id]})
 assert.ok(!a.stock.some(c=>c.temporary))
}
{
 const {a,b,leave}=run(8,['weapon','trick'],true)
 assert.ok([a,b].every(p=>p.bag.some(c=>c.key==='pair')))
 leave(false,false);assert.equal(a.silver,8);assert.equal(b.silver,7)
}
{
 const {a,b,actual}=run(9,['weapon','trick'])
 assert.equal(actual,10)
 assert.ok(a.bag.some(c=>c.key==='secret'&&c.temporary))
 assert.ok(b.bag.some(c=>c.key==='pair'))
 assert.equal(run(9,['weapon'],true).actual,3)
}
{
 const {a,leave,all}=run(10,['weapon','trick'])
 leave(true,false)
 assert.ok(a.items.some(c=>c.type==='人脉'))
 assert.ok(a.stock.includes(all.art))
}
{
 const {a,leave}=run(11,['weapon','trick'],true)
 assert.ok(a.bait)
 leave(false,false)
 assert.ok(a.contract)
 assert.ok(!run(11).a.bait)
}
const style=resolveStyle({sect:2,training:[1,0,0]},[{key:'art'}],{helpers:0,left:0,wave:1})
assert.deepEqual(style.additions,[['独孤',2]])
console.log('六派十二流的补给、出力、资源、撤退、双人配合与冲突结算通过')
