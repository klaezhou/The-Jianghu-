import assert from 'node:assert/strict'
import {preview,lesson} from './guide.mjs'
import {create,join,act,view} from './game.mjs'
const p={sect:1,charged:false,training:[0,0,0]}
const hint=(keys,hold=false)=>preview(p,keys.map(key=>({key})),{hold,spend:0,partner:null},false,2)
assert.match(hint(['scheme','art']),/下波/)
assert.match(hint(['seal']),/蓄气/)
p.charged=true
assert.match(hint(['art']),/阳式/)
assert.match(hint(['art'],true),/阴式/)
assert.match(hint(['art','scheme']),/重新蓄气/)
for(let sect=0;sect<6;sect++)assert.ok(lesson({...p,sect,guard:0,blades:0}).length>12)
for(const tactic of [0,1,2]){
 const g=create('x')
 join(g,'甲');join(g,'乙')
 const [a,b]=g.players
 const go=(p,d)=>act(g,p,{step:g.step,...d})
 go(a,{});go(a,{sect:1});go(b,{sect:0})
 for(const q of g.players)go(q,{training:0,focus:0,op:'跳过',amount:0,tactic})
 const saved=a.stock[0].id
 go(a,{ids:[a.stock[5].id,saved]});go(b,{ids:[b.stock[0].id]})
 const peek=view(g,a).peek
 assert.equal(!!peek,tactic===0)
 assert.ok(!view(g,b).peek)
 go(a,{ids:[a.bag.find(c=>c.id!==saved).id]});go(b,{ids:[b.bag[0].id]})
 if(peek)assert.deepEqual(peek,g.fight.next)
 go(a,{leave:tactic===1});go(b,{leave:tactic===2})
 if(tactic===1)assert.ok(a.stock.some(c=>c.id===saved))
 if(tactic===2)assert.ok(a.bag.some(c=>c.key==='art'&&c.temporary))
}
console.log('六派指引、先后蓄气、探路保密、撤退保牌及独守通过')
