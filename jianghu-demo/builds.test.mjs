import assert from 'node:assert/strict'
import {links,matchLinks,forms,relics} from './builds.mjs'
import {create,join,act,view} from './game.mjs'
assert.equal(forms.length,6)
assert.equal(relics.length,6)
for(const [i,l] of links.entries()){
 assert.ok(matchLinks(l.previous,l.now).includes(i))
 assert.ok(!matchLinks([],[]).includes(i))
 if(l.previous.length)assert.ok(!matchLinks([],l.now).includes(i))
}
function table(sect=1){
 const g=create('duel')
 join(g,'甲');join(g,'乙')
 const [a,b]=g.players
 const send=(p,d)=>act(g,p,{step:g.step,...d})
 send(a,{});send(a,{sect});send(b,{sect:(sect+1)%6})
 g.round=1
 const supply={op:'跳过',amount:0,focus:0,tactic:0}
 assert.throws(()=>send(a,{...supply,form:3}))
 send(a,{...supply,form:0})
 assert.equal(view(g,b).players[0].mastered,0)
 send(b,{...supply,form:1})
 assert.equal(a.mastered,1)
 return {g,a,b,send}
}
const {g,a,b,send}=table()
a.items.push({type:'宝藏',id:'jade',name:'白玉令',points:4})
assert.throws(()=>send(b,{ids:[],relic:'jade'}))
send(a,{ids:a.stock.slice(0,2).map(c=>c.id),relic:'jade'})
assert.equal(view(g,b).players[0].relic,null)
send(b,{ids:[]})
assert.equal(view(g,b).players[0].relic,'白玉令')
const play=key=>{
 g.fight.enemy.need[0].value=0
 send(a,{ids:[a.bag.find(c=>c.key===key).id]});send(b,{ids:[]})
}
play('scheme')
send(a,{leave:false});send(b,{leave:false})
play('art')
assert.match(g.report.played[0].effect,/阴阳相生/)
assert.match(g.report.played[0].effect,/精进/)
send(a,{});send(b,{})
assert.throws(()=>send(a,{ids:[],relic:'jade'}))
assert.deepEqual(a.previous,[])
console.log('武功、联招、宝藏归属与跨场限制通过')

import {treasures} from './content.mjs'
import {buildBook,advice} from './build-ui.mjs'
assert.doesNotMatch(buildBook(),/undefined/)
function scene(s,relic,keys,form=3){
 const {g,a,b,send}=table(s)
 a.mastered=form
 if(relic)a.items.push({type:'宝藏',name:relic,id:'test',points:4})
 const ids=a.stock.filter(c=>keys.includes(c.key)).map(c=>c.id)
 assert.equal(ids.length,keys.length)
 send(a,{ids,relic:relic?'test':null});send(b,{ids:[]})
 const wave=(keys,win=true)=>{
   g.fight.enemy.need[0].value=win?0:99
   send(a,{ids:keys.map(k=>a.bag.find(c=>c.key===k).id)})
   if(b.active)send(b,{ids:[]})
   assert.equal(g.report.win,win)
 }
 const leave=(x=false,y=false)=>{send(a,{leave:x});send(b,{leave:y})}
 return {g,a,b,wave,leave}
}
{
 const {g,a,b}=scene(1,treasures[0],[])
 assert.ok(view(g,a).peek)
 assert.equal(view(g,b).peek,null)
}
{
 const {a,wave,leave}=scene(1,'龙纹印',[])
 wave([]);leave(false,true);assert.ok(a.contract)
 wave([]);assert.equal(a.items.filter(c=>c.type==='人脉').length>=1,true)
}
{
 const {a,wave,leave}=scene(0,'沉香匣',['open','scheme'],0)
 wave(['open']);leave();wave(['scheme'])
 assert.ok(a.stock.some(c=>c.key==='open'))
 assert.ok(!a.stock.some(c=>c.key==='scheme'))
}
{
 const {a,wave,leave}=scene(0,'玄铁剑',['art','seal','scheme'])
 assert.equal(a.bag.length,4)
 wave(['secret']);assert.ok(a.bag.find(c=>c.key==='art').protected)
 leave(true);assert.equal(a.stock.filter(c=>c.key==='art').length,1)
 assert.ok(!a.stock.some(c=>c.protected))
}
{
 const {a,wave}=scene(2,'金丝软甲',['art','scheme'])
 wave(['art'],false)
 assert.ok(a.stock.some(c=>c.key==='scheme'))
 assert.ok(!a.stock.some(c=>c.key==='art'))
 assert.equal(a.usedForms,0)
}
{
 const {g,b,wave,leave}=scene(2,'青铜鼎',[])
 b.relic='青铜鼎';g.fight.count=3
 for(let i=0;i<2;i++){
   wave([]);const n=g.fight.items.length;leave()
   assert.equal(g.fight.items.length,n+Number(i===0))
 }
}
for(let s=0;s<6;s++){
 const {a,g,wave}=scene(s,null,['art','secret','scheme'])
 const v=view(g,a)
 assert.ok(advice(v.players[0],v,[],null).includes(forms[s][0][0]))
 wave(['art','secret'])
 assert.equal(a.usedForms,3)
 for(const [name] of forms[s])assert.ok(g.report.played[0].effect.includes(name))
}
{
 const {a,g,wave,leave}=scene(1,null,['art','scheme'])
 wave(['scheme']);leave();wave(['art'])
 assert.ok(a.charged)
 assert.equal(a.stock.filter(c=>c.key==='secret').length,2)
 assert.equal(g.phase,'result')
}
console.log('六件宝藏、十二招精进、保护与战败、牌谱与临场提示通过')
for(const link of links){
 const {a,b,g,wave,leave}=scene(link.sect??1,null,[],0)
 g.fight.count=3
 const play=keys=>{
   a.bag=keys.map(key=>({id:key,name:key,key,type:'锦囊'}))
   wave(keys)
 }
 if(link.previous.length){play(link.previous);leave()}
 play(link.now)
 assert.ok(g.report.played[0].effect.includes(link.name),link.name)
 const stock=key=>a.stock.filter(c=>c.key===key).length
 const extra=key=>a.bag.some(c=>c.key===key&&c.temporary)
 switch(link.action){
   case 'guard':assert.equal(a.guard,6);break
   case 'stockSecret':assert.equal(stock('secret'),2);break
   case 'stockArt':assert.equal(stock('art'),2);break
   case 'stockSeal':assert.equal(stock('seal'),2);break
   case 'friend':assert.ok(a.items.some(c=>c.type==='人脉'));break
   case 'withdraw':leave(true);assert.equal(stock('scheme'),2);break
   case 'stockDart':assert.equal(stock('salvage'),1);break
   case 'relay':assert.ok(extra('pair')&&b.bag.some(c=>c.key==='pair'));break
   case 'art':assert.ok(extra('art'));break
   case 'intel':leave();assert.ok(view(g,a).peek);assert.equal(view(g,b).peek,null);break
   case 'pair':assert.ok(extra('pair'));break
   default:assert.fail(link.action)
 }
}
console.log('十一条联招实战结算通过')
