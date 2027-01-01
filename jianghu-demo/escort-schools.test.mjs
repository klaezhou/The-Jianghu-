import assert from 'node:assert/strict'
import {schools,styles,cardFor,follow,canRob,moves,cards,handIds} from './escort-cards.mjs'
import {settle,companion} from './escort.mjs'
import {moveArt} from './arena-art.mjs'
import {escortRequest} from './escort-room.mjs'

assert.deepEqual(schools,['华山','武当','少林','峨眉','丐帮','日月'])
const g='guard',r='rob',c='counter'
const lines=[
 // For each route, a read that pays and a counterplay that denies it.
 ['heavy',[c],[12,12],[r,g],[0,0,24]],
 ['return',[g],[12,12],[c],[0,0]],
 ['rush',[r,g],[24,0,0],[c],[0,24]],
 ['flow',[g],[12,12],[c],[0,0]],
 ['redirect',[r],[24,0],[r,r,c],[0,0,0,24]],
 ['yin',[r],[12,12],[r,c],[0,0,24]],
 ['quake',[g],[24,0],[r],[0,24]],
 ['lotus',[c],[24,0],[g],[0,24]],
 ['staff',[c],[24,0],[r],[0,0]],
 ['ribbon',[c,g],[12,0,12],[g,c],[0,0,24]],
 ['bond',[r],[12,12],[r,c],[0,0,24]],
 ['echo',[g],[24,0],[g,c],[0,0,24]],
 ['net',[r],[24,0],[r,c],[0,0,24]],
 ['scavenge',[c],[24,0],[g],[0,24]],
 ['bowl',[r,c],[12,0,12],[r,c,c],[0,0,12,12]],
 ['moon',[c],[12,12],['return'],[0,24]],
 ['ambush',['heavy'],[12,12],[r],[0,24]],
 ['switch',[g],[24,0],['yin'],[0,24]]
]
const names=new Set()
for(const [index,[id,targets,expected,answer,counterplay]] of lines.entries()){
 const school=schools[Math.floor(index/3)],last=moves[index%3]
 const p={school,last,spent:false,total:0}
 assert.ok(styles[school])
 assert.equal(follow(p),id)
 assert.equal(follow({...p,spent:true}),false)
 assert.equal(handIds(p,true).includes(id),true)
 assert.ok(!handIds(p,false).includes(id))
 assert.equal(handIds(p,true).includes(r),last!==r)
 for(const k of [id,last]){
   const card=cardFor(p,k)
   names.add(card.name)
   assert.ok(moveArt(card.art).includes('<svg'))
 }
 assert.deepEqual(settle([id,...targets],24).awards,expected,id)
 assert.deepEqual(settle([id,...answer],24).awards,counterplay,id+' 对策')
 assert.ok(last!==r||cards[id].role!==r)
 for(const other of moves){
  const table=[p,{last:other,total:12,school:schools[(index+1)%6]}]
  for(const roll of [0,.15,.6,.99])assert.ok(handIds(p,true).includes(companion(table,0,1,()=>roll,true)))
 }
}
assert.equal(names.size,36)
assert.deepEqual(settle(['lotus',c,r],24).awards,[12,12,0])
assert.deepEqual(settle(['quake',g,c],24).awards,[12,12,0])
assert.deepEqual(settle(['echo',g,r],24).awards,[24,0,0])
assert.deepEqual(settle(['scavenge',c,g],24).awards,[12,0,12])
assert.deepEqual(settle(['rush',r,r,g],24).awards,[0,0,0,24])
assert.equal(canRob({last:'quake',resolved:'rob'}),false)
assert.equal(canRob({last:'rush',resolved:'counter'}),false)
assert.deepEqual(settle(['rush','flow','guard'],24).resolved,['rob','counter','guard'])
// A follow-up changing to robbery does not trigger a second change.
assert.deepEqual(settle(['quake','redirect'],24).resolved,['rob','guard'])
assert.deepEqual(settle(['bond','yin',r],24).awards,[0,12,12])
assert.deepEqual(settle([c,'bond','rush',r],24).awards,[8,8,8,0])
const join=b=>escortRequest('/escort/join',b)
const view=a=>escortRequest('/escort/state',a)
const act=(a,round,id)=>escortRequest('/escort/act',{...a,match:1,round,id})
assert.throws(()=>join({size:2,combo:true,school:'陌生派'}))
{
 const a=join({size:2,combo:true,school:'少林'})
 assert.throws(()=>join({code:a.code,school:'少林'}))
 const b=join({code:a.code,school:'日月'})
 act(a,0,g);act(b,0,g)
 assert.throws(()=>act(a,1,'heavy'))
 const before=view(b)
 act(a,1,'quake')
 const after=view(b)
 before.players[0].ready=true;before.rev++
 assert.deepEqual(after,before)
 act(b,1,g)
 assert.throws(()=>act(a,2,r))
 assert.equal(view(a).players[0].spent,true)
 act(a,2,c);act(b,2,r)
 act(a,3,'again');act(b,3,'again')
 assert.equal(view(a).players[0].school,'少林')
 assert.ok(canRob(view(a).players[0]))
}
for(const school of schools)for(const size of [2,3,4])for(const open of moves){
 const a=join({size,school,combo:true,solo:true})
 const v=act(a,0,open)
 assert.equal(new Set(v.players.map(p=>p.school)).size,size)
 const action=follow(v.players[0])
 const w=act(a,1,action)
 assert.equal(w.players[0].spent,true)
 assert.equal(act(a,2,g).phase,'end')
}
console.log('六派 36 招、18 条连招及反制、同时变招、跟分隔离与 54 局通过')

// Rotating the entire table must not affect reactions or the next-seat rule.
const keys=Object.keys(cards)
let tested=0
for(const n of [2,3,4]){
 for(let seed=0;seed<keys.length**n;seed++){
   const played=Array.from({length:n},(_,j)=>keys[Math.floor(seed/keys.length**j)%keys.length])
   const res=settle(played,12)
   const total=res.awards.reduce((x,y)=>x+y,0)
   assert.ok((total===0||total===12)&&res.awards.every(Number.isInteger))
   const rotated=settle([...played.slice(1),played[0]],12)
   assert.deepEqual(rotated.awards,[...res.awards.slice(1),res.awards[0]])
   assert.deepEqual(rotated.resolved,[...res.resolved.slice(1),res.resolved[0]])
   tested++
 }
}
console.log('含重复牌的结算压力测试 · '+tested+' 种出牌轮转座次，变招与分赏一致')
