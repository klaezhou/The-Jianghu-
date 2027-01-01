import assert from 'node:assert/strict'
import {launchCampaign,actCampaign,campaignView} from './campaign.mjs'
import {prize} from './game.mjs'
function table(relic='',extra={}){
 const r={code:'123456',match:0,schools:['华山','武当'],seats:[{name:'燕'},{name:'林'}]}
 launchCampaign(r)
 const [p,q]=r.c.world.players
 const view=(i=0)=>campaignView(r,i)
 const send=(i,id,data)=>actCampaign(r,i,{id,data,round:r.c.world.round+1,match:r.match,step:r.c.step})
 const both=(a,b)=>{send(0,a);send(1,b)}
 const gear=prize('宝藏',relic,4)
 if(relic)p.items.push(gear)
 Object.assign(p,extra)
 const plan={op:'借款',amount:5,gear:'auto',study:'mist'}
 send(0,'ready',{...plan,relic:relic?gear.id:null,gear:p.stock[0]?.id||'auto'})
 assert.equal(view(1).totals[0].silver,5)
 assert.equal(view(1).players[0].traits.length,0)
 send(1,'ready',{...plan,amount:0,study:'banner'})
 assert.equal(p.debt,5)
 assert.equal(view().campaign.silver,10)
 assert.equal(view(1).campaign.silver,5)
 assert.ok(!JSON.stringify(view(1)).includes('"mist"'))
 return {r,p,q,view,send,both}
}
for(const relic of ['','沉香匣','白玉令','龙纹印','玄铁剑','金丝软甲','青铜鼎']){
 const {both,view,p}=table(relic)
 both('fly','qi')
 const lost=relic==='金丝软甲'
 both(lost?'hold':'mist','hold')
 if(!lost)both(relic==='玄铁剑'?'cut':relic==='青铜鼎'?'leave':'return','leave')
 const v=view()
 assert.equal(v.phase,'end')
 assert.equal(v.campaign.history.length,1)
 assert.equal(v.campaign.relic,null)
 assert.equal(p.merit,lost?0:['龙纹印','青铜鼎'].includes(relic)?2:1)
 if(relic==='白玉令')assert.equal(p.silver,16)
 if(relic==='玄铁剑')assert.equal(p.items.length,2)
 if(lost)assert.equal(p.silver,12)
 assert.equal(v.totals[0].score,p.merit+p.items.reduce((n,x)=>n+x.points,0))
 both('next','next')
 assert.equal(view().hand.includes('mist'),relic==='沉香匣'||lost)
 assert.ok(view().hand.includes('fly'))
}
{
 const {both,view,p}=table('',{stock:[{id:'copy',key:'needles'}]})
 both('fly','qi');both('save:needles:0','hold');both('leave','leave')
 assert.equal(p.stock.length,0)
 assert.ok(!JSON.stringify(view(1)).includes('needles'))
 both('next','next')
 assert.ok(!view().hand.includes('needles'))
}
{
 const {both,view,p,q,send}=table('',{expert:'mist'})
 both('fly','qi');both('mist','hold');both('return','leave')
 both('next','next')
 assert.ok(view().hand.includes('mist'))
 both('fly','qi');both('hold','hold')
 both('next','next')
 const product=view().campaign.market[0],cash=p.silver+q.silver
 assert.throws(()=>send(0,'buy',{ids:[product.id,product.id]}))
 send(0,'buy',{ids:[product.id]})
 assert.equal(view(1).campaign.market.length,8)
 assert.equal(p.silver+q.silver,cash)
 send(1,'buy',{ids:[product.id]})
 assert.equal(p.silver+q.silver,cash-product.price)
 assert.equal([...p.items,...q.items].filter(x=>x.id===product.id).length,1)
 assert.ok(!('event' in view(1).players[0]))
}
console.log('六件宝藏与整备隔离、锦囊保留和消耗、同购只扣一次通过')

for(const spend of [true,false]){
 const {both,p,view}=table('',{stock:[{id:'spare',key:'mist'}]})
 both('fly','qi');both('mist','hold');both('return','leave')
 assert.equal(p.stock.length,1,'优先用常备牌，保留同名散牌')
 both('next','next')
 assert.ok(view().hand.includes('mist'))
 assert.equal(view().campaign.source,true)
 both('fly','qi')
 if(spend){
   both('save:mist:1','hold');both('leave','leave')
 }else both('hold','hold')
 assert.equal(p.stock.length,spend?0:1)
}
console.log('主动带同名散牌，常备先用、次战实用才耗散牌通过')
{
 const {stockCost}=await import('./campaign-ui.mjs')
 const {both,view,p}=table('沉香匣',{stock:[{id:'copy',key:'needles'}]})
 assert.match(stockCost(view().campaign,'needles'),/沉香匣.*不耗/)
 assert.equal(stockCost(view().campaign,'fly'),'')
 both('fly','qi');both('save:needles:0','hold');both('leave','leave')
 both('next','next')
 assert.equal(p.stock.length,1)
 assert.match(stockCost(view().campaign,'needles'),/消耗/)
}
