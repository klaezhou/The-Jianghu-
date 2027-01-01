// The rule evaluator takes an immutable snapshot. Replaying a memory must not
// change the current book, draw another random card or reveal a private hand.
import {randomInt} from 'node:crypto'

export const initialRing='踏雪 劈浪 归燕 落梅 飞花 拂柳 裂石 回风 穿云 听雨 惊鸿 照影'.split(' ')
export const schools={
  华山:['归燕','听雨','穿云','落梅'], 武当:['拂柳','听雨','穿云','归燕'],
  少林:['劈浪','归燕','听雨','惊鸿'], 峨眉:['听雨','劈浪','穿云','惊鸿'],
  丐帮:['穿云','听雨','归燕','拂柳'], 日月:['照影','穿云','拂柳','惊鸿']
}
export const relics=['买命钱','春秋笔','无弦弓','忘川酒']
export const LU=-1,HAZARD=-2

export function events(target,relic='买命钱'){
  return [
    ['渡船断缆','踏雪','同伴或陆遥接住最后一招，救下船娘。','走马灯'],
    ['雪崖悬棺','回风','两位不同的人先后出手，一人稳索，一人开棺。陆遥也算。'],
    ['夜盗金铃','惊鸿','由同一人连出第二、三招，潜入再脱身。陆遥也算。'],
    ['借面赴死','照影','追兵正找'+target+'。此人须留下拜师，陆遥须亲自收招。'],
    ['替身赴约','飞花','一位玩家亲自出第二招，再由陆遥亲自接第三招。',relic],
    ['两岸孤舟','穿云','至少两名玩家同行，两位不同的玩家各亲出一招。']
  ].map(([title,open,goal,reward=null],id)=>({id,age:18+3*id,title,open,goal,reward}))
}

export function passes(id,steps,attendees){
  if(!attendees.length||steps.length<2)return false
  const [,b,c]=steps, last=steps.at(-1)
  if(id===0)return last.actor!==HAZARD
  if(id===3)return !attendees.includes(1)&&last.actor===LU&&!last.shadow
  if(!c||b.actor===HAZARD||c.actor===HAZARD)return false
  if(id===1)return b.actor!==c.actor
  if(id===2)return b.actor===c.actor
  if(b.shadow||c.shadow||b.actor<0)return false
  if(id===4)return c.actor===LU
  return attendees.length>=2&&c.actor>=0&&b.actor!==c.actor
}

const next=(ring,m,n=1)=>ring[(ring.indexOf(m)+n+ring.length)%ring.length]
export const route=(ring,open)=>[open,next(ring,open),next(ring,open,2)]
export function relocate(ring,page,open,slot){
  const result=ring.filter(m=>m!==page)
  result.splice((result.indexOf(open)+slot-1)%result.length,0,page)
  return result
}

export function publishOptions(ring,history,page){
  const tried=history.filter(e=>e.attendees.length)
  const options=[]
  for(const {id:event,title,open} of tried){
    if(open===page)continue
    for(const slot of [2,3]){
      const afterRing=relocate(ring,page,open,slot)
      const changes=tried.flatMap(e=>{
        const before=route(ring,e.open),after=route(afterRing,e.open)
        return before.join()===after.join()?[]:[{title:e.title,before,after}]
      })
      if(changes.length)options.push({event,title,slot,changes,ring:afterRing})
    }
  }
  return options
}

function control(g,active,move,previous){
  const owner=active.find(i=>g.players[i].skill===move)
  if(owner!==undefined||move==='裂石')return {actor:owner??LU,reason:'门派绝活'}
  const carrier=active.find(i=>g.players[i].draw===move)
  if(carrier!==undefined)return {actor:carrier,reason:'随身招式'}
  if(g.lu.includes(move))return {actor:LU,reason:'陆遥沿途所学'}
  const {actor,shadow}=previous
  return {actor,shadow,reason:actor===HAZARD?'无人接招':shadow?'旧影顺势接招':'顺势接招'}
}

function who(g,id){
  return id===LU?'陆遥':id===HAZARD?'险情':g.players[id].name
}

// A replacement is used only in a private rehearsal. Live play checks the
// equipped counters in seat order, then resolves the actual page's treasure.
export function readChain(g,{coin,replace}={}){
  const treasures=structuredClone(g.treasures)
  const active=g.order.filter(i=>g.attendees.includes(i))
  const steps=[{move:g.open,actor:g.duel?LU:HAZARD,reason:g.duel?'陆遥起手':'险情起手',shadow:false}]
  const seen=g.players.map(p=>!!p.secret?.seen),notes=[]
  let ring=g.ring, reversed=false, intercepted=false, pen=null, face=null
  for(const slot of [2,3]){
    const original=reversed?next(ring,g.open,-1):next(ring,steps.at(-1).move)
    if(steps.some(s=>s.move===original))break
    if(replace?.slot===slot){
      if(steps.some(s=>s.move===replace.to))break
      steps.push({move:replace.to,actor:replace.actor,reason:'重演往事',shadow:false})
      continue
    }
    let move=original
    let {actor,reason,shadow=false}=control(g,active,original,steps.at(-1))
    let counter
    if(!replace&&!intercepted&&actor!==HAZARD){
      counter=active.find(i=>{
        const p=g.players[i]
        return i!==actor&&p.usingSecret&&p.secret?.from===original&&!(g.duel&&seen[i])&&
          !steps.some(s=>s.move===p.secret.to)
      })
      if(counter!==undefined){
        move=g.players[counter].secret.to
        actor=counter
        shadow=false
        reason='独门截下'+original
        intercepted=true
      }
    }
    const treasure=treasures[move]
    if(treasure?.name==='买命钱'){
      face=coin??(randomInt(2)?'字':'花')
      notes.push(face==='字'?'买命钱朝字，照常出招。':'买命钱朝花，免去'+move+'及之后的招式。')
      if(face==='花')break
    }
    if(treasure?.name==='走马灯'&&actor!==HAZARD&&!shadow){
      const {owner,age}=treasure
      notes.push('走马灯换影，'+age+'岁的'+who(g,owner)+'替'+who(g,actor)+'出招。')
      Object.assign(treasure,{owner:actor,age:g.age})
      actor=owner
      shadow=true
      reason='走马灯 · '+age+'岁旧影'
    }
    if(counter!==undefined&&!shadow){
      seen[counter]=true
      notes.push('陆遥记下了'+who(g,counter)+'的独门一式。')
    }
    if(treasure?.name==='忘川酒'){
      seen.fill(false)
      delete treasures[move]
      notes.push('忘川酒尽，陆遥忘了所有独门一式。')
    }
    if(treasure?.name==='无弦弓'&&slot===2){
      reversed=true
      notes.push('无弦弓折返，末招从起手另一侧取。')
    }
    if(treasure?.name==='春秋笔')pen=move
    steps.push({actor,move,reason,shadow})
  }
  if(pen){
    ring=relocate(ring,pen,g.open,1)
    notes.push('春秋笔将'+pen+'移到'+g.open+'之前。')
  }
  return {steps,ring,treasures,seen,notes,face}
}

export function insights(memories,actor,books,claimed){
  const options=[]
  for(const m of memories){
    if(!m.attendees.includes(actor)||claimed.includes(m.id))continue
    const learned=new Set(books.filter(b=>b.age>m.age).map(b=>b.move))
    for(const to of learned)for(let i=1;i<m.steps.length;i++){
      const {move:from,actor:old}=m.steps[i]
      if(old===actor||old===HAZARD||to===from||m.steps.slice(0,i).some(s=>s.move===to))continue
      const replace={slot:i+1,to,actor}
      // Replacing only the last move preserves the actual second move, even
      // when a different player's secret redirected it before this memory.
      const valid=i===2?passes(m.id,[...m.steps.slice(0,2),{actor,move:to}],m.attendees)
        :(m.face?[m.face]:['字','花']).every(coin=>{
        const {steps}=readChain(m.snapshot,{replace,coin})
        return steps[i]?.reason==='重演往事'&&passes(m.id,steps,m.attendees)
      })
      if(valid)options.push({event:m.id,title:m.title,from,to,slot:i+1})
    }
  }
  return options
}
