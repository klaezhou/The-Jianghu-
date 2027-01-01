import {act} from './game.mjs'
import {advanceSolo} from './solo.mjs'

// Advance only mandatory moves. Every discretionary choice still goes through act().
export function advanceTable(g){
  while(true){
    if(g.solo)advanceSolo(g)
    if(g.solo&&g.phase==='result'){
      const hero=g.players[0]
      g.lastSite={title:g.fight.name,summary:hero.notice||'战败 · 未领取的奖励散失',lines:[...g.recap]}
      act(g,hero,{step:g.step})
      continue
    }
    if(g.phase!=='fight')return
    const forced=g.players.find(p=>p.active&&!p.done&&!p.bag.length&&p.guard<3&&!p.blades)
    if(!forced)return
    act(g,forced,{step:g.step,ids:[]})
  }
}
