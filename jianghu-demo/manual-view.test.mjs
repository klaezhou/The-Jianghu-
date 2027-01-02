import test from 'node:test'
import assert from 'node:assert/strict'
import {game,book,home,entry} from './manual-view.mjs'
const sample={me:0,players:[{name:'阿宁',school:'华山',skill:'归燕'},{name:'<友>',school:'武当',skill:'拂柳'}],
event:{id:0,open:'踏雪',title:'渡船断缆',goal:'接住缆绳',path:['踏雪','劈浪','归燕'],reward:'走马灯'},
phase:'road',round:0,age:18,stage:0,pending:[0,1],teacher:'劈浪',lu:['裂石'],history:[],duels:[],score:[0,0],collection:['听雨','穿云','落梅'],draw:'穿云',options:[],ring:'踏雪 劈浪 归燕 落梅 飞花 拂柳 裂石 回风 穿云 听雨 惊鸿 照影'.split(' '),treasures:{},log:[]}
test('入口提供三种方式，选派避开已占席位',()=>{
  assert.match(home(),/单人/);assert.match(home(),/创建房间/);assert.match(home(),/加入房间/)
  assert.match(entry('join','121212',['华山']),/已选/)
})
test('路上能看清自己带了什么，锁定后不能再次拜师',()=>{
  const html=game(sample,{})
  assert.match(html,/data-act="stay"/);assert.match(html,/穿云/);assert.doesNotMatch(html,/<友>/)
  assert.doesNotMatch(game({...sample,pending:[1]},{}),/data-act="stay"/)
  assert.match(book(sample),/归燕/)
})
test('只在确认移页前展示旧事变化',()=>{
  const v={...sample,phase:'study',players:[{...sample.players[0],learned:'听雨'},sample.players[1]],options:[{title:'渡船断缆',slot:3,event:0,ring:sample.ring,changes:[{title:'借面赴死',before:['照影','踏雪','劈浪'],after:['照影','听雨','踏雪']}]}]}
  assert.match(game(v,{publish:0}),/借面赴死/)
  assert.doesNotMatch(game(v,{}),/data-act="publish"/)
})
test('已拜师或未获邀不能抢招，在场绝活压过随身牌',()=>{
 const absent={...sample,pending:[1],players:[{...sample.players[0],learned:'回风'}, sample.players[1]]}
 assert.doesNotMatch(game(absent,{}),/你能接/)
 const duel={...sample,phase:'duel',champion:1,draw:'归燕',pending:[1]}
 assert.doesNotMatch(game(duel,{}),/你能接/)
 const carried={...sample,me:1,draw:'归燕'}
 assert.doesNotMatch(game(carried,{}),/你能接/)
})
test('拜师前提示来自实际旧事的破招，挪页预览点明随页改变的宝物',()=>{
 const v={...sample,teacher:'落梅',opportunities:[{title:'夜盗金铃',from:'照影',to:'落梅'}]}
 assert.match(game(v,{}),/见照影.*出落梅/)
 const study={...sample,phase:'study',players:[{...sample.players[0],learned:'归燕'},sample.players[1]],
 treasures:{归燕:{name:'走马灯',owner:0,age:18}},
 options:[{title:'夜盗金铃',event:2,slot:3,changes:[{title:'夜盗金铃',before:['惊鸿','照影','踏雪'],after:['惊鸿','照影','归燕']}]}]}
 assert.match(game(study,{publish:0}),/18 岁的阿宁/)
})
test('论剑时能看到陆遥哪年学过收招，提示旧影的身份',()=>{
 const r={...sample.event,age:36,duel:true,success:false,attendees:[1],notes:[],steps:[
  {move:'踏雪',actor:-1,reason:'陆遥起手'},
  {move:'劈浪',actor:-1,reason:'陆遥沿途所学'},
  {move:'归燕',actor:-1,reason:'走马灯 · 18岁旧影',shadow:true}
 ]}
 const v={...sample,phase:'report',age:36,history:[{...sample.event,age:18,luLearned:'劈浪'}],last:r}
 assert.match(game(v,{}),/18 岁学于渡船断缆/)
 assert.match(game(v,{}),/18岁旧影/)
})
