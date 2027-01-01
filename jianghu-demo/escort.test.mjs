import assert from 'node:assert/strict'
import {settle,stakes,companion} from './escort.mjs'

const cards=['guard','rob','counter']
assert.deepEqual(stakes,[12,24,12])
const check=(moves,amounts)=>assert.deepEqual(settle(moves,24).awards,amounts)
check(['guard','guard','guard'],[8,8,8])
check(['guard','rob','counter'],[0,0,24])
check(['rob','guard','rob'],[0,24,0])
check(['rob','counter','rob','counter'],[0,12,0,12])
check(['guard','rob','guard'],[0,24,0])
check(['counter','guard','counter'],[0,24,0])
check(['counter','counter'],[0,0])
check(['rob','rob'],[0,0])
let tested=0
for(const n of [2,3,4])for(let seed=0;seed<3**n;seed++){
 const moves=Array.from({length:n},(_,i)=>cards[Math.floor(seed/3**i)%3])
 const r=moves.filter(k=>k==='rob').length
 const c=moves.filter(k=>k==='counter').length
 for(const amount of new Set(stakes)){
  const {awards,reason}=settle(moves,amount)
  assert.ok(reason)
  const total=awards.reduce((a,b)=>a+b)
  assert.equal(total,(r===n||c===n)?0:amount)
  for(const [i,k] of moves.entries()){
   const paid=k==='counter'?r>0:k==='rob'?r===1&&!c:!r||r>1&&!c
   assert.equal(awards[i]>0,paid)
   assert.equal(awards[i],awards[moves.indexOf(k)])
   assert.ok(Number.isInteger(awards[i]))
   const seats=moves.map(last=>({last,total:0}))
   for(const roll of [0,.27,.6,.999]){
    const choice=companion(seats,i,1,()=>roll)
    assert.ok(cards.includes(choice))
    if(k==='rob')assert.notEqual(choice,'rob')
    if(!seats.some((p,j)=>j!==i&&p.last!=='rob'))assert.notEqual(choice,'counter')
   }
  }
  tested++
 }
}
console.log('夺镖 · '+tested+' 种分赏、禁抢与陪练合法性通过')
// Follow-ups keep the three original intentions and only change who shares.
check(['heavy','counter','guard'],[12,12,0])
check(['heavy','rob','guard'],[0,0,24])
check(['return','guard','guard'],[8,8,8])
check(['return','counter','counter'],[0,0,0])
check(['yin','rob','guard'],[12,12,0])
check(['yin','rob','counter'],[0,0,24])
check(['yin','heavy','return'],[0,12,12])
for(const n of [2,3,4])for(let seed=0;seed<6**n;seed++){
 const keys=[...cards,'heavy','return','yin']
 const out=settle(Array.from({length:n},(_,i)=>keys[Math.floor(seed/6**i)%6]),12)
 const sum=out.awards.reduce((a,b)=>a+b)
 assert.ok(sum===0||sum===12)
 assert.ok(out.awards.every(Number.isInteger))
}
console.log('夺镖 · 1,548 种含连招的牌组通过')
