import {sects,schools,paths,pathText,resolveStyle,exitGift,disciplines} from './content.mjs'

export function mountPractice(root) {
  const buttons=(key,values,current)=>values.map((name,i)=>
    `<button type="button" data-${key}="${i}" aria-pressed="${i===current}" class="${i===current?'':'alt'}">${name}</button>`).join('')
  let sect=2,path=0,level=1,hand=1,helpers=1,leave=false,others=1
  function render() {
    const school=schools[sect]
    const cards=[[],['art'],['scheme'],['art','scheme']][hand].map(key=>({key}))
    const p={sect,guard:3,charged:true,blades:1,training:[0,0,0]}
    p.training[path]=level+1
    const ctx={wave:2,left:1,helpers,partner:1,partnerPlayed:helpers>0,hold:sect===1,
      spend:sect===0?3:sect===2?1:0}
    const move=resolveStyle(p,cards,ctx)
    const base=resolveStyle({...p,training:[0,0,0]},cards,ctx)
    const leaving=others+Number(leave)
    const gift=exitGift(p,{leave,stay:!leave,leaving,remaining:3-leaving})
    const income=leave?(leaving===1?7:Math.floor(7/leaving))+(move.share&&leaving>1?2:0)+(move.steal&&leaving===1?3:0):0
    const detail=['消耗 3 点护体','已有气，出剑选守阴','消耗 1 点剑意','已有一人撤出','已结伴，有人出牌时搭档优先出牌','本次不押银'][sect]
    const result=leave?['独退，带走宝藏','撞退，宝藏留场','全撤，余银和宝藏另行随机分配'][others]:['大家继续，宝藏留场','对手独退，拿走宝藏','两人同撤，你独自留下争宝'][others]
    root.innerHTML=`<div class="line"><h2>试招台</h2><small>单人推演 · 不计入对局</small></div>
      <div class="row">${buttons('school',sects,sect)}</div>
      <p class="labnote">${disciplines[sect]}</p>
      <div class="routes">${paths[sect].map(([name],i)=>`<button type="button" data-path="${i}" aria-pressed="${i===path}" class="route ${i===path?'':'alt'}"><b>${name}</b><span>${pathText(sect,i,level+1)}</span></button>`).join('')}</div>
      <div class="row">${buttons('rank',['一重','二重'],level)}</div>
      <div class="drill"><div><h3>一 · 这波怎么打？</h3>
      <small>第二波，三人在场，${detail}。假设本波获胜。</small>
      <div class="row">${buttons('hand',['平招',school.art,school.scheme,'双牌齐出'],hand)}</div>
      <div class="row">${buttons('helpers',['队友空手','一人出牌','两人出牌'],helpers)}</div>
      <div class="reading"><small>个人出力 · 未修习 ${base.power} 点</small><strong>${move.power} 点</strong>
      ${move.effect||'本波无流派加成'}${move.recover?(cards.length?' · 回收首张牌':' · 得 1 银'):''}${move.income?' · 守阴得 2 银':''}${move.bond?' · 声望＋1':''}</div></div>
      <div><h3>二 · 7 银和一件宝藏</h3><small>选择你的去留，再换对手的决定。这里只算去留所得。</small>
      <div class="row">${buttons('leave',['继续迎敌','现在撤出'],Number(leave))}</div>
      <div class="row">${buttons('others',['无人撤','一人撤','两人撤'],others)}</div>
      <div class="reading"><small>${result}</small><strong>＋${income+gift} 银</strong>含流派额外 ${gift} 银</div></div></div>`
  }
  root.onclick=e=>{
    const b=e.target.closest('button')
    if(!b)return
    const d=b.dataset
    if(d.school!==undefined){sect=+d.school;path=0}
    if(d.path!==undefined)path=+d.path
    if(d.rank!==undefined)level=+d.rank
    if(d.hand!==undefined)hand=+d.hand
    if(d.helpers!==undefined)helpers=+d.helpers
    if(d.leave!==undefined)leave=!!+d.leave
    if(d.others!==undefined)others=+d.others
    render()
    const key=Object.keys(d)[0]
    root.querySelector('[data-'+key+'="'+d[key]+'"]').focus({preventScroll:true})
  }
  render()
}
