import {randomInt,randomUUID} from 'node:crypto'
import {battle,lock,options,snapshot} from './arena.mjs'

const rooms=new Map()
const pick=xs=>xs[randomInt(xs.length)]
const schools=['华山','武当','少林','峨眉']
const scenes=['free','assist','hold','double']
const err=msg=>{throw Error(msg)}

function start(r){
  r.round++
  r.votes.clear()
  r.g=battle(r.schools,(r.round-1)%r.size)
  prepare(r)
}
// Companions lock before the human, using their own choices and the public board.
function decide(g,i,scene){
  const list=options(g,i)
  const p=g.players[i]
  const byId=(...ids)=>ids.map(id=>list.find(m=>m.id===id)).filter(Boolean)
  if(g.phase==='open'){
    const main={华山:'fly',武当:'qi',少林:'guard',峨眉:'guard'}[p.school]
    if(scene!=='free'||randomInt(4)!==0)return main
    return pick(list.filter(m=>m.cost.length)).id
  }
  if(g.phase==='answer'){
    if(scene==='hold'||scene==='double')return 'hold'
    const mirror=list.find(m=>m.cost[0]==='mirror'&&!m.back&&!m.parent)
    if(scene==='assist'&&mirror)return mirror.id
    const combo=list.find(m=>m.parent&&m.fill)
    if(combo&&g.missing.length>1)return combo.id
    const special=list.filter(m=>!m.back&&m.id!=='hold'&&
      (m.fill||m.free!=null&&g.missing.includes(g.moves[m.free].slot)))
    if(special.length&&randomInt(10)<7)return pick(special).id
    if(randomInt(2)===0||scene==='assist')return 'hold'
    return pick(list.filter(m=>m.back&&m.fill)).id
  }
  if(scene==='assist'&&g.block)return 'leave'
  if(scene==='double')return i===1?'block':i===2?'cut':'leave'
  const ultimate=list.find(m=>m.both)
  if(ultimate&&randomInt(4))return ultimate.id
  return pick(byId('leave','leave','cut',g.block?'cut':'block')).id
}
function prepare(r){
  if(!r.solo||r.g.phase==='end')return
  for(let i=1;i<r.size;i++)lock(r.g,i,r.g.step,decide(r.g,i,r.scene))
}
function enter(b){
  let r
  const name=typeof b.name==='string'?b.name.trim():''
  if(name.length>12)err('江湖名最多十二字')
  if(b.code){
    r=rooms.get(b.code)
    if(!r||r.solo)err('找不到此交锋房间')
    if(r.g)err('房间已满')
  }else{
    if(![2,3,4].includes(b.size)||!schools.slice(0,2).includes(b.school))err('请选择人数与门派')
    const solo=b.solo===true,scene=solo?(b.scene??'free'):'free'
    if(!scenes.includes(scene)||scene==='double'&&(b.school!=='武当'||b.size!==4)||
      ['assist','hold'].includes(scene)&&(b.school!=='华山'||b.size!==2))err('练习局的门派或人数不匹配')
    let code
    do{code=String(randomInt(100000,1000000))}while(rooms.has(code))
    r={code,size:b.size,solo,scene,schools:[b.school,...schools.filter(x=>x!==b.school)].slice(0,b.size),
      seats:[],round:0,votes:new Set(),rev:0}
  }
  const token=randomUUID()
  const title=name||'侠客'+(r.seats.length+1)
  if(r.seats.some(s=>s.name===title))err('此江湖名已经有人用啦')
  r.seats.push({name:title,token})
  if(r.solo)while(r.seats.length<r.size)r.seats.push({name:['','青竹','燕九','阿棠'][r.seats.length]+' · 陪练'})
  if(r.seats.length===r.size)start(r)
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
  if(path==='/arena/act'){
    if(!g||b.round!==r.round||b.step!==g.step)err('招式已揭晓，请重新选择')
    if(g.phase==='end'){
      if(b.id!=='again'||r.votes.has(i))err('已提交或无法重赛')
      r.votes.add(i)
      if(r.solo||r.votes.size===r.size)start(r)
    }else{
      lock(g,i,b.step,b.id)
      if(g.phase!=='end')prepare(r)
    }
    r.rev++
  }
  return {code:r.code,size:r.size,scene:r.scene,solo:r.solo,rev:r.rev,round:r.round,again:[...r.votes],
    names:r.seats.map(s=>s.name),schools:r.schools,me:i,...(r.g?snapshot(r.g,i):{phase:'lobby'})}
}
