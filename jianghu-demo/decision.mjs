import {target} from './progression.mjs'
import {baseStats,basePower,enemyBonus,resolveStyle,mission,isArt} from './content.mjs'

export const spare=(bag,cache)=>bag.find(c=>!c.temporary&&!c.protected&&c.id!==cache)

// Counterfactual using public data only. Nobody else's locked move is read.
export function forecast(v,ids,mode={}){
  const p=v.players[v.me],{wave,count,enemy}=v.fight
  const others=v.players.filter((q,i)=>q.active&&i!==v.me)
  const n=others.length+1,{value,attr}=enemy.need[0]
  const context={wave,size:v.players.length,left:v.players.length-n,helpers:0}
  const team=v.base[attr]+others.reduce((sum,q)=>sum+resolveStyle(q,[],context).power,0)
  function run(cards,params){
    const move=resolveStyle(p,cards,{...context,...params})
    const bonus=enemyBonus(enemy.pattern,Number(cards.length>0),n)
    const gap=target(value,n)-team-move.power-bonus
    const rescue=p.sect===0&&p.guard-(params.spend??0)>=3&&cards.some(c=>c.key==='secret')&&gap>0&&gap<=3
    return {margin:(rescue?3:0)-gap,bonus,rescue,move}
  }
  const cards=v.bag.filter(c=>ids.includes(c.id))
  const chosen=run(cards,mode),plain=run([],{})
  const last=wave===count
  const saved=last&&cards.length===1?spare(v.bag.filter(c=>!ids.includes(c.id)),v.cache):null
  const missionReady=!p.completed&&mission(p.sect,{guard:mode.spend||Number(chosen.rescue),
    charged:p.charged&&!mode.hold,art:cards.some(c=>p.sect===2?isArt(c):c.key==='art'),
    trick:cards.some(c=>!isArt(c)),played:cards.length>0,partnerPlayed:false})
  return {...chosen,delta:chosen.margin-plain.margin,saved:saved?.name,last,missionReady}
}
export function powerMath(cards,additions,total){
  const base=cards.length?cards.map(c=>basePower(c)).join('＋'):'平招 1'
  return base+additions.map(([label,n])=>' ＋ '+label+' '+n).join('')+' ＝ '+total
}
export function decision(v,ids,mode){
  const {margin,delta,bonus,saved,last,rescue,move,missionReady}=forecast(v,ids,mode)
  const p=v.players[v.me], alone=v.players.filter(q=>q.active).length===1
  const result=margin<0?'还差 '+(-margin)+' 点':margin?'超出 '+margin+' 点':'刚好达标'
  const info=[]
  const cards=v.bag.filter(c=>ids.includes(c.id))
  if(move.additions.length||cards.length>1)info.push(powerMath(cards,move.additions,move.power))

  const has=k=>v.bag.some(c=>ids.includes(c.id)&&c.key===k)
  if(has('line1')&&ids.length===1)info.push('波末护体 6')
  if(has('line11')&&ids.length===1)info.push('波末剑意 2')
  if(has('line10')&&mode.spend===2&&cards.some(c=>!isArt(c)&&!c.temporary))info.push('胜后收回同出锦囊')
  if(has('line12')&&ids.includes(v.cache))info.push('胜后收回藏棍')
  if(has('line4')&&has('art'))info.push('双剑同出，朝阳剑只出 4 点')
  if(last&&cards.some(c=>[5,7,8,13,15,16,17,19,20,21,22,23].some(i=>c.key==='line'+i)))info.push('末波无下波赠牌或去留奖励')
  if(p.sect===4&&mode.partner==null&&cards.some(c=>c.lineName))info.push('未选搭档，无法配合')
  if(has('mirror'))info.push(alone?'独守无处借力':'恰一名队友出牌才借力，至多 8 点')
  if(has('shelter'))info.push(p.guard-mode.spend>=3?'败则耗 3 护体保全队余牌':'旧护体不足，无法护队')
  if(has('late'))info.push(v.players.some(q=>!q.active)?'通关可领镖赏':'尚无人撤，不能接镖')
  if(last&&['echo','scraps','ferry','oriole','pair','open'].some(has))info.push('已到末波，无法接续或撤退')
  if(!last){
    if(has('open')&&v.fight.wave===1)info.push('只有你出牌才得追风索')
    if(has('pair'))info.push('恰有一人跟出，双方得回燕镖')
    if(has('echo'))info.push(v.bag.some(c=>ids.includes(c.id)&&isArt(c))?'下波再用同出武功':'还需同出一门武功')
    if(has('ferry'))info.push(mode.partner==null?'未选搭档，同渡无效':'与搭档分头去留才触发')
    if(has('oriole'))info.push('留下截独退者至多 2 银')
    if(has('scraps'))info.push('有人撤而你留，得游龙杖')
  }
  if(ids.length||mode.spend)info.push('全队比平招'+(delta===0?'不变':(delta>0?'多 ':'少 ')+Math.abs(delta)+' 点'))
  if(bonus)info.push('已含'+v.fight.enemy.pattern+' ＋'+bonus)
  if(rescue)info.push('护法救场 −3 护体')
  if(missionReady)info.push('胜则师门 ＋2 声望')
  if(last&&ids.length)info.push('通关 ＋1 声望')
  if(saved)info.push('胜后带回「'+saved+'」')
  else if(last&&ids.length===2&&ids.some(id=>spare(v.bag.filter(c=>c.id!==id),v.cache)))info.push('双出放弃留一手')
  if(!last){
    if(p.sect===1&&!p.charged&&move.charged)info.push('下波有气')
    const rest=v.bag.length-ids.length
    info.push('手中余 '+rest+' 张')
  }
  return '<div class="readout '+(margin<0?'short':'clear')+'"><div>'+(alone?'独守': '若队友都平招且不花资源')+'　<b>'+result+'</b></div><small>'+info.join(' · ')+'</small></div>'
}

// Bounds across public scenarios. The mirror cannot borrow more than eight.
// Rescue depends on the team's exact shortfall and is reported separately.
export function powerRange(v,ids,mode={}){
  const p=v.players[v.me], n=v.players.filter(q=>q.active).length
  const cards=v.bag.filter(c=>ids.includes(c.id))
  const values=[]
  for(let helpers=0;helpers<n;helpers++){
    const partners=mode.partner==null||helpers===0?[false]:helpers===n-1?[true]:[false,true]
    for(const partnerPlayed of partners){
      const move=resolveStyle(p,cards,{...mode,size:v.players.length,wave:v.fight.wave,left:v.players.length-n,helpers,partnerPlayed})
      values.push(move.power)
      if(helpers===1&&cards.some(c=>c.key==='mirror'))values.push(move.power+8)
    }
  }
  const min=Math.min(...values),max=Math.max(...values)
  return {min,max,text:min===max?String(min):min+'～'+max}
}

// Test the next wave with only cards already in hand. No pending retreat choices or gifts.
export function aloneNext(v){
  const p=v.players[v.me],enemy=v.fight.next
  const test={...v,base:baseStats(p.sect,p.growth),players:v.players.map((q,i)=>({...q,active:i===v.me})),
    fight:{...v.fight,wave:v.fight.wave+1,enemy}}
  const goal=target(enemy.need[0].value,1)
  const costs=p.sect===0?[0,3,6].filter(n=>n<=p.guard):p.sect===2?[0,1,2].filter(n=>n<=p.blades):[0]
  const hands=[[],...v.bag.map(c=>[c]),...v.bag.flatMap((c,i)=>v.bag.slice(i+1).map(d=>[c,d]))]
  let best
  for(const cards of hands)for(const spend of costs){
    const {margin,rescue}=forecast(test,cards.map(c=>c.id),{spend})
    const total=goal+margin
    if(!best||total>best.total)best={total,target:goal,names:cards.map(c=>c.name),spend:spend+(rescue?3:0)}
  }
  return best
}
