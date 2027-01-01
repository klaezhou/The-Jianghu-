import assert from 'node:assert/strict'
import {server} from './server.mjs'
await new Promise(r=>server.listen(0,'127.0.0.1',r))
async function post(path,data){
  const r=await fetch('http://127.0.0.1:'+server.address().port+'/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
  return r.json()
}
try {
 for(const size of [2,3,4])for(let sect=0;sect<6;sect++)for(const lineage of [0,1]){
  const seat=await post('join',{name:'青竹',solo:true,size})
  let v=await post('state',seat)
  assert.equal(v.phase,'choose')
  assert.ok(v.solo && v.players.length===size && v.players.every(p=>p.sect===null))
  assert.ok((await post('join',{code:seat.code,name:'客人'})).error)
  let sites=0
  for(let k=0;k<220&&v.phase!=='end';k++){
    assert.ok(v.players[0].required&&!v.players[0].done)
    assert.ok(v.players.slice(1).every(p=>!('bag' in p||'choice' in p||'token' in p)))
    assert.notEqual(v.phase,'result')
    if(v.lastSite){sites++;assert.ok(['pack','market'].includes(v.phase)&&v.lastSite.lines.length&&v.lastSite.summary)}
    if(v.phase==='fight')assert.ok(v.bag.length||v.players[0].guard||v.players[0].blades)
    const ids=v.phase==='pack'?v.stock.filter(c=>c.lineName).slice(0,2).map(c=>c.id):v.phase==='fight'?v.bag.slice(0,1).map(c=>c.id):[]
    v=await post('act',{...seat,option:0,step:v.step,sect,lineage,focus:9,tactic:4,op:'跳过',amount:0,training:v.round===4?1:0,ids,leave:lineage===0})
    assert.ok(!v.error,v.error)
    if(k===0){assert.equal(new Set(v.players.map(p=>p.sect)).size,size);assert.equal(v.players[0].lineage,lineage)}
  }
  assert.equal(sites,21)
  assert.equal(v.points.length,size)
  v=await post('act',{...seat,step:v.step})
  assert.ok(v.phase==='choose'&&v.players.every(p=>p.sect===null)&&v.solo)
 }
 console.log('十二流派单人七轮、提前撤出、隐私和重开通过')
}finally{server.close()}
