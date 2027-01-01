import {rewards} from './arena-content.mjs'
import {hunt} from './arena-styles.mjs'

// Evaluate a different final move with the other revealed moves held fixed.
// The hunt can spend a relic or award merit. Use disposable player records.
// Never call divide(): random winners cannot be inferred from a shared pool.
export function compareChase(g,choices,i,alternative){
  const moves=choices.slice()
  moves[i]=alternative
  const trial={foe:g.foe,block:g.block,players:g.players.map(p=>({...p}))}
  const left=trial.players.filter((_,j)=>moves[j].id==='leave')
  const n=moves.length,stay=n-left.length
  const [first,extra]=g.prizes??rewards(g.foe)
  const {block,cut,clash}=hunt(trial,moves,left,()=>{})
  const prize=x=>(x.type||x.name)+' '+x.points+' 分'
  if(alternative.id==='leave'){
    if(left.length===1)return '你独得首赏 · '+prize(first)+' 和 2 银。'
    if(!stay)return n===2?'两人同撤，各得 1 银，物品散失。':n+' 人全撤，共分 1 件首赏和 2 银。'
    return left.length+' 人同撤，你只得 '+Math.floor(2/left.length)+' 银，物品留给追击者。'
  }
  if(clash)return '多人出斩，惊走赤羽盗。你拿不到追赏。'
  if(!block||!cut)return '缺'+(!block&&!cut?'拦路和追斩':!block?'拦路':'追斩')+'，追击落空。'
  const items=left.length===1?[extra]:[first,extra]
  const silver=4+(left.length?2%left.length:2)
  if(stay===1)return '你独得'+items.map(prize).join('、')+' 和 '+silver+' 银。'
  return '擒敌，'+stay+' 人共分 '+items.length+' 件物品和 '+silver+' 银。'
}
export function shareNote(g,i){
  if(!g.stayed?.includes(i)||!g.caught)return ''
  const count=g.stayed.length
  if(count<2)return ''
  const items=g.stayed.reduce((n,j)=>n+g.players[j].items.length,0)
  if(items>=count)return ''
  return count+' 人追成，只剩 '+items+' 件物品，随机轮发。'+(g.players[i].items.length?'你分到了物品。':'你这次没轮到物品，仍参与分银。')
}
