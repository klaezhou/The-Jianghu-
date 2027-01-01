// Paired chase decisions. The same companions have already locked in each branch.
// Use the mean share of a random draw, not the result of one lucky distribution.
import {battle,options,lock,snapshot} from './arena.mjs'
import {schools,order,tricks,rewards} from './arena-content.mjs'
import {decide} from './arena-room.mjs'
import {fills,frees} from './arena-styles.mjs'
import assert from 'node:assert/strict'
function random(seed){
  return n=>{
    let x=seed=(seed+0x6d2b79f5)>>>0
    x=Math.imul(x^(x>>>15),x|1)
    x^=x+Math.imul(x^(x>>>7),x|61)
    return Math.floor(((x^(x>>>14))>>>0)*n/4294967296)
  }
}
function response(v){
  const covers=m=>v.missing.filter(k=>fills(m,k)||v.moves.some(x=>x.sealed&&x.slot===k&&frees(m,x.seat,0))).length
  return v.options.toSorted((a,b)=>covers(b)-covers(a)||Number(a.back)-Number(b.back)||Number(b.keep)-Number(a.keep))[0].id
}
function read(v){
  const solo=v.options.find(m=>m.both||m.id==='master4')
  if(v.foe==='kite'&&v.players.slice(1).some(p=>p.token||p.trap)&&v.players.length>2)return 'block'
  if(solo)return solo.id
  if(v.block||v.players[0].trap)return 'cut'
  if(v.foe==='kite'&&v.options.some(x=>x.id==='hook'))return 'hook'
  return 'leave'
}
function share(g,id){
 const copy=structuredClone(g)
 lock(copy,0,g.step,id)
 const count=id==='leave'?copy.players.length-copy.stayed.length:copy.stayed.length
 const group=copy.players.filter((_,i)=>copy.stayed.includes(i)===(id!=='leave'))
 assert.equal(count,group.length)
 return group.flatMap(p=>p.items).reduce((n,x)=>n+x.points,0)/count+copy.players[0].merit-g.players[0].merit
}
const offset=Number(process.argv[2]??0)
for(const size of [2,3,4]){
 let cases=0,passed=0,retreat=0,reading=0,overlap=0,back=0,skip=0,total=0
 const lateCuts=[0,0,0,0]
 for(let t=0;t<100;t++)for(const [s,school] of schools.entries())for(const [j,foe] of order.entries()){
   cases++
   const seed=1000003*(t+offset)+10271*s+7919*j+3571*size,roll=random(seed)
   const pool=schools.filter(x=>x!==school)
   const side=[school,...Array.from({length:size-1},()=>pool.splice(roll(pool.length),1)[0])]
   const traits=side.map(()=>t<20?[]:['path'+roll(2),...(t>=50?['master']:[])])
   const g=battle(side,roll(size),foe,traits)
   g.prizes=rewards(foe)
   for(const p of g.players)if(roll(4))p.hand.push(Object.keys(tricks)[roll(4)])
   for(const phase of ['open','answer','chase']){
     if(g.phase!==phase)continue
     const v=snapshot(g,0)
     const id=phase==='open'?v.options[t%2].id:phase==='answer'?response(v):read(v)
     for(let i=1;i<size;i++){
       const m=decide(g,i,'campaign',random((seed+i*53381+g.step*1381)>>>0))
       if(phase==='answer'){total++;if(m.startsWith('fill:'))back++;if(m==='hold')skip++}
       lock(g,i,g.step,m)
     }
     if(phase==='chase'){
       passed++
       retreat+=share(g,'leave')
       reading+=share(g,id)
     }
     lock(g,0,g.step,id)
     if(phase==='answer'&&g.phase==='end'&&g.fills.some((x,i)=>g.fills.slice(i+1).some(y=>x.slot===y.slot)))overlap++
     if(phase==='chase'&&foe==='kite')for(const i of g.cutters)lateCuts[i]++
   }
 }
 console.log({size,cases,passed,overlap,back,skip,total,lateCuts,retreat:+(retreat/passed).toFixed(3),reading:+(reading/passed).toFixed(3)})
}
