import assert from 'node:assert/strict'
import {battle,lock,options,kits,snapshot} from './arena.mjs'
import {schools,paths,master} from './arena-content.mjs'
const play=(g,...ids)=>{const step=g.step;ids.forEach((id,i)=>lock(g,i,step,id))}
const pair=(s,foe='judge',traits=[])=>battle([s,'武当'],0,foe,[traits,[]])
assert.equal(schools.length,6)
for(const s of schools){
 assert.equal(paths[s].length,2)
 const g=battle([s],0,'kite',[['master']])
 assert.equal(g.players[0].hand.length,5)
 assert.ok(g.players[0].hand.includes(master(s)))
}
{
 const g=pair('华山','mirror')
 play(g,'fly','palm')
 assert.deepEqual(g.missing,['break','hit'])
 assert.ok(g.moves.every(x=>x.sealed))
 play(g,'return','fill:mirror:break')
 assert.equal(g.phase,'chase')
}
{
 const g=pair('少林')
 play(g,'staff','qi')
 play(g,'reflect+lotus','hold')
 assert.equal(g.block,true)
 play(g,'cut','leave')
 assert.equal(g.players[0].score,4)
}
{
 const g=pair('峨眉','mirror')
 play(g,'lamp','qi')
 play(g,'ribbon:1+echo:hit','hold')
 assert.equal(g.phase,'chase')
 assert.equal(g.players[0].merit,1)
}
{
 const g=pair('丐帮')
 play(g,'stick','qi')
 play(g,'scavenge:hit+net','mirror:0')
 assert.ok(g.block)
}
{
 const g=pair('日月')
 play(g,'moon','qi')
 play(g,'switch:hit+ambush','hold')
 assert.ok(g.players[0].trap)
 play(g,'cut','leave')
 assert.equal(g.players[0].score,4)
}
{
 const g=pair('华山','kite')
 play(g,'fly','qi')
 play(g,'hold','mirror:1')
 play(g,'return','cut')
 assert.equal(g.players.flatMap(x=>x.items).length,0)
 assert.match(g.result,/争斩/)
}
{
 const g=pair('武当','kite',['master'])
 play(g,'qi','palm')
 play(g,'master1:0','hold')
 assert.ok(g.players[0].token)
 assert.equal(g.players[0].qi,false)
 assert.ok(!snapshot(g,1).players[0].hand)
}
console.log('三敌反制与六派基本连招通过')

// Regulated situations isolate each learned ability from the luck of the draw.
const can=(g,id)=>options(g,0).some(x=>x.id===id)
{
 const g=pair('华山','judge',['path0'])
 play(g,'fly','qi');play(g,'hold','yin')
 assert.ok(g.moves[0].sealed&&can(g,'return'))
}
{
 const g=pair('华山','judge',['path1'])
 play(g,'heavy','palm');play(g,'heavy:hit','hold')
 assert.ok(can(g,'return'))
}
{
 const g=pair('武当','judge',['path0'])
 play(g,'qi','palm');play(g,'yin','hold')
 assert.ok(g.block&&!g.players[0].qi)
}
{
 const g=pair('武当','judge',['path1'])
 play(g,'qi','yin');play(g,'mirror:1','hold')
 assert.ok(can(g,'yin'))
}
{
 const g=pair('少林','mirror',['path0'])
 play(g,'staff','yin');play(g,'reflect','hold')
 assert.equal(g.phase,'chase')
 assert.equal(g.players[0].silver,2)
}
{
 const g=pair('少林','judge',['path1'])
 play(g,'bell','yin');play(g,'lotus:1','hold')
 assert.deepEqual(g.players.map(p=>p.silver),[1,1])
 assert.ok(g.players[0].token)
}
{
 const g=pair('峨眉','judge',['path0'])
 play(g,'twin','qi');play(g,'echo:hit','hold')
 assert.ok(g.block&&g.moves[0].sealed)
}
{
 const g=pair('峨眉','mirror',['path1'])
 play(g,'lamp','qi');play(g,'ribbon:1','yin')
 assert.ok(g.moves.every(x=>!x.sealed))
}
{
 const g=pair('丐帮','judge',['path0','path1'])
 play(g,'stick','qi');play(g,'scavenge:hit','mirror:0')
 assert.ok(can(g,'net'))
 play(g,'leave','leave')
 assert.equal(g.players[0].score,1)
 assert.equal(g.players[0].silver,3)
}
{
 const g=pair('日月','kite',['path0'])
 play(g,'decoy','yin');play(g,'switch:break','hold')
 assert.equal(g.players[0].silver,2)
 play(g,'cut','leave')
 assert.deepEqual(g.players.map(p=>p.score),[6,3])
}
{
 const g=pair('日月','judge',['path1'])
 play(g,'moon','qi');play(g,'switch:hit+ambush','mirror:0')
 assert.ok(g.players[0].trap)
 assert.equal(g.players[0].silver,0)
}
{
 const g=pair('华山','mirror',['master'])
 play(g,'fly','yin');play(g,'master0:break','hold')
 assert.equal(g.phase,'chase')
 assert.ok(!g.moves[0].sealed&&g.moves[1].sealed)
}
{
 const g=battle(['少林','华山','武当','峨眉'],2,'mirror',[['master']])
 play(g,'staff','fly','qi','lamp')
 assert.ok(g.moves.every(m=>m.sealed))
 play(g,'master2','hold','fill:yin:guard','hold')
 assert.equal(g.phase,'chase')
 assert.ok(g.moves.every(m=>!m.sealed))
}
{
 const g=pair('峨眉','mirror',['master'])
 play(g,'twin','yin');play(g,'master3','hold')
 assert.ok(g.moves.every(m=>m.sealed))
 assert.equal(g.phase,'chase')
}
for(const [school,id] of [['丐帮','master4'],['日月','master5']]){
 const g=pair(school,'kite',['master'])
 play(g,kits[school][0],'qi');play(g,'fill:'+kits[school][1]+':break','hold')
 assert.ok(!g.players[0].token&&can(g,id))
 play(g,id,'leave')
 assert.equal(g.players[0].items[0].points,5)
}
console.log('十二流派与六张绝学结算通过')
