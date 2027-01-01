import assert from 'node:assert/strict'
import {create,join,act,view} from './game.mjs'
import {forecast,decision,spare} from './decision.mjs'
import {advanceTable} from './tempo.mjs'
function setup(sect=0){
  const g=create('test')
  join(g,'甲');join(g,'乙')
  const [a,b]=g.players
  const send=(p,d)=>act(g,p,{step:g.step,...d})
  send(a,{});send(a,{sect});send(b,{sect:sect===1?0:1})
  for(const p of [a,b])send(p,{op:'跳过',amount:0,training:0,focus:0})
  send(a,{ids:a.stock.slice(0,3).map(c=>c.id)});send(b,{ids:[]})
  g.fight.wave=2
  g.fight.enemy.need=[{attr:0,value:7}]
  g.fight.enemy.pattern='追击'
  return {g,a,b,send}
}
{
 const {g,a,b,send}=setup()
 const [x,y,z]=a.bag
 const v=view(g,a)
 const calc=forecast(v,[x.id],{})
 assert.equal(calc.margin,2) // 9 base + 4 palm + 3 Wudang empty vs 14
 assert.equal(calc.delta,3)
 assert.ok(decision(v,[x.id],{}).includes(y.name))
 send(b,{ids:[]})
 assert.deepEqual(forecast(view(g,a),[x.id],{}),calc)
 send(a,{ids:[x.id]})
 assert.equal(g.report.totals[0]-g.report.target,calc.margin)
 assert.ok(a.stock.includes(y)&&!a.stock.includes(z))
 assert.match(g.report.played[0].effect,/留一手/)
}
for(const n of [0,1,2]){
 const {g,a,b,send}=setup()
 g.fight.enemy.need[0].value=n===1?99:0
 const old=a.stock.length
 send(a,{ids:a.bag.slice(0,n).map(c=>c.id)});send(b,{ids:[]})
 assert.equal(a.stock.length,old)
}
{
 const {a,b,g}=setup()
 const [x,y,z]=a.bag
 x.temporary=true;y.protected=true
 assert.equal(spare(a.bag,null),z)
 assert.equal(spare(a.bag,z.id),undefined)
 advanceTable(g)
 assert.ok(b.done&&!a.done)
 a.bag=[];a.guard=3
 advanceTable(g)
 assert.ok(!a.done)
 a.guard=0;advanceTable(g)
 assert.equal(g.phase,'result')
}
for(const sect of [0,1,2,3,4,5])for(const pattern of ['追击','破绽','静守','背水','双煞','合围']){
 const {g,a,b,send}=setup(sect)
 g.fight.enemy.pattern=pattern
 const ids=[a.bag[0].id]
 const v=forecast(view(g,a),ids,{})
 send(a,{ids});send(b,{ids:[]})
 assert.equal(v.margin,g.report.totals[0]-g.report.target)
}
console.log('预览与六派实战一致，留一手、自动平招与可选资源检查通过')
