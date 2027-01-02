import test from 'node:test'
import {start,act} from './manual-game.mjs'
import assert from 'node:assert/strict'
import {initialRing,events,readChain,relocate,publishOptions,insights,passes,route} from './manual-rules.mjs'

function sample(patch={}) {
  return {ring:[...initialRing],treasures:{},lu:['裂石','劈浪','照影','归燕','听雨'],order:[0,1],
    players:[{name:'阿宁',skill:'归燕',draw:'穿云'},{name:'阿禾',skill:'拂柳',draw:'穿云'}],
    attendees:[0,1],duel:false,age:18,open:'踏雪',...patch}
}
const moves=r=>r.steps.map(s=>s.move)
test('灯影随页搬走，出手者会替换，旧记忆保持原样',()=>{
  const g=sample()
  assert.deepEqual(readChain(g).steps.map(s=>s.actor),[-2,-1,0])
  g.ring=relocate(g.ring,'归燕','惊鸿',3)
  assert.deepEqual(route(g.ring,'踏雪'),['踏雪','劈浪','落梅'])
  assert.deepEqual(route(g.ring,'惊鸿'),['惊鸿','照影','归燕'])
  Object.assign(g,{open:'惊鸿',attendees:[1],duel:true,age:36})
  assert.equal(readChain(g).steps.at(-1).actor,-1)
  g.treasures.归燕={name:'走马灯',owner:0,age:18}
  const result=readChain(g)
  assert.equal(result.steps.at(-1).actor,0)
  assert.equal(result.steps.at(-1).shadow,true)
  assert.equal(result.treasures.归燕.owner,-1)
  assert.equal(g.treasures.归燕.owner,0)
  assert.equal(passes(4,result.steps,[1]),false)
})
test('十二页不重不缺，搬回原处无选项；无人在场的事无法定位',()=>{
  const history=events('阿禾','买命钱').map(e=>({...e,attendees:e.id===2?[]:[0]}))
  for(const page of initialRing){
    const options=publishOptions(initialRing,history,page)
    for(const o of options){
      assert.equal(new Set(o.ring).size,12)
      assert.equal(route(o.ring,history[o.event].open)[o.slot-1],page)
      assert.notEqual(o.event,2)
      assert.notDeepEqual(o.ring,initialRing)
      assert.ok(o.changes.length)
    }
  }
})
test('钱可截断，弓取起手反侧，笔结算后再动',()=>{
  const g=sample({open:'飞花',treasures:{裂石:{name:'买命钱'}}})
  assert.deepEqual(moves(readChain(g,{coin:'花'})),['飞花','拂柳'])
  assert.deepEqual(moves(readChain(g,{coin:'字'})),['飞花','拂柳','裂石'])
  g.treasures={拂柳:{name:'无弦弓'}}
  assert.deepEqual(moves(readChain(g)),['飞花','拂柳','落梅'])
  g.treasures={裂石:{name:'春秋笔'}}
  const r=readChain(g)
  assert.deepEqual(moves(r),['飞花','拂柳','裂石'])
  assert.deepEqual(route(r.ring,'裂石'),['裂石','飞花','拂柳'])
})
test('绝活优先，随身优于陆遥拜师，独门替换先于宝物且可被忘却',()=>{
  const g=sample({open:'回风'})
  g.players[1].draw='听雨'
  assert.deepEqual(readChain(g).steps.map(x=>x.actor),[-2,0,1])
  g.players[0].secret={from:'听雨',to:'落梅',seen:false}
  g.players[0].usingSecret=true
  g.players[0].draw=null
  g.treasures={听雨:{name:'买命钱'}}
  const r=readChain(g,{coin:'花'})
  assert.equal(r.steps.at(-1).move,'落梅')
  assert.equal(r.seen[0],true)
  g.treasures.落梅={name:'忘川酒'}
  const next=readChain(g)
  assert.equal(next.seen[0],false)
  assert.equal(next.treasures.落梅,undefined)
  g.treasures.落梅={name:'走马灯',owner:-1,age:18}
  assert.equal(readChain(g).seen[0],false)
})
test('悟招只用亲历旧事与后来学的武功，不重写观察到的失败',()=>{
  const g=sample({open:'回风',age:21,attendees:[0]})
  g.players[0].draw=null
  g.lu.push('穿云')
  const r=readChain(g)
  assert.equal(passes(1,r.steps,[0]),false)
  const memory={...events('阿禾')[1],...r,attendees:[0],snapshot:g}
  const options=insights([memory],0,[{move:'落梅',age:24}],[])
  assert.ok(options.some(o=>o.from==='听雨'&&o.to==='落梅'))
  assert.equal(insights([memory],1,[{move:'落梅',age:24}],[]).length,0)
  assert.equal(insights([memory],0,[{move:'落梅',age:21}],[]).length,0)
  assert.equal(insights([memory],0,[{move:'落梅',age:24}],[1]).length,0)
  assert.equal(r.steps.at(-1).actor,-1)
})

test('第三手悟招保留当年同伴亲自用独门改变的第二手',()=>{
  const g=sample({open:'回风',age:21})
  g.players[1].secret={from:'穿云',to:'惊鸿',seen:false}
  g.players[1].usingSecret=true
  g.players[1].draw=null
  const r=readChain(g)
  assert.deepEqual(moves(r),['回风','惊鸿','照影'])
  const memory={...events('阿禾')[1],...r,attendees:[0,1],snapshot:g}
  const options=insights([memory],0,[{move:'落梅',age:24}],[])
  assert.ok(options.some(o=>o.from==='照影'&&o.to==='落梅'))
})

test('即便只有三张收藏，冒险仍允许放弃随机抽牌，改带独门',()=>{
  const g={players:[{name:'甲',school:'华山'},{name:'乙',school:'武当'}],step:0}
  start(g)
  for(const i of [0,1])act(g,i,{step:g.step,action:'pack',cards:[0,1,2]})
  for(const i of [0,1])act(g,i,{step:g.step,action:'go'})
  // A compact fixture independent of how many private books were self-taught.
  g.players[1].secret={event:0,from:'听雨',to:'照影',seen:true}
  for(const i of [0,1])act(g,i,{step:g.step,action:'next'})
  assert.equal(g.phase,'pack')
  assert.deepEqual(g.pending,[1])
  act(g,1,{step:g.step,action:'pack',secret:true})
  assert.equal(g.players[1].draw,null)
  assert.ok(g.players[1].usingSecret)
  assert.equal(g.phase,'road')
})
