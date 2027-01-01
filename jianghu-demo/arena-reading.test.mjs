import assert from 'node:assert/strict'
import {battle,lock,snapshot} from './arena.mjs'
import {readSeat,previewAnswer} from './arena-reading.mjs'

const play=(g,...ids)=>ids.forEach((id,i)=>lock(g,i,g.step,id))
const view=(g,i=0)=>snapshot(g,i)
const hint=(g,id,i=0)=>{
  const v=view(g,i)
  return previewAnswer(v,v.options.find(x=>x.id===id))
}
{
 const g=battle(['华山','武当'])
 play(g,'fly','qi')
 const clue=readSeat(view(g),1)
 assert.match(clue,/气/)
 assert.match(hint(g,'return'),/独力.*1 声望/)
 assert.match(hint(g,'hold'),/击中/)
 assert.match(hint(g,'yin',1),/飞燕剑仍被封/)
 lock(g,1,g.step,'mirror:0')
 assert.equal(readSeat(view(g),1),clue)
 lock(g,0,g.step,'hold')
 assert.match(readSeat(view(g,1),0),/燕返/)
 assert.doesNotMatch(readSeat(view(g),1),/独追/)
}
{
 const g=battle(['少林','武当','丐帮','日月'])
 play(g,'staff','qi','guard','decoy')
 assert.match(hint(g,'reflect'),/独力/)
 assert.match(readSeat(view(g,1),0),/反震/)
 play(g,'hold','mirror:0','hold','hold')
 assert.match(readSeat(view(g,1),0),/反震/)
}
{
 const g=battle(['华山','武当','少林','峨眉'])
 play(g,'fly','qi','guard','guard')
 assert.match(hint(g,'mirror:0',1),/还缺破甲/)
 assert.match(hint(g,'mirror:0+palm:break',1),/独力/)
}
{
 const a=battle(['峨眉','武当']),b=structuredClone(a)
 for(const g of [a,b])play(g,'twin','qi')
 play(a,'fill:echo:hit','hold')
 play(b,'fill:ribbon:hit','hold')
 assert.equal(readSeat(view(a,1),0),readSeat(view(b,1),0))
 assert.doesNotMatch(readSeat(view(a,1),0),/回音|牵云绫/)
}
console.log('公开线索不受暗选与背面弃牌影响，补缺及独力救场预演通过')
