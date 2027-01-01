import {randomInt,randomUUID} from 'node:crypto'
import {ages, heroes, sites, stats, sects, schools, paths, studyRounds, exitGift, common, resolveStyle, mission, enemyBonus, patterns, enemies, treasures, books, romances, personal} from './content.mjs'

const pick = array => array.length ? array[randomInt(array.length)] : undefined
const shuffle = array => {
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
  const school=schools[index]
  const [name,text]=key==='common'?common[index]:[school[key],school[key+'Text']]
  return {id:randomUUID(),type:key==='art'?'武功':'锦囊',name,text,
    key:key==='common'?['open','late','pair'][index]:key,source:key==='common'?'江湖':sects[index]}
}
function prize(type,name,points) { return {id:randomUUID(),type,name,points} }
function contact(g) {
  const h = g.pool.pop()
  return h ? {...prize('人脉',h.name,3),sect:h.sect} : prize('宝藏',pick(treasures),4)
}
function loot() { return Math.random()<.5 ? prize('宝藏',pick(treasures),4) : prize('公共秘籍',pick(books),5) }
function player(name) {
  return {name,token:randomUUID(),sect:null,training:[0,0,0],recovered:false,merit:0,completed:false,guard:0,blades:0,cache:null,mode:{},bet:0,charged:false,share:false,steal:false,stock:[],bag:[],items:[],silver:5,bank:0,debt:0,
    active:false,done:false,choice:null,notice:'',lastSeen:Date.now()}
}
export function create(code) {
  return {code,players:[],phase:'lobby',step:0,revision:0,round:0,slot:0,log:[],pool:[],order:[],
    market:[],fight:null,report:null,points:null}
}
export function join(g,name) {
  check(g.phase==='lobby','对局已经开始')
  check(g.players.length<6,'房间已满')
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
function startRound(g) {
  g.market=[]
  g.fight=null
  g.report=null
  g.order=[]
  g.slot=0
  for(const p of g.players) {
    p.active=false
    p.notice=''
    p.completed=false
  }
  note(g,ages[g.round]+' 岁 · 第 '+(g.round+1)+' 轮开始')
  stage(g,'supply')
}
function supply(g,p,d) {
  check(Number.isInteger(d.focus)&&common[d.focus],'请选择江湖锦囊')
  if(studying(g))check([0,1,2].includes(d.training)&&p.training[d.training]<2,'请选择修习方向')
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
  if(studying(g))p.choice=d.training
  for(let i=0;i<2;i++)p.stock.push(card('art',p.sect),card('scheme',p.sect),card('common',d.focus))
}
function enemy(g,wave) {
  const attr=(g.order[g.slot]+wave-1)%3
  return {name:pick(enemies),pattern:pick(patterns),need:[{attr,value:5+wave}],min:1,silver:2+wave,
    item:wave===1?(g.order[g.slot]<3?contact(g):loot()):loot()}
}
function startSite(g) {
  g.recap=[]
  const [name,...stories]=sites[g.order[g.slot]]
  g.fight={name,story:pick(stories),wave:1,count:g.slot===2?3:2,silver:0,items:[],enemy:enemy(g,1),next:null}
  g.report=null
  for(const p of g.players) Object.assign(p,{active:true,recovered:false,bag:[],notice:'',cache:null,charged:false,share:false,steal:false})
  stage(g,'pack')
}
function strength(g) {
  const values=[0,0,0]
  for(const p of active(g)) {
    for(let i=0;i<3;i++)values[i]+=4
    values[schools[p.sect].attr]++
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
    const move=resolveStyle(p,cards,{...p.mode,partnerPlayed,wave:f.wave,left:g.players.length-group.length,helpers:helpers-Number(cards.length>0)})
    totals[e.need[0].attr]+=move.power
    const earned=mission(p.sect,{guard:p.mode.spend,partnerPlayed,charged:p.charged&&!p.mode.hold,art:cards.some(c=>c.key==='art'),
      trick:cards.some(c=>c.key!=='art'),played:cards.length>0,helpers:helpers-Number(cards.length>0)})
    Object.assign(p,{guard:move.guard,blades:move.blades,charged:move.charged,share:move.share,steal:move.steal})
    const action=partner?'结伴 '+partner.name+(partnerPlayed?' · 应招':' · 落空'):p.mode.hold?'守阴':p.mode.spend?(p.sect===0?'护体':'剑意')+' −'+p.mode.spend:''
    return {name:p.name,cards,action,effect:move.effect,recover:move.recover,income:move.income,earned:!!earned,power:move.power,bond:move.bond}
  })
  const bonus=enemyBonus(e.pattern,helpers,group.length)
  totals[e.need[0].attr]+=bonus
  const win=group.length>=e.min && e.need.every(n=>totals[n.attr]>=n.value*group.length)
  g.report={wave:f.wave,win,bonus,played,totals,count:group.length}
  const summary=f.name+' · 第 '+f.wave+' 波 '+e.name+' · '+(win?'击败':'败退')+' · '+stats.map((s,i)=>s+(totals[i]/group.length).toFixed(1)).join(' ')
  note(g,summary)
  if(!win) {
    note(g,'本场未领取的 '+f.silver+' 银、'+f.items.length+' 件物品全部失去')
    f.items=[]
    f.silver=0
    finishSite(g)
    return
  }
  group.forEach((p,i)=>{
    const line=played[i]
    if(line.recover) {
      p.recovered=true
      if(line.cards.length)p.stock.push(line.cards[0])
      else p.silver++
      line.effect+=line.cards.length?' · 回收'+line.cards[0].name:' · 得 1 银'
    }
    if(played[i].income){p.silver+=played[i].income; note(g,p.name+' 守阴得 2 银')}
    awardMission(g,p,played[i].earned)
    const gain=Number(played[i].bond)+Number(f.wave===f.count&&played[i].cards.length>0)
    if(gain) {p.merit+=gain; note(g,p.name+' 声望＋'+gain)}
  })
  f.silver+=e.silver
  if(e.item) f.items.push(e.item)
  if(f.wave===f.count) {
    payout(g,group,true)
    finishSite(g)
  } else { f.next=enemy(g,f.wave+1); stage(g,'retreat') }
}
function discardBag(p) {
  const saved=p.bag.find(c=>c.id===p.cache)
  if(saved)p.stock.push(saved)
  p.cache=null
  p.bag=[]
}
function payout(g,group,finish,cleared=finish) {
  const f=g.fight
  const single=group.length===1
  const share=Math.floor(f.silver/group.length)
  const extra=finish ? f.silver%group.length : 0
  const recipients=shuffle(group)
  f.silver-=share*group.length+extra
  const awards=recipients.map((p,i)=>({
    p, items:[], amount:share+(i<extra?1:0)+(!cleared && !single && p.share?2:0)+(!finish && single && p.steal?3:0)
  }))
  if(single || finish) {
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
  if(leaving.length) payout(g,leaving,leaving.length===active(g).length,false)
  g.fight.reveal='撤出：'+(leaving.map(p=>p.name).join('、')||'无人')+' ｜ 继续：'+(active(g).map(p=>p.name).join('、')||'无人')
  if(gifts.length)g.fight.reveal+=' ｜ '+gifts.join('、')
  note(g,g.fight.reveal)
  if(active(g).length) {
    const f=g.fight
    f.wave++; f.enemy=f.next; f.next=null
    stage(g,'fight')
  }
  else finishSite(g)
}
function finishSite(g) {
  for(const p of g.players) discardBag(p)
  stage(g,'result')
}
function startMarket(g) {
  g.fight=null
  g.report=null
  for(const p of g.players) {
    p.active=false
    p.notice=''
  }
  g.market=[contact(g),contact(g),loot(),loot(),prize('姻缘',pick(romances),2),
    ...(g.round===ages.length-1?[contact(g),loot(),prize('姻缘',pick(romances),2)]:indices(3).map(i=>card('common',i)))].map(item=>({...item,price:({人脉:5,宝藏:6,公共秘籍:7,姻缘:4,锦囊:2})[item.type]}))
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
  stage(g,'event')
}
function events(g) {
  for(const p of shuffle(g.players)) {
    const n=randomInt(personal.length)
    let detail=''

    const give=item=>{p.items.push(item);detail='获得 '+item.name}
    switch(n) {
      case 0: give(contact(g)); break
      case 1: p.silver+=3; detail='获得 3 银'; break
      case 2: p.merit++; detail='声望＋1'; break
      case 3: p.silver+=2+Math.floor(p.bank/3); detail='获得 '+(2+Math.floor(p.bank/3))+' 银'; break
      case 4: give(prize('姻缘',pick(romances),2)); break
      case 5: {
        const lost=p.stock.pop()
        p.silver+=3
        detail=(lost?'弃掉 '+lost.name+'，':'')+'获得 3 银'
        break
      }
      case 6: p.stock.push(card('art',p.sect)); detail='获得一本同门武功'; break
      case 7: p.silver=Math.max(0,p.silver-2); detail='损失至多 2 银'; break
      case 8: give(loot()); break
      case 9: {
        const debt=Math.min(p.silver,p.debt,3)
        p.silver-=debt
        p.debt-=debt
        detail=debt?'偿还 '+debt+' 银':'没有可偿还的欠款'
      }
    }
    p.notice=(p.notice?p.notice+' ｜ ':'')+personal[n]+' · '+detail
    note(g,p.name+' '+personal[n]+' · '+detail)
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
      if(studying(g))for(const p of g.players) {
        p.training[p.choice]++
        note(g,p.name+' 修习'+paths[p.sect][p.choice][0]+' · 第 '+p.training[p.choice]+' 重')
      }
      g.order=shuffle(indices(6)).slice(0,3); startSite(g); break
    case 'pack': stage(g,'fight'); break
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
    check(g.players[0]===p && g.players.length>=4,'房主可在 4～6 人时开局')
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
      p.sect=d.sect
    } else if(g.phase==='supply') supply(g,p,d)
    else if(['pack','fight','market'].includes(g.phase)) {
      const allowed=g.phase==='pack'?p.stock:g.phase==='fight'?p.bag:g.market
      const limit=g.phase==='pack'?(p.sect===3?4:3):2
      check(Array.isArray(d.ids) && d.ids.length<=limit && new Set(d.ids).size===d.ids.length &&
        d.ids.every(id=>allowed.some(i=>i.id===id)),'选择无效或超出上限')
      if(g.phase==='pack') {
        check(d.cache==null||(p.sect===3&&d.ids.includes(d.cache)),'只能藏一张已带入的牌')
        p.cache=d.cache??null
        p.bag=p.stock.filter(c=>d.ids.includes(c.id))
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
    } else if(g.phase==='retreat') {
      check(typeof d.leave==='boolean')
      const bet=d.bet??0
      check(bet===0||(p.sect===5&&d.leave&&active(g).length>1&&[1,2].includes(bet)&&bet<=p.silver),'押银无效')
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
  return {solo:!!g.solo,recap:g.solo&&phase==='result'?g.recap:[],code,phase,step,revision,round,slot,log,order,market,fight,report,points,
    me:g.players.indexOf(p),stock:p.stock,bag:p.bag,items:p.items,bank:p.bank,debt:p.debt,
    choice:p.choice,cache:p.cache,mode:p.mode,bet:p.bet,notice:p.notice,base:fight?strength(g):null,
    players:g.players.map(q=>({name:q.name,sect:q.sect,training:q.training,recovered:q.recovered,merit:q.merit,completed:q.completed,guard:q.guard,blades:q.blades,charged:q.charged,done:q.done,active:q.active,required:required(g,q),
      silver:q.silver,online:Date.now()-q.lastSeen<15000}))}
}
