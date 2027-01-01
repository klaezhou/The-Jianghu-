import assert from 'node:assert/strict'
import {arenaRequest} from './arena-room.mjs'

const foes=['judge','mirror','kite']
const read=seat=>arenaRequest('/arena/state',seat)
const act=(seat,v,id)=>arenaRequest('/arena/act',{...seat,match:v.match,round:v.round,step:v.step,id})
const unique=xs=>assert.equal(new Set(xs).size,xs.length,JSON.stringify(xs))

function inspect(v,seat,size,school,round){
  assert.equal(v.scene,'tour')
  assert.equal(v.round,round)
  assert.equal(v.foe,foes[round-1])
  assert.equal(v.players.length,size)
  assert.equal(v.players[v.me].school,school)
  assert.ok(!JSON.stringify(v).includes(seat.token))
  for(const p of v.players){
    assert.ok(!('hand' in p||'choice' in p||'selected' in p||'options' in p))
    // The public 变招 marker is a boolean, never a seat credential.
    assert.notEqual(typeof p.token,'string')
  }
  unique(v.hand)
  unique(v.options.map(m=>m.id))
  for(const m of v.options){
    unique(m.cost)
    for(const key of m.cost)assert.ok(v.hand.includes(key),m.id+' 缺少 '+key)
  }
}

function play(school,size,path,pass){
  const seat=arenaRequest('/arena/join',{solo:true,scene:'tour',school,size})
  assert.throws(()=>read({...seat,token:'wrong'}))
  let v=read(seat)
  const totals=Array.from({length:size},()=>({score:0,silver:0}))
  for(let round=1;round<=3;round++){
    assert.equal(v.phase,'open')
    assert.equal(v.step,1)
    inspect(v,seat,size,school,round)
    while(v.phase!=='end'){
      const next={open:['answer','chase'],answer:['chase','end'],chase:['end']}[v.phase]
      assert.ok(next&&v.options.length)
      const prev=v
      const preferred=v.options.filter(m=>v.phase==='open'?m.cost.length:
        v.phase==='answer'?!m.back&&m.id!=='hold':m.both)
      const pool=pass===0&&preferred.length?preferred:v.options
      const move=pool[(path+pass+round+v.step)%pool.length]
      v=act(seat,prev,move.id)
      assert.ok(next.includes(v.phase),prev.phase+' → '+v.phase)
      assert.equal(v.step,prev.step+1)
      inspect(v,seat,size,school,round)
      assert.throws(()=>act(seat,prev,move.id))
    }
    assert.equal(v.totals.length,size)
    for(const [i,p] of v.players.entries()){
      for(const k of ['score','silver']){
        assert.ok(Number.isFinite(p[k]))
        totals[i][k]+=p[k]
        assert.equal(v.totals[i][k],totals[i][k],school+' 第'+round+'场 席'+i+' '+k)
      }
    }
    assert.deepEqual(read(seat).totals,v.totals)
    assert.ok(Array.isArray(v.upgrades))
    const prev=v
    if(round<3){
      assert.ok(v.upgrades.length>=2)
      unique(v.upgrades.map(x=>x.id))
      assert.throws(()=>act(seat,v,'invalid-upgrade'))
      v=act(seat,v,v.upgrades[(path>>(round-1))&1].id)
    }else{
      v=act(seat,v,'again')
    }
    assert.throws(()=>act(seat,prev,'again'))
  }
  inspect(v,seat,size,school,1)
  assert.equal(v.phase,'open')
  assert.equal(v.step,1)
  assert.equal(v.totals.length,size)
  assert.ok(v.totals.every(p=>p.score===0&&p.silver===0))
}

let runs=0
for(const school of ['华山','武当','少林','峨眉','丐帮','日月'])
  for(const size of [2,3,4])for(let path=0;path<4;path++)for(let pass=0;pass<3;pass++){
    try{play(school,size,path,pass);runs++}
    catch(error){console.error({school,size,path,pass});throw error}
  }
console.log('六派三战 '+runs+' 局通过，覆盖四种选修组合、暗选隔离、库存与累计结算、重开')
