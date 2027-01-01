// One encounter. Card definitions are shared with the table, hidden moves stay on the server.
export const kits={
  华山:['fly','return','heavy','tassel'],武当:['qi','yin','mirror','palm'],
  少林:['break','hit','guard','aid'],峨眉:['break','hit','guard','aid']
}
export const marks={break:'破甲',hit:'击中',guard:'护人'}
export const cards={
  fly:['飞燕剑','击中，留下剑影。被架时可以燕返解封。','hit'],
  return:['燕返','救回被封的飞燕剑。若留到追击，剑已生效时可独追。'],
  heavy:['断岳剑','劈开护甲，给同伴留下击中的机会。','break'],
  tassel:['剑穗','有剑影可补破甲。接燕返，赌同伴也来解封。'],
  qi:['归元诀','破甲并蓄一气，留给两仪剑或回风掌。','break'],
  yin:['两仪剑','可起手击中。留在手里，耗气可补击中或独追。','hit'],
  mirror:['太极镜','解封任意一招。救同伴得 2 银，或接回风掌。'],
  palm:['回风掌','击中并蓄气。留在手中可接太极镜再补一处。','hit'],
  break:['破甲式','起手击破护甲。','break'],hit:['点穴手','起手击中判官。','hit'],
  guard:['护心诀','护住人质。','guard'],aid:['解围','解除一名同伴的封招。']
}
export function battle(schools,lead=0){
  return {phase:'open',step:1,lead,targets:schools.length>2?['break','hit','guard']:['break','hit'],
    moves:[],missing:[],fills:[],block:false,history:[],result:'',
    players:schools.map(school=>({school,hand:[...kits[school]],choice:null,qi:false,shadow:false,
      token:true,merit:0,silver:0,items:[],saved:[],score:0}))}
}
export function options(g,i){
  const p=g.players[i],out=[]
  const add=(id,name,tip,props={})=>out.push({id,name,tip,cost:[],...props})
  const card=(key,tip,props={})=>add(key,cards[key][0],tip,{cost:[key],...props})
  const has=key=>p.hand.includes(key)
  if(g.phase==='open'){
    for(const key of p.hand)if(cards[key][2])card(key,cards[key][1],{slot:cards[key][2]})
    add('basic','基础击','不用手牌，尝试击中。也可能被判官架住。',{slot:'hit'})
    if(g.targets.includes('guard'))add('protect','基础护','不耗手牌，护住人质。',{slot:'guard'})
  }
  if(g.phase==='answer'){
    add('hold','留招','保留变招机会。若无人补齐缺口，本场失手。')
    if(!p.token)return out
    const sealed=g.moves.filter(m=>m.sealed)
    if(has('return')&&g.moves[i].id==='fly'&&g.moves[i].sealed){
      card('return','解封自己的飞燕剑，收剑入库。可再接剑穗。',{free:i})
      if(has('tassel'))add('return+tassel','燕返 → 剑穗','不再收剑。若同伴也解封飞燕剑，追击时全队已有拦路。',{free:i,cost:['return','tassel'],parent:'return'})
    }
    if(has('tassel')&&p.shadow&&g.missing.includes('break'))card('tassel','以剑影补破甲，收回剑穗。',{fill:'break'})
    if(has('yin')&&p.qi&&g.missing.includes('hit'))card('yin','耗一气另补击中。原先被架的剑仍被封。',{fill:'hit',qi:true})
    for(const m of sealed){
      const j=m.seat
      if(has('mirror')){
        const id='mirror:'+j
        add(id,'太极镜 · '+m.name,'解除'+g.players[j].school+'的封招'+(i!==j?'，得 2 银。':'，救自己无银奖。'),{free:j,cost:['mirror']})
        if(p.qi&&has('palm'))for(const k of g.missing.filter(k=>k!==m.slot)){
          add(id+'+palm:'+k,'太极镜 → 回风掌','解封'+m.name+'并补'+marks[k]+'。耗一气，放弃银奖。',{free:j,fill:k,qi:true,cost:['mirror','palm'],parent:id})
        }
      }
      if(has('aid')&&j!==i)add('aid:'+j,'解围 · '+m.name,'为'+g.players[j].school+'解封。',{free:j,cost:['aid']})
    }
    for(const key of p.hand){
      const cost=[key]
      for(const m of sealed)add('save:'+key+':'+m.seat,'解封 '+m.name,'弃'+cards[key][0]+'，解除'+g.players[m.seat].school+'的封招，不触发牌效。',{cost,free:m.seat,back:true})
      for(const k of g.missing)add('fill:'+key+':'+k,'补'+marks[k],'弃'+cards[key][0]+'，补'+marks[k]+'，不解封原招。',{cost,fill:k,back:true})
    }
  }
  if(g.phase==='chase'){
    add('leave','撤出','仅你撤就拿走秘籍和 2 银。'+(g.players.length===2?'双退各得 1 银，秘籍散失。':'多人撤且有人追，只分整银。全撤则分完。'))
    add('block','拦路','还要有人追斩才能抓住判官。')
    add('cut','追斩',g.block?'剑穗已经拦路，追斩即可拿下。':'需要另一人拦路或出绝招。')
    if(p.token&&p.shadow&&has('return')&&!g.moves[i].sealed)card('return','耗变招，燕返一人完成拦路与追斩。',{both:true})
    if(p.token&&p.qi&&has('yin'))card('yin','耗一气和变招，两仪剑独自拦路与追斩。',{both:true,qi:true})
  }
  return out
}
function reveal(g){
  const ps=g.players,choices=ps.map(p=>p.choice)
  const lines=choices.map((m,i)=>({school:ps[i].school,name:m.name,art:m.back?[]:m.cost,detail:''}))
  const log=(i,text)=>{lines[i].detail=[lines[i].detail,text].filter(Boolean).join(' · ')}
  const report={phase:g.phase,lines,text:''}
  g.history.push(report)
  ps.forEach((p,i)=>{
    const m=choices[i]
    p.hand=p.hand.filter(k=>!m.cost.includes(k))
    if(m.qi)p.qi=false
    if(m.both||g.phase==='answer'&&m.id!=='hold')p.token=false
    p.choice=null
  })
  if(g.phase==='open'){
    g.moves=choices.map(({id,slot,name},i)=>{
      if(['qi','palm'].includes(id)){ps[i].qi=true;log(i,'蓄气')}
      if(id==='fly'){ps[i].shadow=true;log(i,'留下剑影')}
      return {seat:i,id,name,slot,sealed:false}
    })
    const order=g.moves.slice(g.lead).concat(g.moves.slice(0,g.lead))
    for(const slot of ps.length===4?['hit','break']:['hit']){
      const m=order.find(m=>m.slot===slot)
      if(m){m.sealed=true;log(m.seat,'被封')}
    }
    g.missing=g.targets.filter(k=>!g.moves.some(m=>m.slot===k&&!m.sealed))
    report.text=g.missing.length?'还缺'+g.missing.map(k=>marks[k]).join('、'):'首赏入池'
    g.phase=g.missing.length?'answer':'chase'
  }else if(g.phase==='answer'){
    const only=choices.filter(m=>m.id!=='hold').length===1
    choices.forEach((m,i)=>{
      const p=ps[i]
      if(m.free!=null){g.moves[m.free].sealed=false;log(i,'解封'+g.moves[m.free].name)}
      if(m.fill){g.fills.push({seat:i,slot:m.fill});log(i,'补'+marks[m.fill])}
      if(m.id==='return'||m.id==='tassel'){
        const name=m.id==='return'?'飞燕剑':'剑穗'
        p.saved.push(name);log(i,'收回'+name)
      }
      if(m.id==='return+tassel'){
        g.block=choices.some((x,j)=>j!==i&&x.free===i)
        log(i,g.block?'两人同救，剑穗拦路':'无人同救，未能拦路')
      }
      if(m.cost[0]==='mirror'&&!m.back&&m.cost.length===1&&m.free!==i){p.silver+=2;log(i,'得 2 银')}
      if(m.qi)log(i,'耗一气')
      if(m.back)log(i,'背面救场')
      if(m.id==='hold')log(i,'保留变招')
    })
    g.missing=g.missing.filter(k=>!g.fills.some(x=>x.slot===k)&&!g.moves.some(x=>x.slot===k&&!x.sealed))
    if(!g.missing.length&&only){
      const i=choices.findIndex(m=>m.id!=='hold')
      ps[i].merit++;log(i,'独力救场，声望 ＋1')
    }
    g.phase=g.missing.length?'end':'chase'
    report.text=g.missing.length?'未完成'+g.missing.map(k=>marks[k]).join('、')+'，首赏落空':'破局成功，首赏入池'
  }else{
    const left=ps.filter((p,i)=>choices[i].id==='leave')
    const stayed=ps.filter(p=>!left.includes(p))
    const pool={silver:2,items:[{name:'公共秘籍',points:5}]}
    const clash=ps.length===2&&left.length===2
    if(left.length)divide(pool,left,!clash&&(left.length===1||!stayed.length))
    const block=g.block||choices.some(m=>m.both||m.id==='block')
    const cut=choices.some(m=>m.both||m.id==='cut')
    if(!stayed.length)report.text=clash?'双退失宝，各得 1 银':'全员撤出，分完首赏'
    else if(block&&cut){
      pool.silver+=4;pool.items.push({name:'人脉',points:3})
      divide(pool,stayed,true)
      report.text='拦斩合击，擒获判官'
    }else report.text='少了'+(block?'追斩':'拦路')+'，判官脱身，未领的奖励散失'
    if(left.length>1&&stayed.length)report.text=left.length+' 人同撤，只分整银。'+report.text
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
  const {players,...state}=g,p=players[i]
  return {...state,me:i,hand:p.hand,selected:p.choice?.id,options:options(g,i),
    players:players.map(({hand,choice,...pub})=>({...pub,ready:!!choice}))}
}
