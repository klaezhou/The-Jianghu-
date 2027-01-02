// Only this module advances the six journeys and the final three invitations.
// Each window has a step number shared by the simultaneous human submissions.
import {randomInt} from 'node:crypto'
import {events,initialRing,schools,route,readChain,passes,publishOptions,insights,LU} from './manual-rules.mjs'

const guided=['劈浪','听雨','照影']
export function check(ok,msg){if(!ok)throw Error(msg)}
const sample=list=>list[randomInt(list.length)]
const ids=g=>g.players.map((_,i)=>i)
const current=g=>g.players[g.pending[0]]
const pathFor=(g,e)=>({...e,path:route(g.ring,e.open)})
function log(g,line){
  g.log.push(line)
  if(g.log.length>40)g.log.shift()
}
function phase(g,name,seats){
  g.phase=name
  g.step++
  g.pending=[...seats]
  g.eligible=seats
  g.options=[]
}
function order(g,offset){
  return ids(g).map(i=>(i+offset)%g.players.length)
}
function fresh(p){
  const [skill,...collection]=schools[p.school]
  Object.assign(p,{skill,collection,books:[],secret:null,learned:null,draw:null,usingSecret:false,cards:[]})
}
export function start(g){
  check(g.players.length>=2,'还需要一位同伴')
  g.players.forEach(fresh)
  const deck=initialRing.concat(initialRing)
  for(const move of guided)deck.splice(deck.indexOf(move),1)
  Object.assign(g,{round:0,stage:0,deck,ring:[...initialRing],treasures:{},lu:['裂石'],score:[0,0],
    history:[],duels:[],memories:[],winner:null,champion:null,log:[],tickets:[],last:null,
    events:events(g.players[1].name,g.relic)})
  journey(g)
}
function journey(g){
  g.order=order(g,g.round)
  g.event=g.events[g.round]
  g.age=g.event.age
  g.active=ids(g)
  g.moved=[]
  g.teachers=[]
  g.teacher=null
  for(const p of g.players)Object.assign(p,{learned:null,draw:null,usingSecret:false})
  log(g,g.age+'岁 · '+g.event.title)
  prepare(g,'pack')
}
function takeTeacher(g){
  if(!g.deck.length)return sample(g.teachers.length?g.teachers:initialRing)
  return g.deck.splice(randomInt(g.deck.length),1)[0]
}
function crossroad(g){
  g.teacher=(!g.teachers.length&&guided[g.round])||takeTeacher(g)
  g.teachers.push(g.teacher)
  g.stay=[]
  phase(g,'road',g.active)
}
function depart(g){
  if(g.stay.length){
    for(const i of g.stay)g.players[i].learned=g.teacher
    log(g,g.stay.map(i=>g.players[i].name).join('、')+'留下学'+g.teacher+'。')
    g.active=g.active.filter(i=>!g.stay.includes(i))
    if(g.active.length)return crossroad(g)
  }
  const move=g.active.length?g.teacher:takeTeacher(g)
  g.lu.push(move)
  g.teacher=null
  log(g,'陆遥学会'+move+'。')
  settle(g,g.active,false,move)
}

function settle(g,attendees,duel,luLearned=null){
  const event=pathFor(g,g.event)
  // Keep a frozen copy of the actors and the exact rules when the event happened.
  // Never serialize hidden draws into a public report.
  const snapshot=structuredClone({
    players:g.players.map(({name,skill,draw,secret,usingSecret})=>({name,skill,draw,secret,usingSecret})),
    ring:g.ring,treasures:g.treasures,lu:g.lu,age:g.age,order:g.order,open:event.open,attendees,duel
  })
  const out=attendees.length?readChain(snapshot):{steps:[],notes:['无人赶到，错过了这桩事。']}
  const {steps,notes}=out
  const last=steps.at(-1)
  const success=duel?last.actor!==LU:passes(event.id,steps,attendees)
  if(attendees.length){
    g.ring=out.ring
    g.treasures=out.treasures
    g.players.forEach((p,i)=>{if(p.secret)p.secret.seen=out.seen[i]})
  }
  if(!duel&&!success&&attendees.length){
    notes.push(failure(g,attendees,steps))
  }
  if(!duel&&success&&event.reward&&steps.length>1){
    const name=event.reward
    const previous=g.treasures[last.move]
    const lamp=name==='走马灯'
    g.treasures[last.move]=lamp?{name,owner:last.actor,age:g.age}:{name}
    notes.push(name+'夹入'+last.move+(previous?'，替换了'+previous.name:'')+'。')
    if(lamp)notes.push('灯里留下了'+(last.actor===LU?'陆遥':g.players[last.actor].name)+'的影子。')
  }
  const report={...event,age:g.age,attendees,steps,notes,success,duel,luLearned}
  if(!duel){
    g.memories.push({...report,snapshot,face:out.face})
    g.history.push(report)
  }
  announce(g,report)
}
function failure(g,attendees,steps){
  if(g.round===0)return '缆绳落水，最后一招无人接。'
  if(g.round===3)return attendees.includes(1)?g.players[1].name+'仍在场，被追兵认了出来。':'陆遥没有亲自收招，替身被识破。'
  if(g.round===5&&attendees.length<2)return '只有一人赶到，来不及分救两舟。'
  if(steps.length<3)return '招式提前中断，这一桩需要打完三招。'
  if(steps.slice(1).some(s=>s.actor===-2))return '有一手无人接住，没能完成两手配合。'
  if(g.round===1)return '只有一人出手，稳住了绳却无人开棺。'
  if(g.round===2)return '中途换了人，金铃响了。'
  if(g.round===4)return '须由玩家先露面，陆遥再引开追兵，灯影也不能代劳。'
  return '分救两舟需要两名不同的玩家亲自出手。'
}
function announce(g,report){
  if(report.duel){
    g.score[report.success?0:1]++
    g.duels.push(report)
  }
  g.last=report
  log(g,report.title+' · '+(report.duel?(report.success?'我方胜':'陆遥胜'):(report.success?'得故人帖':'未获请帖')))
  phase(g,'report',g.solo?[0]:ids(g))
}

function nextStudent(g){
  if(g.students.length){
    phase(g,'study',[g.students.shift()])
    const page=current(g).learned
    if(!g.moved.includes(page))g.options=publishOptions(g.ring,g.history,page)
    return
  }
  if(g.round===5){
    g.age=36
    g.event=null
    g.order=order(g,6)
    for(const p of g.players)Object.assign(p,{draw:null,usingSecret:false})
    log(g,'三十六岁 · 故人来请，陆遥问剑。')
    prepare(g,'finalPack')
    return
  }
  g.reflect=[...g.order]
  nextInsight(g)
}
function nextInsight(g){
  while(g.reflect.length){
    const i=g.reflect.shift(),p=g.players[i]
    if(p.secret||!p.books.length)continue
    const claimed=g.players.flatMap(x=>x.secret?[x.secret.event]:[])
    const options=insights(g.memories,i,p.books,claimed)
    if(!options.length)continue
    phase(g,'insight',[i])
    g.options=options
    return
  }
  g.round++
  journey(g)
}
function nextTicket(g){
  if(g.score.includes(2)){
    g.winner=g.score[0]===2?'team':'lu'
    return phase(g,'end',[0])
  }
  g.stage=g.duels.length
  g.order=order(g,6+g.stage)
  g.champion=null
  g.event=null
  for(const p of g.players){p.draw=null;p.usingSecret=false}
  g.tickets=g.history.slice(g.stage*2,g.stage*2+2).filter(r=>r.success)
  if(g.tickets.length)return phase(g,'ticket',[g.order[0]])
  announce(g,{id:null,age:36,title:['少年擂','成名擂','宗师擂'][g.stage],goal:'本擂无故人作证',
    open:null,reward:null,path:[],attendees:[],steps:[],notes:['两桩事都没拿到请帖，陆遥得一胜。'],
    success:false,duel:true,luLearned:null})
}
function advanceReport(g){
  if(g.last.duel)return nextTicket(g)
  g.students=g.order.filter(i=>g.players[i].learned)
  nextStudent(g)
}
function chooseOption(g,b){
  check(Number.isInteger(b.index)&&g.options[b.index],'请重新选择')
  return g.options[b.index]
}
function prepare(g,name){
  phase(g,name,ids(g))
  // Everyone learns packing at eighteen. Later the server can resolve a
  // forced selection immediately, without skipping a choice of secret art.
  if(g.age===18)return
  g.pending=g.pending.filter(i=>{
    const p=g.players[i]
    if(p.collection.length!==3||(name==='pack'&&p.secret))return true
    pack(g,p,{cards:[0,1,2]})
    return false
  })
  if(g.pending.length)return
  if(name==='pack')crossroad(g)
  else nextTicket(g)
}
function pack(g,p,b){
  if(b.secret===true){
    check(g.phase==='pack'&&p.secret,'本次不能明带独门')
    p.usingSecret=true
    return
  }
  const {cards}=b
  check(Array.isArray(cards)&&cards.length===3&&new Set(cards).size===3&&
    cards.every(i=>Number.isInteger(i)&&p.collection[i]),'从收藏中选三张不同的牌')
  p.cards=cards.map(i=>p.collection[i])
  if(g.phase==='pack')p.draw=sample(p.cards)
}
function study(g,p,b){
  const move=p.learned
  if(b.action==='train'){
    p.books.push({move,age:g.age})
    p.collection.push(move)
    log(g,p.name+'自练了'+move+'。')
  }else{
    check(b.action==='publish','可选自练或传世')
    const option=chooseOption(g,b)
    g.ring=option.ring
    g.moved.push(move)
    log(g,p.name+'把'+move+'移到「'+option.title+'」的第'+option.slot+'招。')
  }
  p.learned=null
  nextStudent(g)
}

export function act(g,i,b){
  const p=g.players[i]
  check(b.step===g.step,'局面已经变化，请按最新画面操作')
  if(g.phase==='lobby'&&b.action==='school'){
    check(Object.hasOwn(schools,b.school)&&!g.players.some(x=>x!==p&&x.school===b.school),'门派无效或已有同门')
    p.school=b.school
    fresh(p)
    g.step++
    return
  }
  check(g.pending.includes(i),'你已经决定，或还未轮到你')
  const action=b.action
  switch(g.phase){
    case 'lobby':case 'end':
      check(action===(g.phase==='lobby'?'start':'again'),'请由房主开局')
      return start(g)
    case 'pack':case 'finalPack':
      check(action==='pack','请先选随身武功')
      pack(g,p,b)
      break
    case 'road':
      check(action==='go'||action==='stay','请选择拜师或同行')
      if(action==='stay')g.stay.push(i)
      break
    case 'report':
      check(action==='next','请先确认战报')
      break
    case 'study':return study(g,p,b)
    case 'insight':
      check(action==='learn'||action==='skip','请选择是否悟招')
      if(action==='learn'){
        const {event,from,to}=chooseOption(g,b)
        p.secret={event,from,to,seen:false}
        log(g,p.name+'悟得独门一式，见'+from+'，出'+to+'。')
      }
      return nextInsight(g)
    case 'ticket':{
      const t=g.tickets.find(x=>x.id===b.event)
      check(action==='choose'&&t?.attendees.includes(b.player),'请从帖上选择赴约的人')
      g.event=g.events[t.id]
      g.champion=b.player
      return phase(g,'duel',[b.player])
    }
    case 'duel':
      check(action==='fight','请确认出战')
      check(b.secret!==true||p.secret&&!p.secret.seen,'陆遥已看破，或尚未悟得独门')
      p.usingSecret=b.secret===true
      if(!p.usingSecret)p.draw=sample(p.cards)
      return settle(g,[i],true)
    default:throw Error('局面无效')
  }
  g.pending=g.pending.filter(j=>j!==i)
  if(g.pending.length){
    // One solo token drives both seats. An old double-click cannot submit for the next one.
    if(g.solo)g.step++
    return
  }
  if(g.phase==='road')depart(g)
  else if(g.phase==='report')advanceReport(g)
  else if(g.phase==='pack')crossroad(g)
  else nextTicket(g)
}

// A potential counter must come from the same frozen replay as the real
// insight. A competing student can still claim that memory before this seat.
function opportunities(g,me){
  const p=g.players[me]
  const move=g.phase==='road'?g.teacher:g.phase==='study'?p.learned:null
  if(!move||!g.pending.includes(me)||p.secret||g.age>=33)return []
  const claimed=g.players.flatMap(x=>x.secret?[x.secret.event]:[])
  return insights(g.memories,me,[{move,age:g.age}],claimed)
}

export function view(g,me){
  const p=g.players[me]
  const players=g.players.map(({name,school,skill,secret,learned,usingSecret},i)=>({
    name,school,skill,secret,learned,ready:g.eligible.includes(i)&&!g.pending.includes(i),
    usingSecret:g.phase==='pack'?false:usingSecret
  }))
  const {code,solo,rev,step,phase,ring,treasures,relic,lu,age,round,order,pending,teacher,history,last,
    duels,score,stage,winner,champion,log}=g
  return {code,solo,rev,step,phase,me,host:0,players,pending,ring,treasures,relic,lu,age,round,order,
    leader:order[0],teacher,history,last,duels,score,stage,winner,champion,log,
    event:g.event?{...pathFor(g,g.event),duel:g.age===36}:null,
    collection:p.collection,draw:p.draw,usingSecret:p.usingSecret,cards:p.cards,
    options:pending.includes(me)?g.options:[],opportunities:opportunities(g,me),
    tickets:g.tickets.map(t=>({...pathFor(g,g.events[t.id]),attendees:t.attendees}))}
}

export function addSeat(g,name,school){
  const available=Object.keys(schools).filter(s=>!g.players.some(p=>p.school===s))
  const selected=school||available[0]
  check(available.includes(selected),'这个门派已有同门，请改选其他门派')
  check(!g.players.some(p=>p.name===name),'已有同名侠客')
  const p={name,school:selected}
  fresh(p)
  g.players.push(p)
  g.order=ids(g)
  g.step++
}
