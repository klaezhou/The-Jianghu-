import assert from 'node:assert/strict'
import {battle,lock,options} from './arena.mjs'
import {moveArt} from './arena-art.mjs'
const play=(g,...ids)=>ids.forEach((id,i)=>lock(g,i,g.step,id))
for(const key of ['mist','needles','hook','banner']){
 const g=battle(['华山','武当'])
 g.players[0].hand.push(key)
 assert.match(moveArt(key),/<svg/)
 if(key==='mist'){
  play(g,'fly','qi');play(g,'mist','hold')
  assert.ok(g.players[0].token&&options(g,0).some(x=>x.id==='return'))
 }else if(key==='needles'){
  g.foe='mirror'
  play(g,'fly','palm');play(g,'needles:1','fill:yin:break')
  assert.ok(g.moves.every(m=>!m.sealed))
 }else{
  play(g,'fly','qi');play(g,'return','hold')
  play(g,key,key==='hook'?'leave':'block')
  assert.equal(g.players[0].items.length,1)
 }
}
{
 const g=battle(['华山','武当'],0,'judge')
 g.reverse=true
 play(g,'fly','palm')
 assert.ok(g.moves[1].sealed&&!g.moves[0].sealed)
}
console.log('四张锦囊和逆序封招通过')
