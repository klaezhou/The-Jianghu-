import {enemyBonus,resolveStyle,mission,isArt} from './content.mjs'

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
    const gap=value*n-team-move.power-bonus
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
export function decision(v,ids,mode){
  const {margin,delta,bonus,saved,last,rescue,move,missionReady}=forecast(v,ids,mode)
  const p=v.players[v.me], alone=v.players.filter(q=>q.active).length===1
  const result=margin<0?'还差 '+(-margin)+' 点':margin?'超出 '+margin+' 点':'刚好达标'
  const info=[]
  const has=k=>v.bag.some(c=>ids.includes(c.id)&&c.key===k)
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
  if(ids.length||mode.spend)info.push('比平招 '+(delta>0?'＋':'')+delta)
  if(bonus)info.push(v.fight.enemy.pattern+' ＋'+bonus)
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
