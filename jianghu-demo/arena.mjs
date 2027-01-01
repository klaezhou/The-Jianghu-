import {compareChase,shareNote} from './arena-review.mjs'
import {foes,extraCards,newKits,master,rewards,sealTargets} from './arena-content.mjs'
import {techniques,answerEffects,hunt,frees,fills} from './arena-styles.mjs'
// One encounter. Card definitions are shared with the table, hidden moves stay on the server.
export const kits={
  华山:['fly','return','heavy','tassel'],武当:['qi','yin','mirror','palm'],
  ...newKits
}
export const marks={break:'破甲',hit:'击中',guard:'护人'}
export const cards={
  ...extraCards,
  fly:['飞燕剑','击中，留下剑影。被架时可以燕返解封。','hit'],
  return:['燕返','救回被封的飞燕剑。若留到追击，剑已生效时可独追。'],
  heavy:['断岳剑','劈开护甲，给同伴留下击中的机会。','break'],
  tassel:['剑穗','有剑影可补破甲。接燕返，赌同伴也来解封。'],
  qi:['归元诀','破甲并蓄一气，留给两仪剑或回风掌。','break'],
  yin:['两仪剑','可起手击中。留在手里，耗气可补击中或独追。','hit'],
  mirror:['太极镜','解封任意一招。救同伴得 2 银，或接回风掌。'],
  palm:['回风掌','击中并蓄气。留在手中可接太极镜再补一处。','hit'],
}
export function battle(schools,lead=0,foe='judge',traits=[]){
  return {foe,phase:'open',step:1,lead,targets:schools.length>2?['break','hit','guard']:['break','hit'],
    moves:[],missing:[],fills:[],block:false,history:[],result:'',
    players:schools.map((school,i)=>({school,traits:traits[i]||[],hand:[...kits[school],...(traits[i]?.includes('master')?[master(school)]:[])],choice:null,qi:false,shadow:false,
      token:true,merit:0,silver:0,items:[],saved:[],score:0}))}
}
export function options(g,i){
  const p=g.players[i],out=[]
  const add=(id,name,tip,props={})=>out.push({id,name,tip,cost:[],...props})
  const card=(key,tip,props={})=>add(key,cards[key][0],tip,{cost:[key],...props})
  const has=key=>p.hand.includes(key)
  if(g.phase==='open'){
    for(const key of p.hand)if(cards[key][2])card(key,cards[key][1],{slot:cards[key][2]})
    add(['少林','峨眉'].includes(p.school)?'hit':'basic','基础击','不用手牌，尝试击中。也可能被封住。',{slot:'hit'})
    if(g.targets.includes('guard'))add('guard','基础护','不耗手牌，护住人质。',{slot:'guard'})
  }
  if(g.phase==='answer'){
    add('hold','留招','保留变招机会。若无人补齐缺口，本场失手。')
    if(!p.token)return out
    const sealed=g.moves.filter(m=>m.sealed)
    if(has('mist')&&g.moves[i].sealed)card('mist',cards.mist[1],{free:i,keep:true})
    if(has('needles'))for(const m of sealed)if(m.seat!==i)add('needles:'+m.seat,'双飞针 · '+m.name,cards.needles[1],{free:m.seat,alsoSelf:true,cost:['needles']})
    if(has('return')&&g.moves[i].id==='fly'&&g.moves[i].sealed){
      card('return',g.prizes?'解封飞燕剑。单出收剑得 1 银，可接剑穗。':'解封自己的飞燕剑，收剑入库。可再接剑穗。',{free:i})
      if(has('tassel'))add('return+tassel','燕返 → 剑穗','不再收剑。若同伴也解封飞燕剑，追击时全队已有拦路。',{free:i,cost:['return','tassel'],parent:'return'})
    }
    if(has('tassel')&&p.shadow&&g.missing.includes('break'))card('tassel',g.prizes?'以剑影补破甲，收回剑穗得 1 银。':'以剑影补破甲，收回剑穗。',{fill:'break'})
    if(has('yin')&&p.qi&&g.missing.includes('hit')){
      const block=p.traits.includes('path0')
      card('yin','耗一气补击中，不解封原剑。'+(block?'纯阳替全队拦路。':''),{fill:'hit',qi:true,block})
    }
    if(p.school==='华山'&&p.traits.includes('path1')&&g.moves[i].id==='heavy'&&has('tassel')){
      for(const fill of g.missing)add('heavy:'+fill,'剑穗 · 补'+marks[fill],'重剑补'+marks[fill]+'，保留变招。',{cost:['tassel'],fill,keep:true})
    }
    for(const m of sealed){
      const j=m.seat
      if(has('mirror')){
        const id='mirror:'+j
        const keep=p.traits.includes('path1')
        add(id,'太极镜 · '+m.name,'解除'+g.players[j].school+'的封招'+(i!==j?'，得 2 银。':'，救自己无银奖。')+(keep?'归藏保留变招。':''),{free:j,cost:['mirror'],keep})
        if(p.qi&&has('palm'))for(const k of g.missing.filter(k=>k!==m.slot)){
          add(id+'+palm:'+k,'太极镜 → 回风掌','解封'+m.name+'并补'+marks[k]+'。耗一气，放弃银奖。',{free:j,fill:k,qi:true,cost:['mirror','palm'],parent:id})
        }
      }
    }
    for(const key of p.hand){
      const cost=[key]
      for(const m of sealed)add('save:'+key+':'+m.seat,'解封 '+m.name,'弃'+cards[key][0]+'，解除'+g.players[m.seat].school+'的封招，不触发牌效。',{cost,free:m.seat,back:true})
      for(const k of g.missing)add('fill:'+key+':'+k,'补'+marks[k],'弃'+cards[key][0]+'，补'+marks[k]+'，不解封原招。',{cost,fill:k,back:true})
    }
  }
  if(g.phase==='chase'){
    const first=(g.prizes??rewards(g.foe))[0]
    add('leave','撤出','独退拿'+(first.type||first.name)+' '+first.points+' 分和 2 银。'+(g.players.length===2?'双退各得 1 银，物品散失。':'多人撤且有人追，只分整银。全撤则分完。'))
    add('block','拦路',g.block?'全队已拦路。你不出斩，等同伴出斩。':'自己不出斩，配合同伴的追斩。')
    add('cut','追斩',g.foe==='kite'?'仅你出斩且有人拦路才能擒敌。':p.relic==='玄铁剑'?'若只有你留下，玄铁剑自动拦路。':g.block||p.trap?'已经拦路，出斩即可。':p.school==='日月'&&p.traits.includes('path0')?'若只有你留下，自带拦路。':'需要另一人拦路或出绝招。')
    if(has('hook'))card('hook',cards.hook[1],{swing:true})
    if(has('banner'))card('banner',cards.banner[1],{block:true})
    const heavy=g.moves[i].id==='heavy'&&p.traits.includes('path1')&&!g.moves[i].sealed
    if(p.token&&has('return')&&(heavy||p.shadow&&(!g.moves[i].sealed||p.traits.includes('path0'))))card('return','耗变招，燕返一人完成拦路与追斩。',{both:true})
    if(p.token&&p.qi&&has('yin'))card('yin','耗一气和变招，两仪剑独自拦路与追斩。',{both:true,qi:true})
  }
  techniques(g,i,add,marks)
  return out
}
function reveal(g){
  const ps=g.players,choices=ps.map(p=>p.choice)
  if(g.phase==='chase'){
    g.reviews=ps.map((p,i)=>options(g,i).filter(m=>m.id!==choices[i].id)
      .map(m=>({id:m.id,name:m.name,text:compareChase(g,choices,i,m)})))
  }
  const lines=choices.map((m,i)=>({school:ps[i].school,name:m.name,art:m.back?[]:m.cost,detail:''}))
  const log=(i,text)=>{if(lines[i].name===text||lines[i].name.endsWith(' · '+text))return;lines[i].detail=[lines[i].detail,text].filter(Boolean).join(' · ')}
  const report={phase:g.phase,lines,text:''}
  g.history.push(report)
  ps.forEach((p,i)=>{
    const m=choices[i]
    p.hand=p.hand.filter(k=>!m.cost.includes(k))
    if(m.qi)p.qi=false
    if(m.both||m.strike||g.phase==='answer'&&m.id!=='hold'&&!m.keep)p.token=false
    p.choice=null
  })
  if(g.phase==='open'){
    g.moves=choices.map(({id,slot,name},i)=>{
      if(['qi','palm'].includes(id)){ps[i].qi=true;log(i,'蓄气')}
      if(id==='fly'){ps[i].shadow=true;log(i,'留下剑影')}
      return {seat:i,id,name,slot,sealed:false}
    })
    for(const m of sealTargets(g.foe,g.moves,g.lead,g.reverse)){
      m.sealed=m.wasSealed=true
      log(m.seat,'被封')
    }
    for(const m of g.moves)if(m.id==='bowl'&&g.moves.some(x=>x!==m&&x.slot===m.slot)){
      ps[m.seat].silver++;log(m.seat,'同位讨银 ＋1')
    }
    g.missing=g.targets.filter(k=>!g.moves.some(m=>m.slot===k&&!m.sealed))
    report.text=g.missing.length?'还缺'+g.missing.map(k=>marks[k]).join('、'):'首赏入池'
    g.phase=g.missing.length?'answer':'chase'
  }else if(g.phase==='answer'){
    g.helpers=[]
    const only=choices.filter(m=>m.id!=='hold').length===1
    choices.forEach((m,i)=>{
      const p=ps[i]
      for(const x of g.moves)if(x.wasSealed&&frees(m,x.seat,i)){
        if(x.seat!==i){
          g.helpers.push(i)
          g.turning=p.school+(m.back?'弃牌':'用'+m.name.split(' · ')[0])+'救回了'+ps[x.seat].school+'的'+x.name+'。'
        }
        x.sealed=false;log(i,'解封'+x.name)
      }
      for(const k of g.targets)if(fills(m,k)){
        g.fills.push({seat:i,slot:k});log(i,'补'+marks[k])
      }
      answerEffects(g,m,i,choices,only,log)
      if(m.id==='return'||m.id==='tassel'){
        const name=m.id==='return'?'飞燕剑':'剑穗'
        p.saved.push(name);log(i,'收回'+name)
      }
      if(m.id==='return+tassel'){
        const same=choices.some((x,j)=>j!==i&&frees(x,i,j))
        if(same)g.block=true
        log(i,same?'两人同救，剑穗拦路':'无人同救，未能拦路')
      }
      if(m.cost[0]==='mirror'&&!m.back&&m.cost.length===1&&m.free!==i){p.silver+=2;log(i,'得 2 银')}
      if(m.qi)log(i,'耗一气')
      if(m.back)log(i,'背面救场')
      if(m.id==='hold')log(i,'保留变招')
    })
    g.missing=g.missing.filter(k=>!g.fills.some(x=>x.slot===k)&&!g.moves.some(x=>x.slot===k&&!x.sealed))
    if(!g.missing.length&&only){
      const i=choices.findIndex(m=>m.id!=='hold')
      g.rescuer=i
      ps[i].merit++;log(i,'独力救场，声望 ＋1')
    }
    for(const x of g.moves.filter(x=>x.sealed)){
      const y=g.fills.find(y=>y.slot===x.slot)
      if(y)g.turning=ps[y.seat].school+'用'+choices[y.seat].name+'补上了'+marks[x.slot]+'，但'+x.name+'仍被封。'
    }
    for(const x of g.moves.filter(x=>x.wasSealed)){
      const same=choices.flatMap((m,i)=>frees(m,x.seat,i)?[ps[i].school]:[])
      if(same.length>1)g.turning=same.join('、')+'同时去救'+x.name+'。'+(g.block?'全队已拦路。':'多人同时出手，无人获得独力救场的声望。')
    }
    if(!g.turning&&g.rescuer!=null)g.turning=ps[g.rescuer].school+'独力救场，其他人都留了招。'
    if(g.missing.length){
      // Distinguish redundant fills from two players rescuing the same card.
      for(const k of g.targets){
        const actors=choices.flatMap((m,i)=>fills(m,k)||g.moves.some(x=>x.slot===k&&x.wasSealed&&frees(m,x.seat,i))?[ps[i].school]:[])
        if(actors.length>1){
          g.turning=actors.join('、')+'都去救了'+marks[k]+'，却漏了'+g.missing.map(s=>marks[s]).join('、')+'。'
          break
        }
      }
    }
    if(choices.every(m=>m.id==='hold'))g.turning='大家都在等别人出手，最后没有人救场。'
    g.phase=g.missing.length?'end':'chase'
    report.text=g.missing.length?'未完成'+g.missing.map(k=>marks[k]).join('、')+'，首赏落空':'破局成功，首赏入池'
  }else{
    const left=ps.filter((p,i)=>choices[i].id==='leave')
    const stayed=ps.filter(p=>!left.includes(p))
    g.stayed=ps.flatMap((p,i)=>choices[i].id==='leave'?[]:[i])
    const [first,extra]=g.prizes??rewards(g.foe)
    const pool={silver:2,items:[first]}
    const clash=ps.length===2&&left.length===2
    if(left.length)divide(pool,left,!clash&&(left.length===1||!stayed.length))
    const {block,cut,clash:excess}=hunt(g,choices,left,log)
    const enemy=g.foe==='judge'?'判官':foes[g.foe].name
    if(!stayed.length)report.text=clash?'双退失宝，各得 1 银':'全员撤出，分完首赏'
    else if(excess)report.text='多人争斩，赤羽盗惊飞，未领的奖励散失'
    else if(block&&cut){
      g.caught=true
      pool.silver+=4;pool.items.push(extra)
      divide(pool,stayed,true)
      report.text='拦斩合击，擒获'+enemy
    }else report.text='少了'+(block?'追斩':'拦路')+'，'+enemy+'脱身，未领的奖励散失'
    if(excess)g.finale=g.cutters.map(i=>ps[i].school).join('、')+'一起出斩。赤羽盗只怕一刀，刀多反而惊走了他。'
    else if(stayed.length===1&&g.caught)g.finale=stayed[0].school+'独自留下，拿到了整份追赏。'
    else if(!stayed.length&&clash)g.finale='两人都想独拿首赏，结果各得 1 银，物品散失。'
    else if(stayed.length&&!cut&&!block)g.finale='追击缺少拦路和出斩。'
    if(left.length>1&&stayed.length)report.text=left.length+' 人同撤，'+(left.length===2?'各得 1 银。':'2 银不够分，全都空手撤出。')+report.text
    if(left.length===1)report.text=left[0].school+'独退拿走首赏。'+report.text
    g.phase='end'
  }
  if(g.phase==='end'){
    g.result=report.text
    for(const p of ps)p.score=p.merit+p.items.reduce((n,c)=>n+c.points,0)
  }
  g.step++
}
function divide(pool,group,all){
  const order=group.slice()
  for(let i=order.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[order[i],order[j]]=[order[j],order[i]]
  }
  const each=Math.floor(pool.silver/group.length)
  for(const p of order){p.silver+=each;pool.silver-=each}
  if(!all)return
  for(let i=0;i<pool.silver;i++)order[i].silver++
  pool.silver=0
  // 首赏与追赏按随机座次轮发。
  pool.items.forEach((item,i)=>order[i%order.length].items.push(item))
  pool.items=[]
}
export function lock(g,i,step,id){
  const p=g.players[i]
  if(step!==g.step||p.choice||g.phase==='end')throw Error('已锁定或当前手已结束')
  const choice=options(g,i).find(m=>m.id===id)
  if(!choice)throw Error('这招当前不可用')
  p.choice=choice
  if(g.players.every(q=>q.choice))reveal(g)
}
export function snapshot(g,i){
  const {players,reviews,...state}=g,p=players[i]
  return {...state,me:i,alternatives:reviews?.[i],shareNote:shareNote(g,i),hand:p.hand,selected:p.choice?.id,options:options(g,i),
    players:players.map(({hand,choice,...pub})=>({...pub,ready:!!choice}))}
}
