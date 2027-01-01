// Node 24. Replay the historical rules even after the working tree changes.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {registerHooks} from 'node:module'
const revision='69a3a0d', runs=100
let seed=20270102
function random(){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return seed/2**32
}
const files=new Map(['game','solo','content','builds'].map(name=>{
  const file=name+'.mjs'
  const src=execFileSync('git',['show',revision+':jianghu-demo/'+file],{cwd:new URL('.',import.meta.url),encoding:'utf8'})
  return [new URL(file,import.meta.url).href,src]
}))
const current=new URL('./game.mjs',import.meta.url)
files.set(current.href+'?current',execFileSync('git',['show','04e2b06:jianghu-demo/game.mjs'],{cwd:new URL('.',import.meta.url),encoding:'utf8'}))
files.set(new URL('./decision.mjs',import.meta.url).href,execFileSync('git',['show','04e2b06:jianghu-demo/decision.mjs'],{cwd:new URL('.',import.meta.url),encoding:'utf8'}))
// Seed both engines and baseline bots. UUIDs only identify cards.
globalThis.playtestRandom=random
const hooks=registerHooks({load(url,context,next){
  if(!files.has(url))return next(url,context)
  const source=files.get(url).replaceAll('Math.random()', 'globalThis.playtestRandom()')
    .replace('import {randomInt,randomUUID}', 'const randomInt=n=>Math.floor(globalThis.playtestRandom()*n)\nimport {randomUUID}')
    .replace('function decide(v)', 'export function decide(v)')
  return {format:'module',shortCircuit:true,source}
}})
const {create,join,required,act,view}=await import('./game.mjs')
const {decide}=await import('./solo.mjs')
const baseline=await import('./game.mjs')
const updated=await import('./game.mjs?current')
const {forecast}=await import('./decision.mjs')
hooks.deregister()

function submit(g,actions){
  for(const [index,data] of actions)act(g,g.players[index],{step:g.step,...data})
}
for(const size of [2,3,4]){
  const m={sites:0,stages:0,retreat:0,waves:0,seats:0,empty:0,noCards:0,noResourceEither:0,
    wins:0,over4:0,playedOnWins:0,removable:0,lastWins:0,doubleWaves:0,allSingleLost:0,lastDouble:0,lastSpare:0,lastSave:0,unused:0,returned:0}
  for(let i=0;i<runs;i++){
    const g=create('TEST')
    for(let j=0;j<size;j++)join(g,'席'+j)
    submit(g,[[0,{}]])
    while(g.phase!=='end'){
      assert(g.step<250)
      m.stages++
      const seats=g.players.flatMap((p,j)=>required(g,p)?[j]:[])
      if(g.phase==='choose'){
        for(const j of seats)submit(g,[[j,decide(view(g,g.players[j]))]])
        continue
      }
      const actions=seats.map(j=>[j,decide(view(g,g.players[j]))])
      if(g.phase==='pack')m.sites++
      if(g.phase==='retreat')m.retreat++
      if(g.phase!=='fight'){submit(g,actions);continue}
      const last=g.fight.wave===g.fight.count
      m.waves++
      for(const [j,d] of actions){
        const p=g.players[j]
        m.seats++
        if(!d.ids.length)m.empty++
        if(!p.bag.length){
          m.noCards++
          if(!p.guard&&!p.blades)m.noResourceEither++
        }
      }
      const before=structuredClone(g),startSeed=seed
      submit(g,actions)
      const r=g.report
      if(!r.win)continue
      m.wins++
      if(r.totals[r.attr]-r.target>=4)m.over4++
      if(last)m.lastWins++
      const nextSeed=seed
      if(last&&actions.some(([,d])=>d.ids.length===2)){
        m.doubleWaves++
        const copy=structuredClone(before)
        seed=startSeed
        submit(copy,actions.map(([j,d])=>[j,{...d,ids:d.ids.slice(0,1)}]))
        if(!copy.report.win)m.allSingleLost++
      }
      for(const [j,d] of actions){
        if(!d.ids.length)continue
        m.playedOnWins++
        if(last&&d.ids.length===2)m.lastDouble++
        // Test a single omission, keeping partners, resources and all other moves fixed.
        let spare=false,save=false
        for(const id of d.ids){
          const copy=structuredClone(before)
          seed=startSeed
          submit(copy,actions.map(([k,a])=>[k,k===j?{...a,ids:a.ids.filter(x=>x!==id)}:a]))
          if(!copy.report.win)continue
          spare=true
          if(!last||d.ids.length!==2)break
          // At payout the original engine already returns hidden and protected cards.
          // Any remaining ordinary unplayed card absent from stock would be lost.
          const eligible=before.players[j].bag.find(c=>!c.temporary&&
            (c.id===id||!d.ids.includes(c.id))&&!copy.players[j].stock.some(x=>x.id===c.id))
          if(eligible){save=true;break}
        }
        if(save)m.lastSave++
        if(spare)m.removable++
        if(last&&d.ids.length===2&&spare)m.lastSpare++
      }
      seed=nextSeed
      if(last)for(const [j,d] of actions){
        for(const c of before.players[j].bag){
          if(c.temporary||d.ids.includes(c.id))continue
          m.unused++
          if(g.players[j].stock.some(x=>x.id===c.id))m.returned++
        }
      }
    }
  }
  assert.equal(m.sites,21*runs)
  console.log({revision,runs,size,...m})
}

// Same starting seeds, round-end observations and rotating focal seat in every arm.
// Once choices differ, later random draws can diverge. Compare whole games.
const games=600
function compare(engine,size,strategy){
  const stock=Array(7).fill(0)
  const scores=[],firsts=[]
  let saved=0,changed=0,sites=0
  for(let i=0;i<games;i++){
    seed=20270102+size*100000+i
    const focal=i%size
    const g=engine.create('TEST')
    for(let j=0;j<size;j++)engine.join(g,'席'+j)
    engine.act(g,g.players[0],{step:g.step})
    while(g.phase!=='end'){
      assert(g.step<250)
      const final=g.phase==='fight'&&g.fight.wave===g.fight.count
      if(g.phase==='eventResult')for(const p of g.players)
        stock[g.round]+=p.stock.filter(c=>!c.temporary).length
      if(g.phase==='pack')sites++
      const seats=g.players.filter(p=>engine.required(g,p))
      for(const p of seats){
        const v=engine.view(g,p)
        const d=decide(v)
        if(final&&d.ids.length===2&&(strategy==='all'||strategy==='one'&&v.me===focal)){
          const keep=d.ids.find(id=>forecast(v,[id],d).margin>=0)
          if(keep){d.ids=[keep];changed++}
        }
        engine.act(g,p,{step:g.step,...d})
      }
      if(final)for(const line of g.report.played)if(line.effect?.includes('留一手'))saved++
    }
    scores.push(g.points.find(q=>q.id===focal).total)
    const top=g.points.filter(q=>q.total===g.points[0].total)
    firsts.push(top.some(q=>q.id===focal)?1/top.length:0)
  }
  assert.equal(sites,games*21)
  const avg=n=>+(n/games).toFixed(3)
  const mean=a=>avg(a.reduce((x,y)=>x+y,0))
  console.log({engine:engine===baseline?'baseline':'current',size,strategy,games,
    stock:stock.map(n=>avg(n/size)),saved:avg(saved),changed:avg(changed),
    focalScore:mean(scores),first:mean(firsts)})
  return {scores,firsts}
}
function paired(a,b){
  const d=a.map((x,i)=>x-b[i])
  const mean=d.reduce((x,y)=>x+y,0)/games
  const se=Math.sqrt(d.reduce((s,x)=>s+(x-mean)**2,0)/(games-1)/games)
  return [mean,mean-1.96*se,mean+1.96*se].map(x=>+x.toFixed(4))
}
for(const size of [2,3,4])for(const engine of [baseline,updated]){
  const normal=compare(engine,size,'normal')
  const one=compare(engine,size,'one')
  console.log({scoreDiff:paired(one.scores,normal.scores),firstDiff:paired(one.firsts,normal.firsts)})
  if(engine===updated)compare(engine,size,'all')
}
delete globalThis.playtestRandom
