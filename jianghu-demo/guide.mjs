import {isArt,resolveStyle} from './content.mjs'

export function lesson(p){
  return [
    '用伏魔掌或不动明王存护体，后续消耗 3 或 6 点并赢下该波。金刚护法自动救场也算。护体上限 6，可跨地点。',
    '先空手出平招，或打归元诀、太极镜。下一波有气时，用阳式两仪剑并获胜。气最多一层，离开地点就清空。',
    '同一波打出一张武功和一张锦囊并获胜。组合存 1 剑意，藏锋匣另存 1。最多存 2 点，可跨地点。花 1 加 3，花 2 加 7。',
    '与至少一人同时撤出，包含全员撤出。每场可带四张，带牌时指定一张藏牌，没打出就能收回。',
    '在出牌前暗选一位搭档。你们两人都打出至少一张牌并获胜即可，其他人出不出都行。平招不算出牌。',
    '非末波获胜后，只有你撤出且至少一人留下。可以不押银。假退算留下，最后一人离开不算独退。'
  ][p.sect]
}

export function preview(p,cards,mode,last,n){
  const has=k=>cards.some(c=>c.key===k)
  const empty=!cards.length
  const spend=mode.spend
  const projected=resolveStyle({training:[0,0,0],...p},cards,{...mode,helpers:0,left:0,size:n})
  const hints=[]
  const task=p.completed?'':'，获胜即可完成师门'
  switch(p.sect){
    case 0:
      if(spend)hints.push('消耗 '+spend+' 护体，同量计入出力'+task+'。')
      else if(has('secret')&&p.guard>=3)hints.push('保留护体。若只差 1～3 点过关，自动消耗 3 点救场。')
      else hints.push('本波未消耗护体。新存的护体下波才能用。')
      if(has('art')||has('seal')||has('line1')||has('line2'))hints.push('若其他人平招，基础结算后护体 '+projected.guard+' / 6（救场及精进另计）。')
      break
    case 1: {
      const gain=empty||has('scheme')||has('seal')||has('line5')||has('line7')
      if(has('art')&&p.charged){
        hints.push(mode.hold?'阴式 · 剑力 4，保留气，胜得 2 银。未耗气，不触发师门。':'阳式 · 剑力 4＋蓄气 5，消耗一层气'+task+'。')
        if(!mode.hold&&gain)hints.push('先耗气，再重新蓄气。')
      }else if(has('art'))hints.push('出剑前无气，剑力只有 4，同出的蓄气牌不能给这剑加成。')
      if(gain&&!(p.charged&&has('art')))hints.push('波末蓄气。')
      if(has('line4'))hints.push(p.charged&&!has('art')?'朝阳剑耗气，4＋6＝10 点。':'朝阳剑按基础 4 点结算。')
      const charged=projected.charged||!!((p.mastered&1)&&!(p.usedForms&1)&&has('art'))
      if(charged)hints.push(last?'已到末波，离场清空气。':'若获胜并继续，下波有气可用。')
      else hints.push(last?'本场没有下一波。':'下波无气。')
      break
    }
    case 2: {
      const pair=cards.some(isArt)&&cards.some(c=>!isArt(c))
      hints.push(pair?'武功与锦囊已配对'+task+'。':'武功和锦囊各选一张才能合剑。')
      hints.push('基础结算后剑意 '+projected.blades+' / 2（精进另计）。')
      break
    }
    case 3:hints.push(last?'末波直接分奖，分金帖和顺手牵羊没有撤退时机。':'打赢后再决定去留。同撤才触发师门。');break
    case 4:hints.push(n===1?'独自在场，无法结伴。':mode.partner===null?'还没选搭档。独行无法触发结伴效果。':empty?'自己空手，即使搭档出牌也不算共同出手。':'搭档也出牌时才算共同出手。选谁会在结算时公开。');break
    case 5:hints.push(last?'末波没有去留，夺宝令和假退帖不会触发。':has('seal')?'打赢后可付 1 银假退。若没人真退，银元仍会扣除。':'赢下本波后可选真撤。有人跟退就押输。');break
  }
  if(last&&cards.length)hints.push('末波出牌并获胜，另得 1 声望。')
  if(empty)hints.unshift('平招基础 1 点，不算出牌。')
  if(has('escape'))hints.push(last?'末波不能主动撤出。':'打赢并立即真撤，可收回未打出的非临时牌。')
  if(has('duel'))hints.push(last?'末波无法再独守。':'若其他人全部撤出，你将得到临时本门武功。')
  return hints.join(' ')
}
