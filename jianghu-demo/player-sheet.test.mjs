import assert from 'node:assert/strict'
import {act,create,join,view} from './game.mjs'
import {baseStats,stats} from './content.mjs'
import {sheetModel,personalTotal} from './player-sheet.mjs'

for(let s=0;s<6;s++){
 const g=create('sheet')
 join(g,'阿青');join(g,'小乙')
 const [a,b]=g.players
 const send=(p,d)=>act(g,p,{step:g.step,...d})
 send(a,{});send(a,{sect:s,lineage:1});send(b,{sect:(s+1)%6})
 for(const p of g.players)send(p,{op:'跳过',amount:0,training:0,focus:0})
 const v=view(g,a)
 const m=sheetModel(v)
 assert.equal(m.values[s%3],5)
 assert.equal(m.values.reduce((x,y)=>x+y),13)
 assert.deepEqual(v.base,m.values.map((n,i)=>n+baseStats(b.sect)[i]))
 assert.equal(m.focus,g.fight.enemy.need[0].attr)
 assert.equal(m.label,'本波')
 send(a,{ids:[a.stock[0].id]});send(b,{ids:[b.stock[0].id]})
 const battle=view(g,a)
 assert.match(personalTotal(battle,[a.bag[0].id],{spend:0}),new RegExp(stats[m.focus]+' '+m.values[m.focus]))
 g.fight.enemy.need[0].value=0
 send(a,{ids:[a.bag[0].id]});send(b,{ids:[b.bag[0].id]})
 const retreat=sheetModel(view(g,a))
 assert.equal(retreat.label,'下波')
 assert.equal(retreat.focus,g.fight.next.need[0].attr)
 send(a,{leave:true});send(b,{leave:false})
 assert.equal(sheetModel(view(g,a)).focus,null)
 assert.equal(sheetModel(view(g,a)).resource.includes('已蓄气'),false)
 assert.equal(sheetModel(view(g,b)).focus,retreat.focus)
}
console.log('六派个人基础值、个人出力、去留预告与撤出状态通过')
