import {forecast} from './decision.mjs'
import {links} from './builds.mjs'
import {act,join,required,view} from './game.mjs'
import {schools,common,encounters,isArt} from './content.mjs'

const pick=list=>list[Math.floor(Math.random()*list.length)]
function sample(list,n){
  const pool=list.slice(),result=[]
  while(pool.length&&result.length<n)result.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0])
  return result
}
export function startSolo(g,size=4){
  if(![2,3,4].includes(size))throw Error("请选择 2～4 人")
  g.solo=true
  for(const name of ['青竹','燕九','阿棠','长风']){
    if(!g.players.some(p=>p.name===name))join(g,name)
    if(g.players.length===size)break
  }
  act(g,g.players[0],{step:g.step})
}
function decide(v){
  const p=v.players[v.me], f=v.fight
  switch(v.phase){
    case 'choose':
      return {sect:pick(schools.map((_,i)=>i).filter(i=>!v.players.some(q=>q.sect===i)))}
    case 'supply': {
      const loan=p.silver<4?Math.min(3,10-v.debt):0
      return {form:pick([0,1]),tactic:pick([0,1,2,3,3]),op:loan?'借款':'跳过',amount:loan,focus:Math.floor(Math.random()*common.length),
        training:pick([0,1,2].filter(i=>p.training[i]<2))}
    }
    case 'pack': {
      const n=Math.min(f.count,Math.ceil(v.stock.length/(3-v.slot)))
      const ids=sample(v.stock,n+Number(p.sect===3)).map(c=>c.id)
      return {ids,relic:pick(v.items.filter(c=>c.type==='宝藏'&&!c.used))?.id,cache:p.sect===3?ids.at(-1):null}
    }
    case 'fight': {
      const last=f.wave===f.count
      const save=!last&&(p.sect===1&&!p.charged||Math.random()<(f.enemy.pattern==='静守'?.65:.18))
      const ids=sample(v.bag,save?0:last||p.sect===2?2:1).map(c=>c.id)
      const follow=links.find(l=>(l.sect===null||l.sect===p.sect)&&l.previous.every(k=>p.previous.includes(k))&&l.now.every(k=>v.bag.some(c=>c.key===k)))
      if(follow&&Math.random()<.8)ids.splice(0,ids.length,...follow.now.map(k=>v.bag.find(c=>c.key===k).id))
      const partners=v.players.map((_,i)=>i).filter(i=>i!==v.me&&v.players[i].active)
      // Use timing-sensitive tricks while there is still a retreat or another wave.
      const setup=v.bag.find(c=>['oriole','ferry','scraps','open','pair'].includes(c.key))
      const echo=v.bag.find(c=>c.key==='echo'), weapon=v.bag.find(isArt)
      if(!last&&!follow&&partners.length&&Math.random()<.75){
        if(echo&&weapon)ids.splice(0,ids.length,echo.id,weapon.id)
        else if(setup)ids.splice(0,ids.length,setup.id)
      }
      const mode={spend:last?p.guard||p.blades:0,partner:p.sect===4?pick(partners)??null:null}
      if(last&&ids.length===2&&!follow&&Math.random()<.65){
        const one=ids.find(id=>forecast(v,[id],mode).margin>=0)
        if(one)return {ids:[one],...mode}
      }
      return {ids,...mode}
    }
    case 'retreat': {
      const alone=v.players.filter(q=>q.active).length===1
      const risk=[.14,.23,.27,.39,.19,.46][p.sect]
      const ambush=v.report.played.find(q=>q.cards.some(c=>c.key==='oriole'))
      const mine=v.report.played.find(q=>q.name===p.name)
      const waiting=mine.cards.some(c=>c.key==='scraps'||c.key==='oriole')
      const leave=Math.random()<risk-(waiting?.26:0)-(ambush&&ambush!==mine?.18:0)+(v.contract?-.22:0)+(v.bag.length?0:.25)+(f.items.length>1?.15:0)
      return {leave,feint:!leave&&v.bait&&p.silver>0&&Math.random()<.5,bet:leave&&!alone&&p.sect===5?Math.min(2,p.silver):0}
    }
    case 'event':return {option:Number(p.silver>=encounters[v.event][6]&&Math.random()<.7)}
    case 'market': {
      let cash=p.silver
      const ids=[]
      for(const c of sample(v.market,v.market.length).sort((a,b)=>(b.points||0)-(a.points||0))){
        if(c.price<=cash){cash-=c.price;ids.push(c.id)}
        if(ids.length===2)break
      }
      return {ids}
    }
    default:return {}
  }
}
// Lock companion moves before human input. Only the human gets first pick of a school.
export function advanceSolo(g){
  while(g.phase!=='end'){
    const human=g.players[0]
    if(g.phase==='choose'&&!human.done)return
    const next=g.players.slice(1).find(p=>required(g,p)&&!p.done)
    if(!next)return
    act(g,next,{step:g.step,...decide(view(g,next))})
  }
}
