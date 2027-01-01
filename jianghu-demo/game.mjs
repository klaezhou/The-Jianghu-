import {growthRounds,defaultGrowth,difficulty,target,insights,styleIndex,choices} from './progression.mjs'
import {spare,powerMath} from './decision.mjs'
import {collect,needsNext} from './builds.mjs'
import {randomInt,randomUUID} from 'node:crypto'
import {ages, baseStats, electives, lineCards, tactics, tacticOptions, heroes, sites, stats, sects, schools, paths, studyRounds, exitGift, common, resolveStyle, mission, enemyBonus, patterns, enemies, treasures, books, romances, encounters, variants, commonKeys, isArt} from './content.mjs'

const pick = array => array.length ? array[randomInt(array.length)] : undefined
export const shuffle = array => {
  const result = array.slice()
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(i+1)
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}
const indices = n => Array.from({length:n}, (_,i)=>i)
function check(ok,msg='操作无效，请重新选择') {
  if (!ok) throw new Error(msg)
}
function card(key,index) {
  if(key.startsWith('line'))return {...lineCards[Number(key.slice(4))],id:randomUUID()}
  const school=schools[index]
  const [name,text]=key==='common'?common[index]:key==='secret'?variants[index].slice(0,2):
    key==='seal'?variants[index].slice(2):[school[key],school[key+'Text']]
  return {id:randomUUID(),type:isArt({key})?'武功':'锦囊',name,text,
    key:key==='common'?commonKeys[index]:key,source:key==='common'?'江湖':sects[index]}
}
export function prize(type,name,points) { return {id:randomUUID(),type,name,points} }
export function contact(g) {
  const h = g.pool.pop()
  return h ? {...prize('人脉',h.name,3),sect:h.sect} : prize('宝藏',pick(treasures),4)
}
function loot() { return Math.random()<.5 ? prize('宝藏',pick(treasures),4) : prize('公共秘籍',pick(books),5) }
function player(name) {
  return {name,deck:[],presets:[],pinned:null,lastPacked:[],growth:[0,0,0],core:null,flowUsed:false,lineage:null,mastered:0,usedForms:0,previous:[],relic:null,events:shuffle(indices(encounters.length)),event:null,token:randomUUID(),sect:null,training:[0,0,0],recovered:false,merit:0,completed:false,guard:0,blades:0,cache:null,mode:{},bet:0,charged:false,share:false,steal:false,stock:[],bag:[],items:[],silver:5,bank:0,debt:0,
    active:false,done:false,choice:null,notice:'',lastSeen:Date.now()}
}
export function create(code) {
  return {code,players:[],phase:'lobby',step:0,revision:0,round:0,slot:0,log:[],pool:[],order:[],
    market:[],fight:null,report:null,points:null}
}
export function join(g,name) {
  check(g.phase==='lobby','对局已经开始')
  check(g.players.length<4,'房间已满')
  check(typeof name==='string' && name.trim().length>0 && name.trim().length<=12,'江湖名须为 1～12 个字符')
  check(!g.players.some(p=>p.name===name.trim()),'江湖名已被使用')
  const p = player(name.trim())
  g.players.push(p)
  g.revision++
  return p.token
}
const studying=g=>studyRounds.includes(g.round)
const active = g => g.players.filter(p=>p.active)
const note = (g,msg) => {
  if(g.solo&&g.fight)g.recap.push(msg)
  g.log.unshift(msg)
  g.log.length = Math.min(g.log.length,60)
}
function stage(g,phase) {
  g.phase=phase
  g.step++
  for (const p of g.players) {
    p.done=false
    p.choice=null
    p.mode={}
    p.bet=0
  }
}
function restore(p){
  // Stock and bag hold playable copies. The deck is a clean record, never a second hand.
  for(const c of p.deck)if((c.key===p.core||!p.lastPacked.includes(c.id))&&!p.stock.some(x=>x.id===c.id))p.stock.push({...c})
}
function bind(p,cards){
  for(const c of cards){
    p.deck.push({...c,bound:true})
    p.stock.push({...c,bound:true})
  }
}
function startRound(g) {
  g.lastSite=null
  g.market=[]
  g.fight=null
  g.report=null
  g.order=[]
  g.slot=0
  for(const p of g.players) {
    p.lastPacked=[]
    restore(p)
    p.active=false
    p.notice=''
    p.completed=false
    p.relic=null
    p.usedForms=0
    p.previous=[]
    for(const item of p.items)if(item.type==='宝藏')item.used=false
  }
  note(g,ages[g.round]+' 岁 · 第 '+(g.round+1)+' 轮开始')
  stage(g,'supply')
}
export function transact(p,d){
  const amount=d.amount
  check(Number.isSafeInteger(amount) && amount>=0 && amount<=999,'金额须为 0～999 的整数')
  if (d.op==='存入') {
    check(amount<=p.silver,'现银不足')
    p.silver-=amount
    p.bank+=amount
  } else if (d.op==='取出') {
    check(amount<=p.bank,'存款不足')
    p.bank-=amount
    p.silver+=amount
  } else if (d.op==='借款') {
    check(p.debt+amount<=10,'欠款上限为 10 银')
    p.debt+=amount
    p.silver+=amount
  } else if (d.op==='还款') {
    check(amount<=p.debt && amount<=p.silver,'请核对欠款和现银')
    p.debt-=amount
    p.silver-=amount
  } else check(d.op==='跳过' && amount===0)
}
function supply(g,p,d) {
  const [weapon,trick]=electives(p.sect,p.lineage)
  const first=!p.deck.length
  if(first)check(Number.isInteger(d.focus)&&(d.focus===common.length||common[d.focus]),'请选择江湖锦囊')
  if(studying(g))check([0,1,2].includes(d.training)&&p.training[d.training]<2,'请选择修习方向')
  if(g.round===1)check([0,1].includes(d.form??0),'请选择要精进的武功')
  const tactic=d.tactic??0
  if(first)check(Number.isInteger(tactic)&&(tactic===4||tacticOptions(p.sect)[tactic]),'请选择战术牌')
  const available=first?[]:choices(p,p.deck)
  const learned=available.find(c=>c.key===(d.learn??available[0]?.key))
  check(first?d.learn==null:learned,'请选择尚未学会的本派或通用牌')
  const grow=growthRounds.includes(g.round)?d.grow??defaultGrowth(p):null
  check(grow===null?d.grow==null:[0,1,2].includes(grow)&&p.growth[grow]<2,'每项属性最多修炼两次')
  const core=g.round===4?d.core??p.deck[0]?.key:null
  check(g.round===4?p.deck.some(c=>c.key===core):d.core==null,'请从已学牌中选择本命牌')
  transact(p,d)
  if(g.round===1)p.choice=d.form??0
  if(studying(g))p.choice=d.training
  p.mode={grow,core}
  if(!first){
    bind(p,[{...learned,id:randomUUID()}])
    return
  }
  const [name,text,key]=tacticOptions(p.sect)[tactic]??[]
  bind(p,[card('art',p.sect),card('scheme',p.sect),d.focus===common.length?card(weapon.key):card('common',d.focus),
    card('secret',p.sect),card('seal',p.sect),tactic===4?card(trick.key):{id:randomUUID(),source:tactic===3?sects[p.sect]:'战术',type:'锦囊',name,text,key}])
}
function enemy(g,wave) {
  const attr=(g.order[g.slot]+wave-1)%3
  const i=pick(indices(enemies.length).filter(i=>g.players.length>2||![1,3].includes(i)))
  return {name:enemies[i],pattern:patterns[i],need:[{attr,value:difficulty(g.round,wave)}],min:1,silver:2+wave+Number(g.round>=4&&wave>1)*2,
    item:wave===1?(g.order[g.slot]<3?contact(g):loot()):loot()}
}
function startSite(g) {
  g.recap=[]
  const [name,...stories]=sites[g.order[g.slot]]
  g.fight={name,story:pick(stories),wave:1,count:g.slot===2?3:2,silver:0,items:[],enemy:enemy(g,1),next:null}
  g.report=null
  for(const p of g.players)restore(p)
  for(const p of g.players) Object.assign(p,{flowUsed:false,active:true,previous:[],usedForms:0,relic:null,incenseUsed:false,intel:false,withdraw:false,contract:false,feint:false,recovered:false,bag:[],notice:'',cache:null,charged:false,share:false,steal:false})
  stage(g,'pack')
}
const canScout=p=>p.intel||p.relic==='白玉令'||p.bag.some(c=>c.key==='scout')
function scout(g) {
  const f=g.fight
  if(f.wave<f.count&&active(g).some(canScout))g.peek=enemy(g,f.wave+1)
  else g.peek=null
}
function strength(g) {
  const values=[0,0,0]
  for(const p of active(g)) {
    baseStats(p.sect,p.growth).forEach((n,i)=>{values[i]+=n})
  }
  return values
}
function awardMission(g,p,earned) {
  if(!earned||p.completed)return
  p.completed=true
  p.merit+=2
  note(g,p.name+' 完成师门目标，声望＋2')
}
function fight(g) {
  const f=g.fight
  const group=active(g)
  const totals=strength(g)
  f.reveal=null
  const e=f.enemy
  const helpers=group.filter(p=>p.choice.length).length
  const played=group.map(p=>{
    const cards=p.bag.filter(c=>p.choice.includes(c.id))
    p.bag=p.bag.filter(c=>!p.choice.includes(c.id))
    const partner=g.players[p.mode.partner]
    const partnerPlayed=!!partner?.choice?.length
    const reserves=p.guard-p.mode.spend
    const hadQi=p.charged
    const move=resolveStyle(p,cards,{...p.mode,size:g.players.length,partnerPlayed,last:f.wave===f.count,wave:f.wave,left:g.players.length-group.length,helpers:helpers-Number(cards.length>0)})
    totals[e.need[0].attr]+=move.power
    const earned=mission(p.sect,{guard:p.mode.spend,partnerPlayed,charged:p.charged&&!p.mode.hold,art:p.sect===2?cards.some(isArt):cards.some(c=>c.key==='art'),
      trick:cards.some(c=>!isArt(c)),played:cards.length>0,helpers:helpers-Number(cards.length>0)})
    Object.assign(p,{bait:move.bait,stay:move.stay,guard:move.guard,blades:move.blades,charged:move.charged,share:move.share,steal:move.steal})
    const action=partner?'结伴 '+partner.name+(partnerPlayed?' · 应招':' · 落空'):p.mode.hold?'守阴':p.mode.spend?(p.sect===0?'护体':'剑意')+' −'+p.mode.spend:''
    const stance=p.sect!==1?'':cards.some(c=>c.key==='art')?
      (!hadQi?'出剑时无气 · 普通两仪剑':p.mode.hold?'阴式 · 保留蓄气':'阳式 · 已耗气'):''
    return {name:p.name,hadQi,cards,additions:move.additions,action:stance||action,reserves,effect:move.effect,recover:move.recover,income:move.income,earned:!!earned,power:move.power,bond:move.bond,partner:cards.some(c=>['ferry','line17'].includes(c.key))?p.mode.partner:null}
  })
  // The mirror borrows only printed moves and school modifiers, before team bonuses or rescue.
  const mirror=played.find(line=>line.cards.some(c=>c.key==='mirror'))
  if(mirror&&helpers===2){
    const peer=played.find(line=>line!==mirror&&line.cards.length)
    const borrowed=Math.min(8,peer.power)
    mirror.additions.push(['借力打力',borrowed])
    mirror.power+=borrowed
    totals[e.need[0].attr]+=borrowed
    mirror.effect=[mirror.effect,'借力打力 · 借'+peer.name+' '+borrowed+' 点'].filter(Boolean).join(' · ')
  }
  const bonus=enemyBonus(e.pattern,helpers,group.length)
  totals[e.need[0].attr]+=bonus
  const gap=target(e.need[0].value,group.length)-totals[e.need[0].attr]
  const monk=group.findIndex((p,i)=>p.sect===0&&played[i].reserves>=3&&played[i].cards.some(c=>c.key==='secret'))
  if(monk>=0&&gap>0&&gap<=3){
    const p=group[monk]
    const restored=played[monk].cards.some(c=>c.key==='art'||c.key==='seal'||c.key==='line2'&&helpers<group.length)
    p.guard=Math.min(6,played[monk].reserves-3+(restored?3:0))
    totals[e.need[0].attr]+=3
    played[monk].additions.push(['护法救场',3])
    played[monk].power+=3
    played[monk].effect='金刚护法救场 · 护体 −3'
    played[monk].earned=true
  }
  const win=group.length>=e.min && e.need.every(n=>totals[n.attr]>=target(n.value,group.length))
  g.report={wave:f.wave,win,bonus,played,totals,count:group.length,
    attr:e.need[0].attr,target:target(e.need[0].value,group.length)}
  const summary=f.name+' · 第 '+f.wave+' 波 '+e.name+' · '+(win?'击败':'败退')+' · '+stats.map((s,i)=>s+(totals[i]/group.length).toFixed(1)).join(' ')
  note(g,summary)
  if(g.solo)for(const line of played){
    const cards=line.cards.map(c=>c.name).join('＋')||'平招'
    g.recap.push(line.name+' · '+cards+' · 出力 '+powerMath(line.cards,line.additions,line.power)+(line.action?' · '+line.action:''))
  }
  if(!win) {
    const umbrella=played.findIndex(q=>q.reserves>=3&&q.cards.some(c=>c.key==='shelter'))
    if(umbrella>=0){
      const p=group[umbrella],line=played[umbrella]
      const gained=line.cards.some(c=>c.key==='art'||c.key==='seal'||c.key==='line2'&&helpers<group.length)?3:0
      p.guard=Math.min(6,line.reserves-3+gained)
      line.effect='众生伞 · 耗 3 护体，全队保住普通余牌'
      note(g,p.name+' '+line.effect)
    }
    group.forEach((p,i)=>{
      if(umbrella>=0||p.relic==='金丝软甲'||played[i].cards.some(c=>c.key==='solo'||(c.key==='seal'&&p.sect===0))){
        const saved=p.bag.filter(c=>!c.temporary)
        p.stock.push(...saved)
        p.bag=[]
        note(g,p.name+' 保住 '+saved.length+' 张余牌')
      }
    })
    note(g,'本场未领取的 '+f.silver+' 银、'+f.items.length+' 件物品全部失去')
    f.items=[]
    f.silver=0
    finishSite(g)
    return
  }
  let seized=false,extraTreasure=false,needles=false
  group.forEach((p,i)=>{
    const line=played[i]
    if(line.recover) {
      p.recovered=true
      if(line.cards.length&&!line.cards[0].temporary){
        if(!p.stock.some(c=>c.id===line.cards[0].id))p.stock.push(line.cards[0])
      }
      else p.silver++
      line.effect+=line.cards.length&&!line.cards[0].temporary?' · 回收'+line.cards[0].name:' · 得 1 银'
    }
    const reward=text=>{
      line.effect=[line.effect,text].filter(Boolean).join(' · ')
      note(g,p.name+' '+text)
    }
    const has=key=>line.cards.some(c=>c.key===key)
    const other=group.indexOf(g.players[p.mode.partner])
    const learn=(q,c)=>{
      if(!c||c.temporary||q.stock.some(x=>x.id===c.id))return
      q.stock.push(c)
      reward(q.name+' 入库 · '+c.name)
    }
    const next=(q,c)=>{
      if(f.wave===f.count)return
      q.bag.push({...c,temporary:true})
      reward(q.name+' 下波可用'+c.name)
    }
    if(line.income){p.silver+=line.income;reward('守阴得 2 银')}
    if(has('secret')){
      if(p.sect===1&&p.charged)next(p,card('art',1))
      if(p.sect===2&&line.cards.some(c=>!isArt(c)))next(p,card('scheme',2))
      if(p.sect===3&&played.some((q,j)=>i!==j&&q.cards.some(isArt)))learn(p,card('art',3))
      if(p.sect===4&&other>=0)learn(group[other],played[other].cards[0])
      if(p.sect===5&&helpers===1){seized=true;p.silver+=e.silver;reward('截走 '+e.silver+' 银')}
    }
    if(has('seal')){
      if(p.sect===1)learn(p,line.cards.find(c=>c.key!=='seal'))
      if(p.sect===2&&line.cards.length===1)next(p,card('art',2))
      if(p.sect===4&&other>=0&&!played[other].cards.length)next(group[other],card('common',1))
    }
    if(has('finish')&&f.wave===f.count&&!extraTreasure){extraTreasure=true;reward('公池多一件宝藏')}
    if(has('crowd')&&helpers>=Math.min(3,g.players.length))next(p,card('common',2))
    if(has('salvage'))next(p,card('common',6))
    if(has('open')&&f.wave===1&&helpers===1)next(p,card('common',1))
    if(has('pair')&&helpers===2&&!needles){
      needles=true
      for(const [j,q] of group.entries())if(played[j].cards.length)next(q,card('common',6))
    }
    if(has('echo')){
      const weapon=line.cards.find(isArt)
      if(weapon)next(p,card(weapon.key,p.sect))
    }
    if(has('late')&&group.length<g.players.length&&!p.contract){
      p.contract=true;reward('追风索 · 接镖')
    }
    if(has('purse'))p.contract=true
    if(f.wave===f.count&&p.contract){
      const item=contact(g);p.items.push(item);reward('押镖成功 · '+item.name)
    }
    const keys=line.cards.map(c=>c.key)
    p.intel=p.withdraw=false
    const trick=line.cards.find(c=>!isArt(c)&&!c.temporary)
    if(p.relic==='沉香匣'&&!p.incenseUsed&&trick){
      p.incenseUsed=true
      reward('沉香匣')
      learn(p,trick)
    }
    const protect=q=>{
      const c=q.bag.find(x=>!x.temporary&&!x.protected&&x.id!==q.cache)
      if(c){c.protected=true;reward(q.name+' 护住 1 张余牌')}
    }
    if(g.round>=2&&!p.flowUsed){
      const style=styleIndex(p)
      const trigger=()=>{p.flowUsed=true;reward(insights[style][0])}
      const weapon=line.cards.find(c=>isArt(c)&&!c.temporary)
      const ordinary=row=>row.cards.find(c=>!c.temporary)
      const guard=()=>{p.guard=Math.min(6,p.guard+3);reward('护体恢复至 '+p.guard)}
      const cash=q=>{q.silver+=2;reward(q.name+' 得 2 银')}
      switch(style){
        case 0: if(p.mode.spend&&line.cards.some(isArt)){trigger();guard()}break
        case 1: if(helpers<group.length&&line.cards.some(isArt)){
          trigger();guard();group.forEach((q,j)=>{if(!played[j].cards.length)protect(q)})
        }break
        case 2: {
          const sword=line.cards.find(c=>c.key===(has('art')?'art':'line4'))
          if(line.hadQi&&sword&&!p.mode.hold&&(f.wave<f.count||!sword.temporary)){
            trigger()
            if(f.wave===f.count)learn(p,sword)
            else next(p,card('secret',1))
          }
          break
        }
        case 3: if(!keys.length&&line.hadQi){trigger();cash(p);protect(p)}break
        case 4: if(p.previous.length===1&&keys.length===1){
          trigger();if(ordinary(line))learn(p,ordinary(line));else cash(p)
        }break
        case 5: if(p.mode.spend===2&&weapon){trigger();learn(p,weapon)}break
        case 8: if(keys.length&&other>=0&&played[other].cards.length){
          trigger();learn(p,ordinary(line));learn(group[other],ordinary(played[other]))
        }break
        case 9: if(keys.length&&other>=0&&!played[other].cards.length){
          trigger();learn(p,ordinary(line));cash(group[other])
        }break
        case 10: if(group.length>1&&helpers===1&&weapon){trigger();learn(p,weapon)}break
      }
    }
    if(has('line3')&&p.mode.spend)for(const q of group)protect(q)
    if(has('line5'))next(p,card('line4'))
    if(has('line6')&&line.hadQi){p.silver+=2;reward('沧浪掌 · 得 2 银')}
    if(has('line8')&&keys.length===1)next(p,card('line8'))
    if((has('line10')&&p.mode.spend===2)||(has('line14')&&group.length<g.players.length))learn(p,trick)
    if(has('line12'))learn(p,line.cards.find(c=>c.key==='line12'&&c.id===p.cache))
    if(other>=0){
      const mate=group[other]
      if(has('line16')&&played[other].cards.length){
        next(p,card('common',2));next(mate,card('common',2))
      }
      if(has('line19')&&!played[other].cards.length){
        next(p,card('secret',4));next(mate,card('common',2))
      }
    }
    for(const effect of collect(p,keys)){
      const {name,action,bit}=effect
      if(bit)p.usedForms|=bit
      if(f.wave===f.count&&needsNext(action))continue
      reward(name)
      switch(action){
        case 'scheme': next(p,card('scheme',p.sect));break
        case 'save': protect(p);break
        case 'charge': p.charged=true;break
        case 'stockScheme': learn(p,card('scheme',p.sect));break
        case 'blade': p.blades=Math.min(2,p.blades+1);break
        case 'trick': learn(p,trick);break
        case 'beg':
          if(group.length===g.players.length){learn(p,card('scheme',p.sect));break}
          // 已有人离场，和灯下结缘一样直接结交。
        case 'friend': {
          const item=contact(g);p.items.push(item);reward('获得'+item.name);break
        }
        case 'copy': {
          const c=played.filter((_,j)=>i!==j).flatMap(q=>q.cards).find(c=>commonKeys.includes(c.key))
          learn(p,card('common',c?commonKeys.indexOf(c.key):2));break
        }
        case 'wind': next(p,card('common',1));if(other>=0)next(group[other],card('common',1));break
        case 'both': protect(p);if(other>=0&&played[other].cards.length)protect(group[other]);break
        case 'moon':
          if(helpers===1)learn(p,card('scheme',5))
          else if(f.wave<f.count){
            const [name,text,key]=tactics.find(t=>t[2]==='duel')
            next(p,{id:randomUUID(),name,text,key,source:'战术',type:'锦囊'})
          }
          break
        case 'switch': (helpers>1?next:learn)(p,card('seal',5));break
        case 'guard': p.guard=Math.min(6,p.guard+3);break
        case 'stockSecret': learn(p,card('secret',p.sect));break
        case 'stockArt': learn(p,line.cards.find(c=>c.key==='art'&&!c.temporary)??card('art',p.sect));break
        case 'stockSeal': learn(p,card('seal',p.sect));break
        case 'withdraw': if(f.wave===f.count)learn(p,card('scheme',5));else p.withdraw=true;break
        case 'stockDart': learn(p,card('common',6));break
        case 'relay':
          if(f.wave===f.count)learn(p,card('common',2))
          else for(const q of group)next(q,card('common',2))
          break
        case 'art': next(p,card('art',p.sect));break
        case 'intel': p.intel=true;break
        case 'pair': next(p,card('common',2));break
      }
    }
    if(f.wave===f.count&&keys.length===1){
      const saved=spare(p.bag,p.cache)
      if(saved){
        saved.protected=true
        reward('留一手 · 带回 1 张余牌')
      }
    }
    p.previous=keys
    if(line.earned&&!p.completed)line.effect=[line.effect,'师门完成 · 声望＋2'].filter(Boolean).join(' · ')
    awardMission(g,p,played[i].earned)
    const gain=Number(played[i].bond)+Number(f.wave===f.count&&played[i].cards.length>0)
    if(gain) {p.merit+=gain; note(g,p.name+' 声望＋'+gain)}
  })
  if(!seized)f.silver+=e.silver
  if(extraTreasure)f.items.push(prize('宝藏',pick(treasures),4))
  if(e.item) f.items.push(e.item)
  if(f.wave===f.count) {
    payout(g,group,true)
    finishSite(g)
  } else { f.next=g.peek??enemy(g,f.wave+1); stage(g,'retreat') }
}
function discardBag(p) {
  for(const c of p.bag)if(c.id===p.cache||c.protected)p.stock.push(c)
  for(const c of p.stock)delete c.protected
  p.cache=null
  p.bag=[]
}
function payout(g,group,finish,cleared=finish,blocked=false,intercept=0) {
  const f=g.fight
  const single=group.length===1
  const share=Math.floor(f.silver/(blocked?2:group.length))
  const extra=finish ? f.silver%group.length : 0
  const recipients=shuffle(group)
  f.silver-=share*group.length+extra
  const awards=recipients.map((p,i)=>({
    p, items:[], amount:share-intercept+(i<extra?1:0)+(!cleared && !single && p.share?2:0)+(!finish && single && p.steal?3:0)
  }))
  if((single&&!blocked) || finish) {
    shuffle(f.items).forEach((item,i)=>awards[i%awards.length].items.push(item))
    f.items=[]
  }
  for(const {p,items,amount} of awards) {
    p.silver+=amount
    p.items.push(...items)
    p.notice=(cleared?'通关':single?'独自撤出':'同时撤出')+' · '+amount+' 银 '+items.map(i=>i.name).join('、')
    note(g,p.name+' '+p.notice)
    p.active=false
    discardBag(p)
  }
}
function retreat(g) {
  const leaving=active(g).filter(p=>p.choice)
  const gifts=[]
  if(!leaving.length&&!g.fight.ding&&active(g).some(p=>p.relic==='青铜鼎')){
    g.fight.ding=true
    const item=prize('宝藏',pick(treasures),4)
    g.fight.items.push(item)
    gifts.push('青铜鼎 · 公池加入'+item.name)
  }
  for(const p of active(g)){
    if(!p.choice&&leaving.length&&p.relic==='龙纹印'&&!p.contract){
      p.contract=true;gifts.push(p.name+' 龙纹印接镖')
    }
    if(p.choice&&p.withdraw){p.stock.push(card('scheme',5));gifts.push(p.name+' 得夺宝令')}
    if(p.choice&&p.intel){
      const c=g.report.played.find(r=>r.name===p.name).cards.find(c=>c.key==='scout')
      if(!p.stock.some(x=>x.id===c.id))p.stock.push(c)
      gifts.push(p.name+' 收回听风令')
    }
  }
  const fake=active(g).find(p=>p.feint)
  const blocked=!!fake&&leaving.length===1
  if(fake)fake.silver--
  if(fake)gifts.push(fake.name+' 假退 −1 银'+(blocked?' · 拦下独吞':' · 落空'))
  if(!leaving.length&&active(g).some(p=>p.stay)){
    for(const p of active(g))p.bag.push({...card('common',0),temporary:true})
    gifts.push('压阵旗 · 全员获得临时开路烟')
  }
  for(const p of active(g)){
    const gift=exitGift(p,{stay:!p.choice,leave:p.choice,leaving:leaving.length,remaining:active(g).length-leaving.length})
    if(gift){
      p.silver+=gift
      gifts.push(p.name+' · '+paths[p.sect][2][0]+' 得 '+gift+' 银')
    }
  }
  for(const p of leaving)if(p.bet) {
    const net=leaving.length===1&&active(g).length>1?2*p.bet:-p.bet
    p.silver+=net
    note(g,p.name+' 押注'+(net>0?'赚 ':'亏 ')+Math.abs(net)+' 银')
  }
  for(const p of leaving)awardMission(g,p,mission(p.sect,{leave:true,leaving:leaving.length,remaining:active(g).length-leaving.length}))
  const clash=g.players.length===2&&leaving.length===2
  let oriole=null
  for(const p of active(g)){
    const {cards,partner}=g.report.played.find(r=>r.name===p.name)
    const has=k=>cards.some(c=>c.key===k)
    if(has('oriole')&&!p.choice&&leaving.length===1)oriole=p
    if(has('scraps')&&!p.choice&&leaving.length){
      p.bag.push({...card('art',p.sect),temporary:true})
      gifts.push(p.name+' 拾荒得临时游龙杖')
    }
    if(g.round>=2&&!p.flowUsed){
      const style=styleIndex(p)
      const trigger=()=>{p.flowUsed=true;gifts.push(p.name+' · '+insights[style][0])}
      if(style===6&&p.choice&&leaving.length>1){
        trigger()
        for(const c of p.bag)if(!c.temporary)c.protected=true
      }
      if(style===7&&!p.choice&&leaving.length){
        trigger()
        if(p.contract){p.bag.push({...card('common',1),temporary:true});gifts.push('得临时追风索')}
        else p.contract=true
      }
      if(style===11&&p.feint&&!leaving.length){
        trigger();p.silver++
        p.bag.push({...card('art',5),temporary:true});gifts.push('返还 1 银，得临时孤月斩')
      }
    }
    const mate=g.players[partner]
    const only=g.report.played.filter(r=>r.cards.length).length===1
    if((has('line13')&&p.choice&&leaving.length>1)||(has('line20')&&only&&p.choice&&leaving.length===1&&active(g).length>1)){
      const item=contact(g);p.items.push(item);gifts.push(p.name+' 获得'+item.name)
    }
    if(has('line15')&&!p.choice&&leaving.length){
      p.bag.push({...card('line14'),temporary:true},{...card('scheme',3),temporary:true})
      gifts.push(p.name+' 百衲袋 · 得临时赶狗棒和分金帖')
    }
    if(has('line17')&&mate&&!mate.choice&&!p.choice&&g.report.played.some(r=>r.name===mate.name&&r.cards.length)){
      p.silver+=2;mate.silver+=2;gifts.push('并蒂莲 · '+p.name+'和'+mate.name+' 各得 2 银')
    }
    if(has('line21')&&only&&!p.choice){
      p.bag.push({...card('secret',5),temporary:true});gifts.push(p.name+' 夜行衣 · 得临时截月刀')
    }
    if(has('line23')&&!leaving.length&&!p.contract){p.contract=true;gifts.push(p.name+' 空城计接镖')}
    if(has('ferry')&&mate&&mate.choice!==p.choice){
      const [out,stay]=p.choice?[p,mate]:[mate,p]
      const saved=spare(out.bag,out.cache)
      if(saved)saved.protected=true
      const c=card('secret',stay.sect)
      stay.bag.push({...c,temporary:true})
      gifts.push('同渡 · '+stay.name+' 得临时'+c.name+(saved?'，'+out.name+' 保一张余牌':''))
    }
    if(p.choice&&(has('escape')||has('line21')&&only)){
      const saved=p.bag.filter(c=>!c.temporary)
      p.stock.push(...saved)
      p.bag=[]
      gifts.push(p.name+(has('escape')?' 归鞘':' 夜行衣')+' · 收回 '+saved.length+' 张')
    }
    if(!p.choice&&leaving.length&&active(g).length===leaving.length+1&&cards.some(c=>c.key==='duel')){
      const c=card('art',p.sect)
      p.bag.push({...c,temporary:true})
      gifts.push(p.name+' 独守 · 得临时'+c.name)
    }
  }
  // Take only the withdrawing player's pool share, never a wager or personal silver.
  const take=oriole?Math.min(2,Math.floor(g.fight.silver/(blocked?2:1))):0
  if(oriole){
    oriole.silver+=take
    gifts.push(oriole.name+' 黄雀在后 · 截走 '+take+' 银')
  }
  if(leaving.length)payout(g,leaving,!clash&&leaving.length===active(g).length,false,blocked,take)
  const thief=leaving.find(p=>p.sect===3&&g.report.played.some(r=>r.name===p.name&&r.cards.some(c=>c.key==='seal')))
  if(thief&&leaving.length>1&&g.fight.silver){
    const take=Math.min(2,g.fight.silver)
    g.fight.silver-=take;thief.silver+=take
    gifts.push(thief.name+' 顺手取走 '+take+' 银')
  }
  if(clash){
    g.fight.items=[]
    g.fight.silver=0
    gifts.push('双退失宝 · 未分奖励散失')
  }
  for(const p of g.players)p.feint=false
  g.fight.reveal='撤出：'+(leaving.map(p=>p.name).join('、')||'无人')+' ｜ 继续：'+(active(g).map(p=>p.name).join('、')||'无人')
  if(gifts.length)g.fight.reveal+=' ｜ '+gifts.join('、')
  note(g,g.fight.reveal)
  if(active(g).length) {
    const f=g.fight
    f.wave++; f.enemy=f.next; f.next=null; scout(g)
    stage(g,'fight')
  }
  else finishSite(g)
}
function finishSite(g) {
  for(const p of g.players) discardBag(p)
  stage(g,'result')
}
export function startMarket(g) {
  g.fight=null
  g.report=null
  for(const p of g.players) {
    p.active=false
    p.notice=''
  }
  g.market=[contact(g),contact(g),loot(),loot(),prize('姻缘',pick(romances),2),
    ...(g.round===ages.length-1?[contact(g),loot(),prize('姻缘',pick(romances),2)]:shuffle(indices(common.length)).slice(0,3).map(i=>card('common',i)))].map(item=>({...item,price:({人脉:5,宝藏:6,公共秘籍:7,姻缘:4,锦囊:2})[item.type]}))
  stage(g,'market')
}
function bill(p,items) {
  return items.reduce((sum,i)=>sum+i.price,0)
}
function market(g) {
  for(const p of shuffle(g.players)) {
    const taken=g.market.filter(i=>p.choice.includes(i.id))
    const price=bill(p,taken)
    p.silver-=price
    for(const item of taken) (item.type==='锦囊'?p.stock:p.items).push(item)
    g.market=g.market.filter(i=>!taken.includes(i))
    if(taken.length) note(g,p.name+' 花 '+price+' 银买下 '+taken.map(i=>i.name).join('、'))
    p.notice=taken.length?'购入 '+taken.map(i=>i.name).join('、'):'未购入商品'
    if(p.choice.length>taken.length) p.notice+=' · 部分商品被抢先买走'
  }
  g.market=[]
  for(const p of g.players)p.event=p.events.pop()
  stage(g,'event')
}
function events(g) {
  for(const p of shuffle(g.players)) {
    const [name,,first,,second,,cost,key]=encounters[p.event]
    let detail=''
    const give=item=>{p.items.push(item);detail=item.name}
    if(!p.choice){
      const silver=key==='bank'?2+Math.floor(p.bank/3):({friend:4,love:3,book:5,honor:3,skill:4,host:4})[key]
      if(silver){p.silver+=silver;detail='得 '+silver+' 银'}
      else {p.merit++;detail='声望＋1'}
    } else {
      p.silver-=cost
      switch(key){
        case 'friend': case 'host': give(contact(g));break
        case 'love': case 'stone': give(prize('姻缘',pick(romances),2));break
        case 'risk':
          if(randomInt(2)){p.silver++;detail='得 1 银';break}
          give(prize('宝藏',pick(treasures),4));break
        case 'treasure': give(prize('宝藏',pick(treasures),4));break
        case 'book': give(prize('公共秘籍',pick(books),5));break
        case 'honor': p.merit+=2;detail='声望＋2';break
        case 'bank': p.merit++;detail='声望＋1';break
        case 'skill':
          if(g.round===ages.length-1){p.merit++;detail='末轮折算声望＋1'}
          else {const c=g.skillGift?.()??card('secret',p.sect);p.stock.push(c);detail=c.name}
          break
      }
      if(['skill','host','stone'].includes(key)){p.merit++;detail+=' · 声望＋1'}
      if(cost)detail='付 '+cost+' 银 · '+detail
    }
    const result=name+' · '+(p.choice?second:first)+' · '+detail
    p.notice=result
    note(g,p.name+' '+result)
    p.event=null
  }
  stage(g,'eventResult')
}
function score(g) {
  g.points=g.players.map((p,id)=>{
    const count=t=>p.items.filter(i=>i.type===t).length
    const friends=count('人脉')*3
    const lootScore=count('宝藏')*4+count('公共秘籍')*5
    const love=count('姻缘')*2
    const extra=p.merit
    const debt=Math.max(0,p.debt-p.bank-p.silver)
    return {id,friends,loot:lootScore,love,extra,debt,total:friends+lootScore+love+extra-debt,items:p.items}
  }).sort((a,b)=>b.total-a.total)
  stage(g,'end')
}
function advance(g) {
  switch(g.phase) {
    case 'choose':
      g.pool=shuffle(heroes)
      startRound(g)
      break
    case 'supply':
      for(const p of g.players){
        if(p.mode.grow!=null){
          p.growth[p.mode.grow]++
          note(g,p.name+' 修炼'+stats[p.mode.grow]+' ＋1')
        }
        if(p.mode.core)p.core=p.mode.core
      }
      if(g.round===1||g.round===3)for(const p of g.players){
        p.mastered=g.round===1?1<<p.choice:3
        note(g,p.name+' 精进'+(g.round===3?'两门武功':p.choice?variants[p.sect][0]:schools[p.sect].art))
      }
      if(studying(g))for(const p of g.players) {
        p.training[p.choice]++
        note(g,p.name+' 修习'+paths[p.sect][p.choice][0]+' · 第 '+p.training[p.choice]+' 重')
      }
      g.order=shuffle(indices(6)).slice(0,3); startSite(g); break
    case 'pack':
      for(const p of g.players){
        if(p.relic)note(g,p.name+' 携带'+p.relic)
        if(p.relic==='玄铁剑')p.bag.push({...card('secret',p.sect),temporary:true})
      }
      scout(g); stage(g,'fight'); break
    case 'fight': fight(g); break
    case 'retreat': retreat(g); break
    case 'result':
      g.slot++
      if(g.slot===3) startMarket(g)
      else startSite(g)
      break
    case 'market': market(g); break
    case 'event': events(g); break
    case 'eventResult':
      if(g.round+1===ages.length) score(g)
      else {g.round++; startRound(g)}
  }
}
export function required(g,p) {
  return !['lobby','end'].includes(g.phase) && (!['fight','retreat'].includes(g.phase) || p.active)
}
export function act(g,p,d) {
  check(d.step===g.step,'阶段已更新，请重新操作')
  if(g.phase==='lobby') {
    check(g.players[0]===p && g.players.length>=2,'房主可在 2～4 人时开局')
    stage(g,'choose')
  } else if(g.phase==='end') {
    check(g.players[0]===p,'请等房主重新开局')
    for(const q of g.players) Object.assign(q,player(q.name),{token:q.token})
    Object.assign(g,{round:0,slot:0,log:[],pool:[],order:[],market:[],fight:null,report:null,points:null})
    stage(g,'choose')
  } else {
    check(required(g,p) && !p.done,'本阶段已提交或正在等待其他玩家')
    if(g.phase==='choose') {
      check(Number.isInteger(d.sect) && schools[d.sect] && !g.players.some(q=>q.sect===d.sect),'门派已被选择，请另选一派')
      check([0,1].includes(d.lineage??0),'请选择本门流派')
      p.lineage=d.lineage??0
      p.sect=d.sect
    } else if(g.phase==='supply') supply(g,p,d)
    else if(['pack','fight','market'].includes(g.phase)) {
      const allowed=g.phase==='pack'?p.stock:g.phase==='fight'?p.bag:g.market
      const limit=g.phase==='pack'?(p.sect===3?4:3):2
      check(Array.isArray(d.ids) && d.ids.length<=limit && new Set(d.ids).size===d.ids.length &&
        d.ids.every(id=>allowed.some(i=>i.id===id)),'选择无效或超出上限')
      if(g.phase==='pack') {
        check(d.cache==null||(p.sect===3&&d.ids.includes(d.cache)),'只能藏一张已带入的牌')
        check(d.pin==null||typeof d.pin==='boolean'&&(!d.pin||d.ids.length>=2),'请至少选两张牌再收藏')
        const item=p.items.find(c=>c.type==='宝藏'&&c.id===d.relic&&!c.used)
        check(d.relic==null||item,'只能携带本轮未用过的自有宝藏')
        if(item){item.used=true;p.relic=item.name}
        p.cache=d.cache??null
        p.bag=p.stock.filter(c=>d.ids.includes(c.id))
        for(const c of p.bag)delete c.protected
        p.lastPacked=p.bag.filter(c=>c.bound).map(c=>c.id)
        if(p.bag.length>=2){
          const combo=p.bag.map(c=>c.key).sort()
          if(d.pin)p.pinned=combo
          p.presets=[combo,...p.presets.filter(keys=>keys.join()!==combo.join())].slice(0,3)
        }
        p.stock=p.stock.filter(c=>!d.ids.includes(c.id))
      } else if(g.phase==='fight') {
        const {spend=0,hold=false,partner=null}=d
        const allowedSpend=p.sect===0?[0,3,6].filter(x=>x<=p.guard):p.sect===2?[0,1,2].filter(x=>x<=p.blades):[0]
        check(allowedSpend.includes(spend),'内力或剑意不足')
        check(hold===false||(hold===true&&p.sect===1&&p.charged&&p.bag.some(c=>d.ids.includes(c.id)&&c.key==='art')),'守阴须蓄气并出剑')
        check(partner===null||(p.sect===4&&Number.isInteger(partner)&&g.players[partner]?.active&&g.players[partner]!==p),'搭档须为另一位在场侠客')
        p.mode={spend,hold,partner}
      } else if(g.phase==='market') check(bill(p,allowed.filter(i=>d.ids.includes(i.id)))<=p.silver,'现银不足')
      p.choice=d.ids
    } else if(g.phase==='event') {
      check([0,1].includes(d.option),'请选择奇遇行动')
      check(!d.option||p.silver>=encounters[p.event][6],'现银不足')
      p.choice=d.option
    } else if(g.phase==='retreat') {
      check(typeof d.leave==='boolean')
      const bet=d.bet??0
      check(bet===0||(p.sect===5&&d.leave&&active(g).length>1&&[1,2].includes(bet)&&bet<=p.silver),'押银无效')
      check(!d.feint||(p.silver>=1&&p.bait&&!d.leave&&p.sect===5),'无法假退')
      p.feint=!!d.feint
      p.bet=bet
      p.choice=d.leave
    }
    p.done=true
    if(g.players.every(q=>!required(g,q)||q.done)) advance(g)
  }
  g.revision++
}
export function view(g,p) {
  const {code,phase,step,revision,round,slot,log,order,market,fight,report,points}=g
  return {lastSite:g.solo&&['pack','market'].includes(phase)?g.lastSite:null,solo:!!g.solo,recap:g.solo&&phase==='result'?g.recap:[],code,phase,step,revision,round,slot,log,order,market,fight,report,points,
    me:g.players.indexOf(p),deck:p.deck,presets:p.presets,pinned:p.pinned,core:p.core,stock:p.stock,bag:p.bag,items:p.items,bank:p.bank,debt:p.debt,
    peek:phase==='fight'&&p.active&&canScout(p)?g.peek:null,intel:p.intel,withdraw:p.withdraw,bait:p.bait,contract:p.contract,event:p.event,choice:p.choice,cache:p.cache,mode:p.mode,bet:p.bet,notice:p.notice,base:fight?strength(g):null,
    players:g.players.map(q=>({name:q.name,growth:q.growth,flowUsed:q.flowUsed,lineage:q.lineage,mastered:q.mastered,usedForms:q.usedForms,previous:q.previous,relic:phase==="pack"&&p!==q?null:q.relic,sect:q.sect,training:q.training,recovered:q.recovered,merit:q.merit,completed:q.completed,guard:q.guard,blades:q.blades,charged:q.charged,done:q.done,active:q.active,required:required(g,q),
      silver:q.silver,online:Date.now()-q.lastSeen<15000}))}
}
