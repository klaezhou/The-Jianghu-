import assert from 'node:assert/strict'
import {battle,lock,options,snapshot} from './arena.mjs'
import {decide} from './arena-room.mjs'
import * as reading from './arena-reading.mjs'
const play=(g,...ids)=>ids.forEach((id,i)=>lock(g,i,g.step,id))
const duel=(foe='mirror',traits=[])=>battle(['华山','武当'],0,foe,[traits])
{
 const g=duel()
 play(g,'fly','yin')
 play(g,'tassel','fill:mirror:break')
 assert.match(g.turning,/华山.*武当.*破甲.*击中/)
 const line=g.history.at(-1).lines[1]
 assert.ok(!line.detail.includes(line.name))
 assert.deepEqual(line.art,[])
 assert.equal(snapshot(g,0).alternatives,undefined)
}
{
 const g=duel('mirror',['path1'])
 play(g,'heavy','qi')
 const list=options(g,0).filter(m=>m.id.startsWith('heavy:'))
 const hint=reading.actionText('tassel',list)
 assert.match(hint,/重剑.*破甲.*击中.*保留变招/)
 assert.ok(!hint.includes('剑影'))
 assert.match(reading.previewAnswer(snapshot(g,0),list[0]),/还缺击中/)
}
{
 const g=duel('kite')
 play(g,'fly','qi');play(g,'hold','mirror:1')
 const ids=options(g,0).map(x=>x.id)
 lock(g,0,g.step,'return')
 assert.ok(!('alternatives' in snapshot(g,1))||!snapshot(g,1).alternatives)
 lock(g,1,g.step,'cut')
 const v=snapshot(g,0),opp=snapshot(g,1)
 assert.ok(!v.caught)
 assert.deepEqual(v.alternatives.map(m=>m.id),ids.filter(id=>id!=='return'))
 assert.ok(!JSON.stringify(opp.alternatives).includes('燕返'))
 assert.match(v.alternatives.find(m=>m.id==='leave').text,/独得.*3 分/)
 assert.match(v.alternatives.find(m=>m.id==='block').text,/2 人.*2 件/)
 assert.match(v.alternatives.find(m=>m.id==='cut').text,/惊/)
 assert.deepEqual(g.players.map(p=>p.items.length),[0,0])
 assert.deepEqual(g.cutters,[0,1])
}
{
 const g=duel('judge')
 play(g,'fly','qi');play(g,'return+tassel','mirror:0');play(g,'leave','leave')
 assert.match(snapshot(g,0).alternatives.find(m=>m.id==='cut').text,/独得.*3 分/)
 assert.match(snapshot(g,0).alternatives.find(m=>m.id==='block').text,/缺.*斩/)
}
{
 const g=battle(['华山','武当','日月','丐帮'],0,'kite')
 play(g,'fly','qi','guard','stick')
 play(g,'hold','mirror:1+palm:guard','hold','hold')
 const actions=i=>Array.from({length:100},(_,k)=>{
   let draw=0
   return decide(g,i,'campaign',n=>Math.floor((draw++?k%10:Math.floor(k/10))*n/10))
 })
 for(const i of [2,3]){
  const a=actions(i)
  assert.ok(a.includes('leave')&&a.includes('block')&&a.some(id=>['cut','net'].includes(id)))
  const before=decide(g,i,'campaign',()=>0)
  const other=structuredClone(g)
  lock(other,0,other.step,'return')
  assert.equal(decide(other,i,'campaign',()=>0),before)
 }
}
{
 const g=battle(['华山','武当','日月','丐帮'],0,'judge')
 play(g,'fly','qi','guard','guard')
 play(g,'return+tassel','mirror:0+palm:break','hold','hold')
 play(g,'leave','cut','block','block')
 const notes=g.players.map((_,i)=>snapshot(g,i).shareNote)
 assert.equal(notes[0],'')
 assert.equal(notes.filter(s=>/3 人追成.*1 件.*没轮到/.test(s)).length,2)
 assert.match(snapshot(g,0).alternatives.find(m=>m.id==='block').text,/4 人共分 2 件物品和 6 银/)
}
console.log('撞救解释、重剑牌面、个人去留复盘、陪练席位与暗选隔离通过')
