// Fixed seeds for design comparisons. Production random draws remain untouched.
import {registerHooks} from 'node:module'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
let seed=20270102
globalThis.draw=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32)
const hook=registerHooks({load(url,ctx,next){
  if(!['game','solo'].some(name=>url===new URL(name+'.mjs',import.meta.url).href))return next(url,ctx)
  const source=readFileSync(new URL(url),'utf8').replaceAll('Math.random()', 'globalThis.draw()')
    .replace('import {randomInt,randomUUID}', 'const randomInt=n=>Math.floor(globalThis.draw()*n)\nimport {randomUUID}')
  return {format:'module',shortCircuit:true,source}
}})
const {act,create,join,required,view}=await import('./game.mjs')
const {decide}=await import('./solo.mjs')
const {ages}=await import('./content.mjs')
hook.deregister()
const games=Number(process.argv[2]||200)
for(const size of [2,3,4]){
  const rows=ages.map(age=>({age,w:[0,0,0],n:[0,0,0],naked:0,seats:0,combo:0,packs:0}))
  for(let i=0;i<games;i++){
    seed=20270102+size*100000+i
    const g=create('曲线')
    for(let j=0;j<size;j++)join(g,'席'+j)
    act(g,g.players[0],{step:g.step})
    while(g.phase!=='end'){
      assert.ok(g.step<250)
      const phase=g.phase,row=rows[g.round]
      for(const p of g.players.filter(p=>required(g,p))){
        const d=decide(view(g,p))
        if(phase==='pack'){
          row.packs++
          assert.equal(p.deck.length,6+g.round)
          assert.equal(p.stock.length,new Set(p.stock.map(c=>c.id)).size)
          const ids=p.stock.filter(c=>d.ids.includes(c.id)&&c.lineName)
          if(new Set(ids.map(c=>c.key)).size===2)row.combo++
        }
        if(phase==='fight'){
          row.seats++
          if(!p.bag.length&&!p.guard&&!p.blades)row.naked++
        }
        act(g,p,{step:g.step,...d})
      }
      if(phase==='fight'){
        const wave=g.report.wave-1
        row.n[wave]++
        row.w[wave]+=Number(g.report.win)
      }
    }
  }
  console.log(size+' 人 · '+games+' 局 · 各波胜率按实际遭遇计算')
  const pct=(a,b)=>Math.round(100*a/b)+'%'
  console.table(rows.map(r=>({age:r.age,first:pct(r.w[0],r.n[0]),second:pct(r.w[1],r.n[1]),third:pct(r.w[2],r.n[2]),thirdSeen:r.n[2],noOptions:pct(r.naked,r.seats),duet:pct(r.combo,r.packs)})))
}
delete globalThis.draw
