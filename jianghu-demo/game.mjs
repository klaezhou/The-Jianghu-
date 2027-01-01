import {randomInt,randomUUID} from 'node:crypto'
import {ages, heroes, sites, stats, sects, manuals, tricks, tools, enemies, treasures, books, romances, personal} from './content.mjs'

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
function card(type,index) {
  const skill = type === '武功'
  const attr = skill ? index%3 : index
  return {id:randomUUID(),type, name:pick((skill?manuals:tricks)[index]),
    source:(skill?sects:tools)[index], attr, value:skill?4:3}
}
function prize(type,name,points) { return {id:randomUUID(),type,name,points} }
function contact(g) {
  const h = g.pool.pop()
  return h ? {...prize('人脉',h.name,3),sect:h.sect} : prize('宝藏',pick(treasures),4)
}
function loot() { return Math.random()<.5 ? prize('宝藏',pick(treasures),4) : prize('公共秘籍',pick(books),5) }
function player(name) {
  return {name,token:randomUUID(),hero:null,stock:[],bag:[],items:[],silver:5,bank:0,debt:0,
    active:false,done:false,choice:null,notice:'',lastSeen:Date.now()}
}
export function create(code) {
  return {code,players:[],phase:'lobby',step:0,revision:0,round:0,slot:0,log:[],pool:[],order:[],
    market:[],fight:null,report:null,points:null}
}
export function join(g,name) {
  check(g.phase==='lobby','对局已经开始')
  check(g.players.length<6,'房间已满')
  check(typeof name==='string' && name.trim().length>0 && name.trim().length<=12,'昵称须为 1～12 个字符')
  check(!g.players.some(p=>p.name===name.trim()),'昵称已被使用')
  const p = player(name.trim())
  g.players.push(p)
  g.revision++
  return p.token
}
const hero = p => heroes[p.hero]
const active = g => g.players.filter(p=>p.active)
const note = (g,msg) => {
  g.log.unshift(msg)
  g.log.length = Math.min(g.log.length,60)
}
function stage(g,phase) {
  g.phase=phase
  g.step++
  for (const p of g.players) {
    p.done=false
    p.choice=null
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
  }
  note(g,ages[g.round]+' 岁 · 第 '+(g.round+1)+' 轮开始')
  stage(g,'supply')
}
function supply(p,d) {
  check(Number.isInteger(d.sect) && d.sect>=0 && d.sect<6)
  check(Array.isArray(d.types) && [1,2].includes(d.types.length) && new Set(d.types).size===d.types.length &&
    d.types.every(v=>Number.isInteger(v) && v>=0 && v<3),'请选择一至两类锦囊')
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
  for(let i=0;i<(hero(p).talent===4?3:2);i++) p.stock.push(card('武功',d.sect))
  for(let i=0;i<3;i++) p.stock.push(card('锦囊',d.types[i%d.types.length]))
}
function startSite(g) {
  const [name,...stories]=sites[g.order[g.slot]]
  g.fight={name, story:pick(stories), wave:0, count:2+randomInt(2), silver:0,items:[],enemy:null}
  g.report=null
  for(const p of g.players) {
    p.active=true
    p.bag=[]
    p.notice=''
  }
  stage(g,'pack')
}
function nextEnemy(g) {
  const f=g.fight
  f.wave++
  const attr=randomInt(3)
  const need=[{attr,value:4+f.wave}]
  if(f.wave>1 && randomInt(2)) need.push({attr:(attr+1+randomInt(2))%3,value:4+f.wave})
  f.enemy={name:pick(enemies),need,min:1+randomInt(Math.min(f.wave,g.players.length)),
    silver:2+f.wave, item:f.wave===1?null:randomInt(2)?loot():contact(g)}
  stage(g,'fight')
}
function strength(g) {
  const values=[0,0,0]
  for(const p of active(g)) {
    const h=hero(p)
    h.base.forEach((v,i)=>values[i]+=v)
    values[h.aura]+=1
  }
  return values
}
function fight(g) {
  const f=g.fight
  const group=active(g)
  const totals=strength(g)
  const played=[]
  for(const p of group) {
    const cards=p.bag.filter(c=>p.choice.includes(c.id))
    p.bag=p.bag.filter(c=>!p.choice.includes(c.id))
    for(const c of cards) totals[c.attr]+=c.value
    played.push({name:p.name,cards})
  }
  const e=f.enemy
  const win=group.length>=e.min && e.need.every(n=>totals[n.attr]>=n.value*group.length)
  g.report={win,played,totals,count:group.length}
  const summary=f.name+' · 第 '+f.wave+' 波 '+e.name+' · '+(win?'击败':'败退')+' · '+stats.map((s,i)=>s+(totals[i]/group.length).toFixed(1)).join(' ')
  note(g,summary)
  if(!win) {
    note(g,'本场未领取的 '+f.silver+' 银、'+f.items.length+' 件物品全部失去')
    f.items=[]
    f.silver=0
    finishSite(g)
    return
  }
  f.silver+=e.silver
  if(e.item) f.items.push(e.item)
  if(f.wave===f.count) {
    payout(g,group,true)
    finishSite(g)
  } else stage(g,'retreat')
}
function payout(g,group,finish,cleared=finish) {
  const f=g.fight
  const single=group.length===1
  const share=Math.floor(f.silver/group.length)
  const extra=finish ? f.silver%group.length : 0
  const recipients=shuffle(group)
  f.silver-=share*group.length+extra
  const awards=recipients.map((p,i)=>({
    p, items:[], amount:share+(i<extra?1:0)+(cleared && hero(p).talent===1?1:0)+(!finish && single && hero(p).talent===0?2:0)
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
    p.bag=[]
  }
}
function retreat(g) {
  const leaving=active(g).filter(p=>p.choice)
  if(leaving.length) payout(g,leaving,leaving.length===active(g).length,false)
  if(active(g).length) nextEnemy(g)
  else finishSite(g)
}
function finishSite(g) {
  for(const p of g.players) p.bag=[]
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
    ...indices(3).map(i=>card('锦囊',i))].map(item=>({...item,price:({人脉:5,宝藏:6,公共秘籍:7,姻缘:4,锦囊:2})[item.type]}))
  stage(g,'market')
}
function bill(p,items) {
  return items.reduce((sum,i)=>sum+i.price,0)-(items.length && hero(p).talent===3?1:0)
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
    const other=pick(g.players.filter(q=>q!==p))
    const give=item=>{p.items.push(item);detail='获得 '+item.name}
    switch(n) {
      case 0: give(contact(g)); break
      case 1: {
        const item=pick(other.items.filter(i=>['宝藏','公共秘籍'].includes(i.type)))
        if(item) {
          p.silver=0
          other.items=other.items.filter(i=>i!==item)
          p.items.push(item)
          detail='失去现银，取走 '+other.name+' 的 '+item.name
        } else detail=other.name+' 没有战利品，交易落空'
        break
      }
      case 2: p.stock=[]; give(prize('公共秘籍',pick(books),5)); detail='弃掉全部武功与锦囊，'+detail; break
      case 3: p.silver+=2+Math.floor(p.bank/3); detail='获得 '+(2+Math.floor(p.bank/3))+' 银'; break
      case 4: give(prize('姻缘',pick(romances),2)); break
      case 5: {
        const lost=p.stock.pop()
        p.silver+=3
        detail=(lost?'弃掉 '+lost.name+'，':'')+'获得 3 银'
        break
      }
      case 6: p.stock.push(card('武功',hero(p).sect)); detail='获得一本同门武功'; break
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
    const h=hero(p)
    const count=t=>p.items.filter(i=>i.type===t).length
    const friends=count('人脉')*3
    const lootScore=count('宝藏')*4+count('公共秘籍')*5
    const love=count('姻缘')*2
    const extra=[p.items.filter(i=>i.type==='人脉' && i.sect===h.sect).length*2,count('宝藏'),
      count('公共秘籍')*2,love,Math.floor(count('人脉')/2)][h.bonus]
    const debt=Math.max(0,p.debt-p.bank-p.silver)
    return {id,friends,loot:lootScore,love,extra,debt,total:friends+lootScore+love+extra-debt,items:p.items}
  }).sort((a,b)=>b.total-a.total)
  stage(g,'end')
}
function advance(g) {
  switch(g.phase) {
    case 'choose':
      g.pool=shuffle(heroes.filter(h=>!g.players.some(p=>p.hero===h.id)))
      startRound(g)
      break
    case 'supply': g.order=shuffle(indices(6)); startSite(g); break
    case 'pack': nextEnemy(g); break
    case 'fight': fight(g); break
    case 'retreat': retreat(g); break
    case 'result':
      g.slot++
      if(g.slot===6) startMarket(g)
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
      check(Number.isInteger(d.hero) && heroes[d.hero] && !g.players.some(q=>q.hero===d.hero),'角色已被选择')
      p.hero=d.hero
    } else if(g.phase==='supply') supply(p,d)
    else if(['pack','fight','market'].includes(g.phase)) {
      const allowed=g.phase==='pack'?p.stock:g.phase==='fight'?p.bag:g.market
      const limit=g.phase==='pack'?(hero(p).talent===2?4:3):2
      check(Array.isArray(d.ids) && d.ids.length<=limit && new Set(d.ids).size===d.ids.length &&
        d.ids.every(id=>allowed.some(i=>i.id===id)),'选择无效或超出上限')
      if(g.phase==='pack') {
        p.bag=p.stock.filter(c=>d.ids.includes(c.id))
        p.stock=p.stock.filter(c=>!d.ids.includes(c.id))
      } else if(g.phase==='market') check(bill(p,allowed.filter(i=>d.ids.includes(i.id)))<=p.silver,'现银不足')
      p.choice=d.ids
    } else if(g.phase==='retreat') {
      check(typeof d.leave==='boolean')
      p.choice=d.leave
    }
    p.done=true
    if(g.players.every(q=>!required(g,q)||q.done)) advance(g)
  }
  g.revision++
}
export function view(g,p) {
  const {code,phase,step,revision,round,slot,log,order,market,fight,report,points}=g
  return {code,phase,step,revision,round,slot,log,order,market,fight,report,points,
    me:g.players.indexOf(p),stock:p.stock,bag:p.bag,items:p.items,bank:p.bank,debt:p.debt,
    choice:p.choice,notice:p.notice,base:fight?strength(g):null,
    players:g.players.map(q=>({name:q.name,hero:q.hero,done:q.done,active:q.active,required:required(g,q),
      silver:q.silver,online:Date.now()-q.lastSeen<15000}))}
}
