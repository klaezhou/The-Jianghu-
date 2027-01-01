import assert from 'node:assert/strict'
import {arenaRequest} from './arena-room.mjs'
import {battle,lock} from './arena.mjs'
import {tales,bounty} from './campaign-tales.mjs'
import {sites} from './content.mjs'
const seat=arenaRequest('/arena/join',{school:'华山',scene:'campaign',quick:true,size:2,solo:true})
const opening=arenaRequest('/arena/state',seat)
assert.equal(opening.phase,'open')
assert.deepEqual(opening.campaign.learned,['mist'])
assert.equal(opening.campaign.silver,5)
assert.ok(!opening.selected)
assert.ok(opening.campaign.route.every(x=>!x.bounty))
const play=(g,...ids)=>ids.forEach((id,i)=>lock(g,i,g.step,id))
assert.ok(sites.every(([s])=>tales[s].text))
const g=battle(['华山','武当'])
play(g,'fly','qi')
assert.ok(!g.turning)
play(g,'hold','mirror:0')
assert.match(g.turning,/武当.*华山.*飞燕剑/)
play(g,'return','leave')
assert.deepEqual(bounty(g,'华山栈道'),[0])
assert.deepEqual(bounty(g,'峨眉竹海'),[1])
assert.deepEqual(bounty(g,'少林后山'),[0])
assert.deepEqual(bounty(g,'武当金顶'),[1])
assert.deepEqual(bounty(g,'洛阳镖局'),[])
assert.deepEqual(bounty(g,'黑木崖'),[0])
{
 const a=battle(['华山','武当'])
 play(a,'fly','qi');play(a,'hold','yin')
 assert.match(a.turning,/两仪剑.*飞燕剑仍被封/)
 play(a,'leave','leave')
 assert.deepEqual(bounty(a,'洛阳镖局'),[0,1])
}
{
 const a=battle(['日月','武当'],0,'kite')
 play(a,'moon','qi');play(a,'hold','mirror:1');play(a,'ambush','cut')
 assert.match(a.finale,/日月.*武当.*出斩/)
 assert.deepEqual(bounty(a,'黑木崖'),[])
}
console.log('快速入门、公开招式复盘和六地彩头通过')
