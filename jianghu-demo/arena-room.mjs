import {launchCampaign,actCampaign,campaignView} from './campaign.mjs'
import {randomInt,randomUUID} from 'node:crypto'
import {battle,lock,options,snapshot} from './arena.mjs'
import {fills,frees} from './arena-styles.mjs'
import {schools,order,upgrades,rewards} from './arena-content.mjs'

const rooms=new Map()
const pick=xs=>xs[randomInt(xs.length)]
const scenes=['free','assist','hold','double','tour','campaign']
const err=msg=>{throw Error(msg)}
const zero=()=>({score:0,silver:0})
const choices=(r,i)=>r.scene==='tour'&&r.g.phase==='end'?upgrades(r.schools[i],r.round,r.traits[i]):[]

function start(r,reset=false){
  if(reset){
    r.round=0
    r.match++
    r.traits=r.schools.map(()=>[])
    r.totals=r.schools.map(zero)
    r.past=[]
  }
  r.round++
  r.votes.clear()
  const foe=r.scene==='tour'?order[r.round-1]:r.foe
  r.g=battle(r.schools,(r.round-1)%r.size,foe,r.traits)
  prepare(r)
}
// All companions commit before the human. No peeking at locked moves.
export function decide(g,i,scene,roll=randomInt){
  const pick=xs=>xs[roll(xs.length)]
  const list=options(g,i),p=g.players[i]
  const practice=!['free','tour','campaign'].includes(scene)
  if(g.phase==='open'){
    if(practice)return {华山:'fly',武当:'qi',少林:'guard',峨眉:'guard'}[p.school]
    // Vary the missing role without seeing the player's move. In larger
    // parties the second companion usually handles the third objective.
    if(i===2&&roll(100)<85)return 'guard'
    const bait=p.school==='少林'||p.school==='日月'
    const target=g.foe==='judge'?'hit':'break'
    const preferred=bait&&g.foe!=='mirror'?target:i===3?'hit':'break'
    const slot=roll(100)<(g.foe==='mirror'?55:70)?preferred:preferred==='hit'?'break':'hit'
    return pick(list.filter(m=>m.cost.length&&m.slot===slot)).id
  }
  if(g.phase==='answer'){
    if(scene==='hold'||scene==='double')return 'hold'
    const mirror=list.find(m=>m.cost[0]==='mirror'&&!m.back&&!m.parent)
    if(scene==='assist')return mirror?.id||'hold'
    const missing=g.missing
    const covers=(m,k)=>fills(m,k)||g.moves.some(x=>x.sealed&&x.slot===k&&frees(m,x.seat,i))
    const double=list.filter(m=>missing.filter(k=>covers(m,k)).length>1)
    if(missing.length>1&&double.length&&roll(4)!==0)return pick(double).id
    if(roll(100)<(i>missing.length?60:missing.length===1?26:10))return 'hold'
    const gap=missing[(i-1)%missing.length]
    const suited=list.filter(m=>!m.back&&covers(m,gap))
    if(suited.length)return pick(suited).id
    const native=list.filter(m=>!m.back&&missing.some(k=>covers(m,k)))
    if(native.length&&roll(100)<38)return pick(native).id
    return pick(list.filter(m=>m.back&&m.fill===gap)).id
  }
  if(scene==='assist'&&g.block)return 'leave'
  if(scene==='double')return i===1?'block':i===2?'cut':'leave'
  // Read only the public stakes, the revealed table and this seat's legal moves.
  // Distinct appetites make past choices useful without scripting a result.
  const [first,extra]=g.prizes??rewards(g.foe)
  const kite=g.foe==='kite'
  const ownCut=list.find(m=>m.both||m.strike||m.swing)
  const lone=p.trap||p.relic==='玄铁剑'||p.school==='日月'&&p.traits.includes('path0')
  const cover=list.find(m=>m.id==='master4'||m.id==='master5')
  const brave=ownCut||cover||g.block||lone
  const appetite={华山:2,武当:-6,少林:-4,峨眉:6,丐帮:13,日月:-9}[p.school]
  // With one item per bounty the third pursuer may get only silver.
  // More rivals, especially rivals who can supply a slash, make retreat tempting.
  const crowd=(g.players.length-2)*5
  const leave=33+appetite+(first.points-extra.points)*6+(brave?-11:8)+crowd
  if(roll(100)<Math.max(10,leave))return 'leave'
  if(cover&&roll(100)<80)return cover.id
  if(kite){
    const threat=g.players.some((q,j)=>j!==i&&(q.trap||q.token&&(q.qi||q.shadow||g.moves[j].wasSealed)))
    const chance=(g.players.length===2?55:38)+(ownCut||lone?16:0)-(threat?16:0)
    if(roll(100)>=chance)return 'block'
    return ownCut?.id||'cut'
  }
  if(ownCut?.both||ownCut?.strike)return ownCut.id
  if(g.block||lone)return 'cut'
  if(list.some(m=>m.id==='banner'))return 'banner'
  if(ownCut&&roll(100)<70)return ownCut.id
  return roll(2)?'cut':'block'
}
function prepare(r){
  if(!r.solo||r.g.phase==='end')return
  for(let i=1;i<r.size;i++)lock(r.g,i,r.g.step,decide(r.g,i,r.scene))
}
function next(r,i,id){
  const tour=r.scene==='tour',learning=tour&&r.round<3
  if(r.votes.has(i))err('已提交')
  if(learning?!choices(r,i).some(m=>m.id===id):id!=='again')err('请选择有效的修习方向或重赛')
  r.votes.set(i,id)
  if(r.solo)for(let j=1;j<r.size;j++)r.votes.set(j,learning?pick(choices(r,j)).id:'again')
  if(r.votes.size!==r.size)return
  if(learning)for(const [seat,upgrade] of r.votes)r.traits[seat]=[...r.traits[seat],upgrade]
  start(r,tour&&!learning)
}
function enter(b){
  let r
  const name=typeof b.name==='string'?b.name.trim():''
  if(name.length>12)err('江湖名最多十二字')
  if(b.code){
    r=rooms.get(b.code)
    if(!r||r.solo)err('找不到此交锋房间')
    if(r.g||r.c)err('房间已满')
  }else{
    if(![2,3,4].includes(b.size)||!schools.includes(b.school))err('请选择人数与门派')
    const solo=b.solo===true,scene=b.scene??'free',foe=scene==='free'?b.foe??'judge':'judge'
    if(!order.includes(foe)||!scenes.includes(scene)||!solo&&!['tour','free','campaign'].includes(scene)||
      scene==='double'&&(b.school!=='武当'||b.size!==4)||
      ['assist','hold'].includes(scene)&&(b.school!=='华山'||b.size!==2))err('练习局的门派或人数不匹配')
    let code
    do{code=String(randomInt(100000,1000000))}while(rooms.has(code))
    r={code,size:b.size,solo,scene,foe,quick:b.quick===true,schools:[],seats:[],round:0,match:0,votes:new Map(),rev:0}
  }
  const token=randomUUID()
  const title=name||'侠客'+(r.seats.length+1)
  if(r.seats.some(s=>s.name===title))err('此江湖名已经有人用啦')
  const available=schools.filter(s=>!r.schools.includes(s))
  const school=b.school||available[0]
  if(!available.includes(school))err('该派已有弟子，请换一派')
  r.seats.push({name:title,token})
  r.schools.push(school)
  if(r.solo)while(r.seats.length<r.size){
    const rest=schools.filter(s=>!r.schools.includes(s))
    r.schools.push(['tour','free','campaign'].includes(r.scene)?pick(rest):rest[0])
    r.seats.push({name:['','青竹','燕九','阿棠'][r.seats.length]+' · 陪练'})
  }
  if(r.seats.length===r.size){
    if(r.scene==='campaign')launchCampaign(r,decide)
    else start(r,true)
  }
  rooms.set(r.code,r)
  r.rev++
  return {code:r.code,token}
}
export function arenaRequest(path,b){
  if(path==='/arena/join')return enter(b)
  const r=rooms.get(b.code)
  const i=r?.seats.findIndex(s=>s.token&&s.token===b.token)??-1
  if(i<0)err('交锋席位已失效，请回到试招场重新入席')
  const g=r.g
  if(r.c){
    if(path==='/arena/act'){actCampaign(r,i,b,decide);r.rev++}
    return {code:r.code,size:r.size,scene:r.scene,solo:r.solo,rev:r.rev,match:r.match,
      names:r.seats.map(s=>s.name),schools:r.schools,me:i,...campaignView(r,i)}
  }
  if(path==='/arena/act'){
    if(!g||b.round!==r.round||b.step!==g.step||(r.scene==='tour'||b.match!=null)&&b.match!==r.match)err('招式已揭晓，请重新选择')
    if(g.phase==='end')next(r,i,b.id)
    else{
      lock(g,i,b.step,b.id)
      if(g.phase!=='end')prepare(r)
      else if(r.scene==='tour'){
        for(const [j,p] of g.players.entries()){
          p.silver+=p.saved.length
          r.totals[j].score+=p.score
          r.totals[j].silver+=p.silver
        }
        r.past.push({foe:g.foe,result:g.result,scores:g.players.map(p=>p.score)})
      }
    }
    r.rev++
  }
  return {code:r.code,size:r.size,scene:r.scene,solo:r.solo,rev:r.rev,match:r.match,round:r.round,again:[...r.votes.keys()],
    names:r.seats.map(s=>s.name),schools:r.schools,me:i,foe:r.foe,
    ...(r.g?{...snapshot(r.g,i),totals:r.totals,past:r.past,upgrades:choices(r,i),voted:r.votes.get(i)}:{phase:'lobby'})}
}
