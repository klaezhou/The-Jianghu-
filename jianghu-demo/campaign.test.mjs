import assert from 'node:assert/strict'
import {arenaRequest as req} from './arena-room.mjs'
import {schools} from './arena-content.mjs'
const join=b=>req('/arena/join',b)
const read=a=>req('/arena/state',a)
const send=(a,v,id,data={})=>req('/arena/act',{...a,step:v.step,round:v.round,match:v.match,id,data})
const make=(n,solo,school)=>{
 const a=join({size:n,school,solo,scene:'campaign'})
 const seats=[a]
 if(!solo)for(let i=1;i<n;i++)seats.push(join({code:a.code,school:schools[(schools.indexOf(school)+i)%6]}))
 return seats
}
function choice(v){
 const c=v.campaign
 if(v.phase==='camp')return ['ready',{study:c.studies.at(-1)?.id,gear:'auto',op:v.round===1?'借款':'跳过',amount:v.round===1?3:0}]
 if(v.phase==='market')return ['buy',{ids:c.market.filter(x=>x.price<=c.silver).slice(-1).map(x=>x.id)}]
 if(v.phase==='event')return ['event',{option:c.silver>=c.event[6]?1:0}]
 if(v.phase==='end')return ['next']
 const opts=v.options
 if(v.phase==='open')return [opts.find(x=>x.slot===['hit','break','guard','hit'][v.me]).id]
 if(v.phase==='answer'){
   const slot=v.missing[v.me%v.missing.length]
   return [(opts.find(x=>x.back&&x.fill===slot&&x.cost[0]===c.gear)||opts.find(x=>x.fill===slot)).id]
 }
 return [v.me===0?'cut':'block']
}
for(const n of [2,3,4])for(const [j,s] of schools.entries()){
 const seats=make(n,j>0,s),initial=read(seats[0])
 assert.equal(initial.phase,'camp')
 assert.throws(()=>send(seats[0],initial,'ready',{study:'fake',op:'借款',amount:5}))
 assert.equal(read(seats[0]).campaign.debt,0)
 const count={camp:0,open:0,end:0,market:0,event:0}
 let v=initial
 for(let step=0;v.phase!=='crown';step++){
   assert.ok(step<100)
   if(v.phase in count)count[v.phase]++
   const c=v.campaign
   assert.equal(c.age,15+3*v.round)
   assert.equal(new Set(c.route.map(x=>x.site)).size,2)
   assert.equal(new Set(c.route.map(x=>x.foe)).size,2)
   if(v.phase==='open'){
     if(c.slot===0)assert.ok(v.hand.includes(c.gear))
     if(v.round===7&&c.slot===1)assert.equal(v.foe,'kite')
     assert.equal(v.reverse,v.round>=5&&c.slot===1)
   }
   if(v.phase==='market'){
     assert.equal(c.history.length,2*v.round)
     assert.equal(c.market.length,8)
     assert.equal(c.market.some(x=>x.type==='锦囊'),v.round<7)
     assert.throws(()=>send(seats[0],v,'buy',{ids:['nonexistent']}))
   }
   for(const [i,a] of seats.entries()){
     const cur=read(a)
     assert.equal(cur.step,v.step)
     assert.ok(!JSON.stringify(cur).includes(a.token))
     assert.ok(cur.players.every(p=>!('debt'in p||'hand'in p||'stock'in p||'choice'in p)))
     if(i>0&&step===0)assert.equal(cur.campaign.debt,0)
     send(a,cur,...choice(cur))
     assert.throws(()=>send(a,cur,...choice(cur)))
   }
   v=read(seats[0])
 }
 assert.deepEqual(count,{camp:7,open:14,end:14,market:7,event:7})
 assert.equal(v.campaign.points.length,n)
 for(const row of v.campaign.points)assert.equal(row.total,row.friends+row.loot+row.love+row.extra-row.debt)
 assert.equal(v.campaign.learned.length,3)
 assert.equal(v.campaign.history.length,14)
 for(const seat of seats)send(seat,v,'again')
 const reset=read(seats[0])
 assert.equal(reset.campaign.silver,5)
 assert.equal(reset.campaign.history.length,0)
 assert.throws(()=>send(seats[0],initial,...choice(initial)))
}
console.log('七轮十四战、六派 18 局、暗选库存、黑市、奇遇、终局与重开通过')
