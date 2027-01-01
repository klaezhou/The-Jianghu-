import {tales,bounty} from './campaign-tales.mjs'
import {randomUUID} from 'node:crypto'
import {ages,sites,heroes,sects,treasures,books,encounters} from './content.mjs'
import {create,join,transact,prize,contact,shuffle,startMarket,act} from './game.mjs'
import {battle,lock,snapshot} from './arena.mjs'
import {tricks,order,upgrades} from './arena-content.mjs'

const check=(ok,msg='本手已经结束，请刷新牌桌')=>{if(!ok)throw Error(msg)}
const pick=xs=>shuffle(xs)[0]
const trickKeys=Object.keys(tricks)
const scroll=key=>({id:randomUUID(),key,name:tricks[key][0],text:tricks[key][1],price:2,type:'锦囊'})
const topic=['初识锦囊','拜入流派','再学锦囊','兼修或绝学','补全锦囊','精通锦囊','决战整备']
const tactics=[0,2,4]
function studies(w,p){
  const n=w.round
  if(n===1||n===3)return upgrades(p.school,n===1?1:2,p.traits)
  const keys=tactics.includes(n)?trickKeys.filter(k=>!p.learned.includes(k)):n===5?p.learned:[]
  return keys.map(id=>({id,name:tricks[id][0],text:tricks[id][1]}))
}
function camp(c){
  const w=c.world
  const foes=shuffle(order).slice(0,2)
  if(!w.round)foes[0]='judge'
  if(w.round===6)foes[1]='kite'
  if(foes[0]===foes[1])foes[w.round===6?0:1]=pick(order.filter(k=>k!==foes[0]))
  c.route=shuffle(sites).slice(0,2).map(([site],slot)=>{
    const foe=foes[slot],friend=contact(w)
    const rare=foe==='kite'||Math.random()<.5?prize('公共秘籍',pick(books),5):prize('宝藏',pick(treasures),4)
    const prizes=foe==='kite'||(foe==='mirror'&&Math.random()<.5)?[friend,rare]:[rare,friend]
    const {name,text}=tales[site]
    return {site,foe,prizes,reverse:w.round>=4&&slot===1,bounty:w.round>=2&&slot===1?{name,text}:null}
  })
  c.slot=0
  c.phase='camp'
  c.fight=null
  for(const p of w.players)Object.assign(p,{relic:null,gear:null,source:null,reserve:null,spent:false})
}
function start(r){
  const world=create(r.code)
  world.pool=shuffle(heroes)
  world.skillGift=()=>scroll(pick(trickKeys))
  for(const [i,seat] of r.seats.entries()){
    join(world,seat.name)
    const school=r.schools[i]
    Object.assign(world.players[i],{school,sect:sects.indexOf(school==='日月'?'日月神教':school),traits:[],learned:[],expert:null})
  }
  r.match++
  r.c={world,step:1,history:[],votes:new Map(),reports:[]}
  camp(r.c)
}
function preparation(c,p,d){
  const w=c.world,offer=studies(w,p)
  check(offer.length?offer.some(x=>x.id===d.study):d.study==null,'请选择本次修习')
  const learned=[...p.learned],traits=[...p.traits]
  let expert=p.expert
  if(tactics.includes(w.round))learned.push(d.study)
  else if(w.round===5)expert=d.study
  else if(offer.length)traits.push(d.study)
  const gearId=d.gear==='auto'?(tactics.includes(w.round)||w.round===5?d.study:expert||learned[0]):d.gear
  const copy=p.stock.find(x=>x.id===gearId)
  check(learned.includes(gearId)||copy,'只能装备已学的锦囊或自己的散牌')
  const relic=p.items.find(x=>x.type==='宝藏'&&x.id===d.relic)
  check(!d.relic||relic,'只能佩戴自己的宝藏')
  // Validate on a private draft. Money and public traits change only on reveal.
  const funds={silver:p.silver,bank:p.bank,debt:p.debt}
  transact(funds,d)
  const gear=copy?.key??gearId
  // Only a deliberately equipped copy may be spent. The permanent card goes first.
  const known=learned.includes(gear)
  const source=known?null:copy.id
  const reserve=known&&gear!==expert?copy?.id??null:null
  return {...funds,traits,expert,learned,gear,source,reserve,relic:relic?.name??null}
}
function encounter(c){
  const w=c.world,ps=w.players,route=c.route[c.slot],n=c.history.length
  const g=battle(ps.map(p=>p.school),n%ps.length,route.foe,ps.map(p=>p.traits))
  g.reverse=route.reverse
  g.prizes=route.prizes
  for(const [i,p] of ps.entries()){
    if(!p.spent)g.players[i].hand.push(p.gear)
    g.players[i].relic=p.relic
  }
  c.fight=g
  c.phase=g.phase
}
function finish(c){
  const w=c.world,g=c.fight,report=g.history.at(-1)
  const withdraw=report.phase==='chase'?report.lines.map(x=>x.name==='撤出'):g.players.map(()=>false)
  const left=withdraw.filter(Boolean).length
  const route=c.route[c.slot]
  const winners=route.bounty?bounty(g,route.site):[]
  for(const [i,p] of w.players.entries()){
    const q=g.players[i],notes=[]
    if(winners.includes(i)){
      q.silver+=2
      notes.push(route.bounty.name+' ＋2 银')
    }
    const used=!p.spent&&!q.hand.includes(p.gear)
    const trigger=(silver,merit,text)=>{
      q.silver+=silver;q.merit+=merit
      notes.push(p.relic+' · '+text)
      p.relic=null
    }
    if(used){
      const repeat=!p.source&&p.gear===p.expert
      const recover=!repeat&&c.slot===0&&p.relic==='沉香匣'
      if(recover)trigger(0,0,'保住锦囊')
      if(!recover&&!repeat&&p.reserve&&c.slot===0){
        p.source=p.reserve
        p.reserve=null
      }else if(!recover&&!repeat){
        p.spent=true
        if(p.source)p.stock=p.stock.filter(x=>x.id!==p.source)
      }
    }
    if(p.relic==='白玉令'&&g.rescuer===i)trigger(2,0,'救场得 2 银')
    if(p.relic==='龙纹印'&&left&&!withdraw[i]&&g.caught)trigger(0,1,'接镖得 1 声望')
    if(p.relic==='金丝软甲'&&report.phase==='answer')trigger(2,0,'失手得 2 银')
    if(p.relic==='青铜鼎'&&withdraw[i]&&left>1)trigger(0,1,'同撤得 1 声望')
    if(q.relicUsed)p.relic=null
    q.silver+=q.saved.length
    q.score=q.merit+q.items.reduce((n,x)=>n+x.points,0)
    q.bonus=notes.join(' · ')
    p.silver+=q.silver
    p.merit+=q.merit
    p.items.push(...q.items)
  }
  const actions=g.stayed?g.players.map((_,i)=>!g.stayed.includes(i)?'撤':g.cutters.includes(i)?'斩':'拦'):null
  c.history.push({actions,age:ages[w.round],site:c.route[c.slot].site,foe:g.foe,result:g.result,scores:g.players.map(q=>q.score)})
}
function market(c){
  const w=c.world
  startMarket(w)
  if(w.round<6)w.market=[...w.market.filter(x=>x.type!=='锦囊'),...shuffle(trickKeys).slice(0,3).map(scroll)]
  c.phase='market'
  c.fight=null
}
function submit(r,i,id,d={}){
  const c=r.c,w=c.world,p=w.players[i],phase=c.phase
  check(!c.votes.has(i),'本手已经锁定')
  check(d&&typeof d==='object','请求无效')
  if(['open','answer','chase'].includes(phase)){
    lock(c.fight,i,c.fight.step,id)
    c.phase=c.fight.phase
    if(c.phase==='end')finish(c)
  }else if(phase==='market'||phase==='event'){
    check(id===(phase==='market'?'buy':'event'),'请按当前阶段提交')
    act(w,p,{step:w.step,ids:d.ids,option:d.option})
    if(w.phase!==phase){
      c.reports=w.players.map(q=>q.notice)
      if(phase==='market')c.phase='event'
      else{
        for(const q of w.players)act(w,q,{step:w.step})
        if(w.phase==='end')c.phase='crown'
        else camp(c)
      }
    }
  }else{
    check(id===({camp:'ready',end:'next',crown:'again'})[phase],'当前不能执行此操作')
    c.votes.set(i,phase==='camp'?preparation(c,p,d):id)
    if(c.votes.size===w.players.length){
      if(phase==='camp'){
        for(const [seat,plan] of c.votes)Object.assign(w.players[seat],plan)
        encounter(c)
      }else if(phase==='end'){
        if(c.slot===0){c.slot=1;encounter(c)}
        else market(c)
      }else start(r)
    }
  }
  if(phase!==c.phase){c.step++;c.votes.clear()}
}
function companions(r,decide){
  if(!r.solo)return
  const c=r.c,w=c.world
  for(let i=1;i<r.size;i++){
    const p=w.players[i]
    if(c.phase==='camp'){
      const study=pick(studies(w,p))?.id
      const relic=pick(p.items.filter(x=>x.type==='宝藏'))?.id
      const gear=pick(p.stock)?.id??'auto'
      submit(r,i,'ready',{study,op:'跳过',amount:0,gear,relic})
    }else if(c.phase==='market'){
      let left=p.silver
      const ids=[]
      for(const x of shuffle(w.market)){
        if(x.type==='锦囊'&&x.key===p.expert)continue
        if(ids.length<2&&left>=x.price){left-=x.price;ids.push(x.id)}
      }
      submit(r,i,'buy',{ids})
    }else if(c.phase==='event'){
      submit(r,i,'event',{option:p.silver>=encounters[p.event][6]&&Math.random()<.72?1:0})
    }else if(c.phase==='end'||c.phase==='crown')submit(r,i,c.phase==='end'?'next':'again')
    else submit(r,i,decide(c.fight,i,'campaign'))
  }
}
export function launchCampaign(r,decide){
  start(r)
  companions(r,decide)
  if(r.quick&&r.solo)actCampaign(r,0,{round:1,match:r.match,step:1,id:'ready',data:{study:'mist',gear:'auto',op:'跳过',amount:0}},decide)
}
export function actCampaign(r,i,b,decide){
  const c=r.c
  check(b.round===c.world.round+1&&b.step===c.step&&b.match===r.match)
  const phase=c.phase
  submit(r,i,b.id,b.data)
  if(phase!==r.c.phase)companions(r,decide)
}
function personalEvent(w,p){
  const e=[...encounters[p.event]]
  if(e[7]==='skill')e[5]=w.round===6?'声望＋2':'得随机锦囊散牌和 1 声望'
  return e
}
export function campaignView(r,i){
  const c=r.c,w=c.world,p=w.players[i],phase=c.phase
  const totals=w.players.map(q=>({silver:q.silver,score:q.merit+q.items.reduce((n,x)=>n+x.points,0)}))
  const ready=w.players.map((q,j)=>c.votes.has(j)||(['market','event'].includes(phase)&&q.done))
  const table=c.fight?snapshot(c.fight,i):{players:w.players.map((q,j)=>({school:q.school,traits:q.traits,ready:ready[j]}))}
  const campaign={
    age:ages[w.round],slot:c.slot,route:c.route,topic:topic[w.round],history:c.history,
    silver:p.silver,bank:p.bank,debt:p.debt,merit:p.merit,items:p.items,stock:p.stock,
    gear:p.gear,spent:p.spent,source:!!p.source,reserve:!!p.reserve,expert:p.expert,learned:p.learned,relic:p.relic,
    studies:phase==='camp'?studies(w,p):[],market:phase==='market'?w.market:[],
    event:phase==='event'?personalEvent(w,p):null,report:c.reports[i]||'',
    points:phase==='crown'?w.points:null,log:w.log.slice(0,12),ready
  }
  return {...table,phase,round:w.round+1,step:c.step,campaign,totals,upgrades:[],again:[...c.votes.keys()],voted:ready[i]}
}
