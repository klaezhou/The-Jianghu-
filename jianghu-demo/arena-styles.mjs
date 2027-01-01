import {extraCards} from './arena-content.mjs'

// Abilities share the same legal-move model as the hand. Linked cards are
// available only after their parent, and all targets use the pre-reveal board.
export function techniques(g,i,add,marks){
  const p=g.players[i],own=g.moves[i],has=k=>p.hand.includes(k)
  const a=p.traits.includes('path0'),b=p.traits.includes('path1')
  const name=k=>extraCards[k][0]
  const move=(k,tip,extra={})=>add(k,name(k),tip,{cost:[k],...extra})
  const link=(k,l,parent,tip,extra={})=>add(parent+'+'+l+(extra.fill&&l==='echo'?':'+extra.fill:''),name(k)+' → '+name(l),tip,
    {cost:[k,l],parent,...extra})
  if(g.phase==='answer'){
    const sealed=g.moves.filter(x=>x.sealed)
    const other=k=>g.missing.filter(s=>s!==k)
    if(own.sealed&&has('reflect')){
      const fill=a?other(own.slot)[0]:null
      move('reflect','解除自身封招，得 2 银。'+(fill?'金刚再补'+marks[fill]+'。':''),{free:i,fill})
      if(has('lotus'))link('reflect','lotus','reflect','放弃 2 银及金刚补位，解封自己并为全队拦路。',{free:i,block:true})
    }
    for(const m of sealed){
      const j=m.seat
      for(const key of ['lotus','ribbon','master1']){
        if(!has(key)||(key==='master1'?!p.qi:i===j))continue
        const id=key+':'+j,keep=key==='master1'||key==='lotus'&&b
        const both=key==='ribbon'&&b&&own.sealed
        const gift=key==='ribbon'||key==='lotus'&&b
        const tip='解封'+m.name+'。'+(both?'同时救回自己。':'')+(gift?'双方各得 1 银。':'')+(key==='master1'?'耗一气。':'')+(keep?'保留变招。':'')
        add(id,name(key)+' · '+m.name,tip,{cost:[key],free:j,keep,alsoSelf:both,gift,qi:key==='master1'})
        if(key==='ribbon'&&has('echo'))for(const fill of other(m.slot))
          link('ribbon','echo',id,'解封'+m.name+'并补'+marks[fill]+'，放弃银奖与守望。',{free:j,fill})
      }
    }
    for(const fill of g.missing){
      const spot=marks[fill]
      const fillMove=(key,tip,props={})=>add(key+':'+fill,name(key)+' · 补'+spot,tip,{fill,cost:[key],...props})
      if(has('echo')&&g.moves.some(m=>!m.sealed)){
        const block=a&&own.id==='twin'
        fillMove('echo','借同伴或自己的有效招式补'+spot+'。'+(block?'双剑同时拦路。':''),{block})
      }
      if(has('scavenge')){
        fillMove('scavenge','补'+spot+'。有人同救则得 2 银。')
        if(has('net'))link('scavenge','net','scavenge:'+fill,'补'+spot+'。放弃银奖，若有人同救则全队拦路。',{fill})
      }
      if(has('switch')){
        const free=own.id==='decoy'&&own.sealed?i:undefined
        const text='补'+spot+'。'+(free!=null?'同时解开诱敌帖。':'')
        fillMove('switch',text+'单出得 2 银。',{free})
        if(has('ambush'))link('switch','ambush','switch:'+fill,text+'放弃 2 银。'+(b?'必定布下暗拦。':'若仅你变招，追斩时自带拦路。'),{free,fill})
      }
      if(has('master0')&&own.sealed&&own.slot!==fill)fillMove('master0','救回自己的起手，再补'+spot+'。',{free:i})
    }
    if(has('master0')&&own.sealed&&other(own.slot).length===0)move('master0','解除自己封招。',{free:i})
    if(has('master2')&&sealed.length)move('master2','全场解封，未出招的位置仍为空。',{all:true})
    if(has('master3')&&g.missing.some(k=>k!=='guard'))move('master3','补破甲与击中。被封原招仍无效。',{pair:true})
  }
  if(g.phase!=='chase')return
  const solo=(k,tip)=>move(k,tip,{both:true})
  if(p.token){
    if(has('reflect')&&own.wasSealed)solo('reflect','起手曾被封，反震独追。')
    if(has('echo')&&own.id==='twin'&&!own.sealed)solo('echo','双剑式生效，回音独追。')
    if(has('ambush')&&own.id==='moon'&&!own.sealed)solo('ambush','孤月刀生效，伏刃独追。')
    if(has('net'))move('net','出斩。若有人撤出，天罗网再补拦路。',{strike:true})
  }
  if(has('master4'))move('master4',extraCards.master4[1],{block:true})
  if(has('master5'))move('master5',extraCards.master5[1],{block:true})
}

export const frees=(m,j,i)=>m.free===j||m.all||m.alsoSelf&&i===j
export const fills=(m,k)=>m.fill===k||m.pair&&k!=='guard'
export function answerEffects(g,m,i,choices,only,log){
  const p=g.players[i],k=m.cost[0]
  if(m.back)return
  if(m.block){g.block=true;log(i,'全队已拦路')}
  if(m.gift){p.silver++;g.players[m.free].silver++;log(i,'双方各得 1 银')}
  if(m.id==='reflect'||k==='switch'&&!m.parent){p.silver+=2;log(i,'得 2 银')}
  if(k==='scavenge'){
    const clash=choices.some((x,j)=>j!==i&&(fills(x,m.fill)||g.moves.some(y=>y.slot===m.fill&&y.wasSealed&&frees(x,y.seat,j))))
    if(clash){
      if(m.parent){g.block=true;log(i,'撞招撒网，已拦路')}
      else {p.silver+=2;log(i,'撞招得 2 银')}
      if(p.traits.includes('path1')){p.token=true;log(i,'拾遗返还变招')}
    }else log(i,'无人同救')
  }
  if(k==='switch'&&m.parent&&(only||p.traits.includes('path1'))){
    p.trap=true;log(i,'已埋伏刃，出斩自带拦路')
  }
  if(m.keep)log(i,'保留变招')
}
export function hunt(g,choices,left,log){
  const lone=left.length===choices.length-1
  let block=g.block
  const cutters=[]
  for(const [i,m] of choices.entries()){
    const p=g.players[i]
    if(m.id==='leave'){
      if(p.school==='丐帮'&&p.traits.includes('path0')&&left.length>1&&(left.length<choices.length||left.length===2)){
        p.merit++;log(i,'游商声望 ＋1')
      }
      continue
    }
    if(m.both||m.id==='block'||m.block)block=true
    if(m.both||m.id==='cut'||m.strike||m.swing)cutters.push(i)
    if(m.id==='hook'&&lone){block=true;log(i,'独留，索住退路')}
    if(m.id==='banner'&&!left.length){cutters.push(i);log(i,'无人撤出，加一斩')}
    if(m.id==='cut'&&lone&&p.relic==='玄铁剑'){block=true;p.relicUsed=true;log(i,'玄铁剑拦路')}
    if(m.id==='net'&&left.length){block=true;log(i,'有人撤出，撒网拦路')}
    if(m.id==='cut'&&(p.trap||lone&&p.school==='日月'&&p.traits.includes('path0'))){
      block=true;log(i,'暗中拦路')
    }
    if(m.id==='master5'&&lone){cutters.push(i);log(i,'独追出斩')}
  }
  const dog=choices.findIndex(m=>m.id==='master4')
  if(dog!==-1&&!cutters.length){cutters.push(dog);log(dog,'无人出斩，自动补斩')}
  g.cutters=cutters
  return {block,cut:cutters.length>0,clash:g.foe==='kite'&&cutters.length>1}
}
