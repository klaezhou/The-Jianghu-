import assert from 'node:assert/strict'
import {create,join,act,view} from './game.mjs'
import {baseStats} from './content.mjs'
import {aloneNext} from './decision.mjs'
import {choices,resolvePreset,difficulty,insights,target} from './progression.mjs'
function table(route=5){
 const g=create('deck')
 join(g,'青');join(g,'红')
 const [a,b]=g.players
 const send=(p,d={})=>act(g,p,{step:g.step,...d})
 const both=d=>g.players.forEach(p=>send(p,typeof d==='function'?d(p):d))
 const supply={amount:0,op:'跳过',training:0,focus:9,tactic:4}
 send(a);send(a,{sect:route>>1,lineage:route%2});send(b,{sect:((route>>1)+1)%6})
 both(supply)
 return {g,a,b,send,both,supply}
}
{
 const {g,a,b,both,send,supply}=table()
 assert.equal(a.deck.length,6)
 const pair=a.stock.filter(c=>c.lineName).map(c=>c.id)
 const lose=(ids=[])=>{
   both(p=>({ids:p===a?ids:[]}))
   g.fight.enemy.need[0].value=99
   both({ids:[]})
   assert.equal(g.phase,'result')
   both()
 }
 lose(pair)
 assert.equal(a.stock.length,4)
 assert.ok(!resolvePreset(a.stock,a.presets[0]))
 assert.ok(!('deck' in view(g,b).players[0])&&!('presets' in view(g,b).players[0]))
 lose()
 assert.deepEqual(resolvePreset(a.stock,a.presets[0]).sort(),pair.sort())
 lose(pair)
 both({ids:[]});both({option:0});both()
 assert.equal(g.round,1)
 assert.equal(a.stock.length,6)
 const options=choices(a,a.deck)
 assert.ok(options.length>6&&options.every(c=>!a.deck.some(d=>d.key===c.key)))
 for(const d of [{learn:'art'},{learn:'line0'},{grow:3},{grow:'1'}]){
   assert.throws(()=>send(a,{...supply,...d,amount:1,op:'存入'}))
   assert.equal(a.bank,0)
 }
 send(a,{...supply,grow:1,learn:'echo'})
 assert.deepEqual(view(g,b).players[0].growth,[0,0,0])
 send(b,{...supply,grow:2})
 assert.equal(a.deck.length,7)
 assert.equal(a.deck.at(-1).key,'echo')
 assert.deepEqual(view(g,a).base,baseStats(a.sect,[0,1,0]).map((v,i)=>v+baseStats(b.sect,[0,0,1])[i]))
 assert.equal(a.growth[1],1)
 assert.equal(g.fight.enemy.need[0].value,difficulty(1,1))
}
assert.equal(insights.length,12)
for(let wave=1;wave<=3;wave++)for(let i=1;i<7;i++)assert.ok(difficulty(i,wave)>=difficulty(i-1,wave))
for(let n=0;n<12;n++){
 const {g,a,b,both,send}=table(n)
 g.round=2
 both(p=>({ids:p.stock.filter(c=>c.lineName||c.key==='art').map(c=>c.id)}))
 g.fight.enemy.need[0].value=0
 if(n===0)a.guard=3
 if(n===2||n===3)a.charged=true
 if(n===4)a.previous=['art']
 if(n===5)a.blades=2
 const id=a.bag.find(c=>c.lineName&&c.type==='武功').id
 send(a,{ids:n===3?[]:[id],partner:a.sect===4?1:null,spend:n===0?3:n===5?2:0})
 send(b,{ids:[8,11].includes(n)?[b.bag[0].id]:[]})
 both(p=>({leave:n===6||n===7&&p===b,feint:n===11&&p===a}))
 assert.ok(a.flowUsed,insights[n][0])
 assert.ok(g.log.some(s=>s.includes(insights[n][0])))
 if([4,5,10].includes(n))assert.ok(a.stock.some(c=>c.id===id))
 if(n===0)assert.equal(a.guard,3)
 if(n===1){
   assert.ok(b.bag.some(c=>c.protected))
   assert.ok(!JSON.stringify(view(g,a)).includes(b.bag.find(c=>c.protected).name),'不公开受保护的未出牌')
 }
 if(n===7)assert.ok(a.contract)
 if(n===8)assert.ok(b.stock.some(c=>c.key==='art'))
 if(n===11)assert.ok(a.bag.some(c=>c.temporary))
}
{
 const {g,a,b,both,send,supply}=table(0)
 const pair=a.deck.slice(0,2).map(c=>c.id)
 assert.throws(()=>send(a,{ids:pair.slice(0,1),pin:true}))
 send(a,{ids:pair,pin:true})
 send(b,{ids:[]})
 assert.deepEqual(a.pinned,['art','scheme'])
 assert.ok(!('pinned' in view(g,b).players[0]))
 g.fight.enemy.need[0].value=99
 both({ids:[]});both()
 assert.equal(a.stock.length,4)
 g.round=4
 a.core='art'
 both({ids:[]});g.fight.enemy.need[0].value=99
 both({ids:[]});both()
 assert.equal(a.stock.length,6)
 both(p=>({ids:p===a?pair:[]}));g.fight.enemy.need[0].value=99
 both({ids:[]});both()
 both({ids:[]});both({option:0});both()
 g.round=4
 assert.throws(()=>send(a,{...supply,core:'line19'}))
 both({...supply,core:'art'})
 both(p=>({ids:p===a?pair:[]}));g.fight.enemy.need[0].value=99
 both({ids:[]});both()
 assert.equal(a.stock.filter(c=>c.id===pair[0]).length,1)
 assert.ok(!a.stock.some(c=>c.id===pair[1]))
 assert.equal(view(g,a).core,'art')
 assert.equal(a.flowUsed,false)
}

{
 const {g,a,b,both,send}=table(5)
 both(p=>({ids:p.stock.filter(c=>c.lineName).map(c=>c.id)}))
 g.fight.enemy.need[0].value=0
 send(a,{ids:[a.bag.find(c=>c.key==='line11').id]});send(b,{ids:[]})
 g.fight.next.need=[{attr:0,value:11.5}]
 g.fight.next.pattern='静守'
 assert.equal(target(7.5,3),23)
 const v=view(g,a),snapshot=structuredClone(v)
 const trial=aloneNext(v)
 assert.deepEqual(v,snapshot)
 assert.equal(trial.total,15)
 assert.equal(trial.target,12)
 assert.equal(trial.spend,2)
 assert.deepEqual(trial.names,['断岳剑'])
 send(a,{leave:false});send(b,{leave:true})
 send(a,{ids:[a.bag[0].id],spend:2})
 assert.equal(g.report.totals[0],trial.total)
}

console.log('常备、调息、组牌、修炼、十二流心诀与独守试算通过')
