export const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
const icons={
 mount:'M2 19 10 5 15 13 18 9 23 19ZM7 11 10 13 12 10M5 22H19M15 5a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
 book:'M12 6Q7 3 2 5V20Q7 18 12 21Q17 18 22 20V5Q17 3 12 6V21M5 9 9 10M15 10 19 9M5 13 9 14M15 14 19 13',
 sword:'M3 21 9 15M4 13 11 20M7 14 17 4 22 2 20 7 10 17M6 17 7 18',
 team:'M5 8a4 4 0 1 0 8 0 4 4 0 1 0-8 0M2 21V19Q2 14 9 14T16 19V21M16 5Q22 8 16 11M18 14Q23 15 22 21',
 join:'M11 4H21V20H11M2 12H16M10 6 16 12 10 18',
 sound:'M3 9H7L12 5V19L7 15H3ZM16 8Q20 12 16 16M19 5Q26 12 19 19',
 mute:'M3 9H7L12 5V19L7 15H3ZM16 10 21 15M21 10 16 15',
 scroll:'M5 21H17Q21 21 21 17H9Q9 21 5 21T2 17H5V6Q5 3 9 3H20Q22 3 22 7H18Q18 3 20 3M18 7V17M9 9H14M9 13H14',
 arrow:'M2 12H22L15 7M22 12 15 17',
 back:'M22 12H2L9 7M2 12 9 17',
 star:'M12 1Q13 11 23 12 13 13 12 23 11 13 1 12 11 11 12 1Z',
 lantern:'M6 6Q12 4 18 6C22 8 22 15 18 17Q12 19 6 17C2 15 2 8 6 6ZM8 3H16M8 20H16M12 20V23M10 6Q7 11 10 17M14 6Q17 11 14 17',
 check:'M4 12 9 17 21 5',close:'M5 5 19 19M19 5 5 19',eye:'M1 12Q12 -3 23 12 12 27 1 12ZM9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
 wind:'M2 8H14a3 3 0 1 0-3-3M4 12H19a3 3 0 1 0-2-5M2 16H13a3 3 0 1 1-3 3',
 copy:'M8 8H21V22H8ZM4 16H2V2H15V5',
}
export const icon=n=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[n]}"/></svg>`
const styles={华山:'归燕',武当:'拂柳',少林:'劈浪',峨眉:'听雨',丐帮:'穿云',日月:'照影'}
const treasures={
  走马灯:'记住收招人。下次有人使这一招，灯中人代他出手，他的影子换进灯里。',
  买命钱:'轮到这招时抛钱。字面照打，花面在上一招结束。',
  春秋笔:'此招一出，打完后将这一页挪到本次起手之前。',
  无弦弓:'此招若在第二手，最后一手改读起手前一页。',
  忘川酒:'使出此招，陆遥忘记见过的独门绝技。酒尽即消失。'
}
const hands=['起手','接招','收招']
const chapters=['少年','成名','宗师']
const toNames=(v,ids)=>ids.map(i=>who(v,i)).join('、')
const who=(v,i)=>i===-2?'险情':i===-1?'陆遥':esc(v.players[i]?.name)
const tag=(s)=>`<span class="tag">${s}</span>`
const button=(id,label,cls='',attrs='')=>`<button type="button" class="${cls}" data-do="${id}" ${attrs}>${label}</button>`
const act=(id,label,cls='primary',attrs='')=>`<button class="${cls}" data-act="${id}" ${attrs}>${label}</button>`
export const close=()=>button('close',icon('close'),'round','aria-label="关闭"')
export const heading=t=>`<div class="modalHead"><h2 id="modalName">${t}</h2>${close()}</div>`
export function home(){
 return `<section class="titleScreen">
 <h1>天下武谱<span class="seal">武林</span></h1>
 <p class="verse">十八载同舟，一朝问剑</p>
 <div class="modes">
 ${button('create',icon('team')+'创建房间'+icon('arrow'),'brush')}
 ${button('join',icon('join')+'加入房间'+icon('arrow'),'brush')}
 ${button('solo',icon('sword')+'单人试炼'+icon('arrow'),'brush')}
 </div></section>
 <footer><span><i></i>局域网联机 <em>·</em> 2–4 人</span><span>天下武谱　/　试玩版</span></footer>`
}
const relList=Object.keys(treasures).slice(1)
export function entry(mode,code='',taken=[],name='',school='',relic='买命钱'){
 const joining=mode==='join',solo=mode==='solo'
 const auto=school&&!taken.includes(school)?school:Object.keys(styles).find(s=>!taken.includes(s))
 return `${heading(joining?'加入房间':solo?'单人试炼':'创建房间')}<form id="enter" data-mode="${mode}">
 ${joining?`<label>房间号<input name="code" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required value="${esc(code)}" placeholder="输入六位房间号"></label>`:''}
 <label>江湖名<input name="name" maxlength="10" autocomplete="off" value="${esc(name)}" placeholder="可留空，入江湖后自动取名"></label>
 <div class="sub">拜入门派 <small>人在场时，优先接下本门绝活</small></div>
 <div class="schools">${Object.entries(styles).map(([s,m])=>`<label><input type="radio" name="school" value="${s}" ${taken.includes(s)?'disabled':s===auto?'checked':''}><span>${s}<small>${taken.includes(s)?'已选':m}</small></span></label>`).join('')}</div>
 ${joining?'':`<label class="relicPick">三十岁奇宝<select name="relic">${relList.map(n=>`<option ${relic===n?'selected':''}>${n}</option>`).join('')}</select></label><p class="hint" id="relicInfo">${treasures[relic]}</p>`}
 <p class="hint">${solo?'一人分饰两位侠客，轮到谁就替谁选。':joining?'请与房主连入同一局域网。':'开房后发送邀请链接，等朋友来齐再出发。'}</p>
 <button type="submit" class="primary">${solo?'开始试炼':joining?'加入房间':'创建房间'} ${icon('arrow')}</button></form>`
}
export const relicText=n=>treasures[n]||''
export const guide=()=>heading('初入江湖')+`<div class="reading">
<h3>十八岁同行，三十六岁问剑</h3><p>六趟冒险，救下故人便收到请帖。最后与昔日同伴陆遥论剑，三擂赢两擂，全队获胜。</p>
<h3>一 · 备招</h3><p>选三张随机带一张，门派绝活始终在身。初次之后，只有三张又没有独门时自动抽。看事件的成功条件，找出需要谁出手。</p>
<h3>二 · 拜师或同行</h3><p>留下能学武，却赶不上这一桩事。若无人拜师，陆遥马上学会这一招，随同行者救人。全员留下就会失手。</p>
<h3>三 · 读三招</h3><p>从起手顺时针读谱。先看在场的绝活主人，再看谁带到了，其次是陆遥学会的招。都没有就沿用上一手。多人同接，按轮值顺序。</p>
<h3>四 · 写下后招</h3><p>自练能把书放入收藏。传世让天下唯一的一页换位置，宝物随页同行。亲历的往事还可能让你悟出独门绝技。若陆遥亲眼见过，论剑时就瞒不过他了。</p>
<h3>五 · 故人三擂</h3><p>每两趟选一张成功帖，由当年的同行者单独赴约。陆遥起手，沿今天的武谱出招，最后一手定胜负。没有帖就让出这一擂。</p></div>`
function relic(v,m) {
 const t=v.treasures[m]
 return t?`${t.name}${t.name==='走马灯'?` · ${t.age} 岁的${who(v,t.owner)}`:''}`:''
}
const heroLine=(v,p,i)=>`<div class="person"><b>${p.school[0]}</b><span>${who(v,i)} ${i===v.me?tag('你'):''}<small>${p.school} · ${p.skill}${p.secret?`　独门「${p.secret.from} → ${p.secret.to}」${p.secret.seen?'已被识破':'未被看破'}`:''}</small></span><small>${i===0?'房主':''}</small></div>`
export function book(v,index){
 const m=v.ring[index]||v.event?.open||v.ring[0],start=v.ring.indexOf(m)
 const path=[0,1,2].map(n=>v.ring[(start+n)%12])
 return heading('天下武谱')+`<div class="wheel">${v.ring.map((s,i)=>{
 const r=i*Math.PI/6
 return button('page',s+(v.treasures[s]?`<i>${icon('lantern')}</i>`:''),s===m?'focus':path.includes(s)?'along':'',`data-i="${i}" style="left:${50+42*Math.sin(r)}%;top:${50-42*Math.cos(r)}%"`)
 }).join('')}<div><small>顺时针读三招</small><strong>${m}</strong><span>${path.join(' → ')}</span></div></div>
 <p class="hint">点选任意一页查看普通招序。宝物和独门会改变结果。</p>
 ${v.history.filter(h=>h.open===m).map(h=>`<p>${h.age} 岁 · ${h.title}　${h.success?'已留帖':'未留帖'}<br>当年　${h.steps.map(s=>s.move).join(' → ')||'无人赴险'}</p>`).join('')}
 ${Object.entries(v.treasures).map(([s,t])=>`<p><b>${s} · ${relic(v,s)}</b><br>${treasures[t.name]}</p>`).join('')}
 <h3>同路人 · 依接招顺位</h3>${(v.order||v.players.map((_,i)=>i)).map(i=>heroLine(v,v.players[i],i)).join('')}
 <p>陆遥 · ${[...new Set(v.lu)].join('、')}</p><p>你的收藏 · ${v.collection.join('、')}</p>`
}
export function archive(v){
 return heading('江湖旧事')+`<div class="reading">${[...v.history,...v.duels].reverse().map(r=>`<section><h3>${r.duel?'论剑':r.age+' 岁'} · ${esc(r.title)}　${r.success?'成':'败'}</h3>
 <p>${r.steps.map(s=>`${s.move}（${who(v,s.actor)}）`).join(' → ')}</p>
 <p>${r.attendees.length?'在场 · '+toNames(v,r.attendees):'无人赴约'}${!r.duel&&r.success?'　已获请帖':''}</p>
 <small>${r.notes.map(esc).join('　')}</small></section>`).join('')||'<p>第一桩往事，会从十八岁的渡口写起。</p>'}
 <h3>近日见闻</h3>${v.log.map(l=>`<p>${esc(l)}</p>`).join('')}</div>`
}
export function lobby(v,invite){
 return `<section class="paper lobby"><div class="eyebrow">局域网联机　·　${v.players.length} / 4 人</div><h2>等候同伴</h2>
 <div class="room">房间号 <strong>${v.code}</strong>${button('copy',icon('copy')+'复制邀请','light')}</div>
 <input id="invite" aria-label="邀请链接" readonly value="${esc(invite)}">
 ${v.players.map((p,i)=>heroLine(v,p,i)).join('')}
 <label class="relicPick">我的门派<select id="school">${Object.keys(styles).filter(s=>s===v.players[v.me].school||!v.players.some(p=>p.school===s)).map(s=>`<option value="${s}" ${s===v.players[v.me].school?'selected':''}>${s} · ${styles[s]}</option>`).join('')}</select></label>
 <p>本局奇宝　走马灯 · ${v.relic}</p>
 ${v.me===0?act('start',v.players.length<2?'还需一位同伴':'启程　'+icon('arrow'),'primary',v.players.length<2?'disabled':''):'<p>等房主带队启程…</p>'}
 </section>`
}
const chain=(v,event,report)=>{
 const steps=report?event.steps:(event.path||[]).map(move=>({move}))
 return `<div class="chain ${report?'reveal':''}">${steps.map((s,i)=>{
  const source=event.duel&&s.actor===-1&&s.reason==='陆遥沿途所学'&&v.history.find(r=>r.luLearned===s.move)
  const present=j=>v.phase==='duel'?j===v.champion:v.phase==='road'?!v.players[j].learned:v.phase==='pack'
  const owner=v.players.findIndex((p,j)=>present(j)&&p.skill===s.move)
  const can=!report&&i>0&&present(v.me)&&(owner===v.me||owner<0&&s.move!=='裂石'&&v.draw===s.move)
  return `<div class="step ${can?'mine':''} ${s.shadow?'shadow':''}" style="--n:${i}"><small>${hands[i]}</small>
  <strong>${s.move}</strong><span>${report?who(v,s.actor):can?'你能接':i===0?(event.duel?'陆遥':'险情'):v.players[owner]?.school|| (v.lu.includes(s.move)?'陆遥会':'随身可接')}</span>
  ${report?`<small>${source?`${source.age} 岁学于${esc(source.title)}`:esc(s.reason)}</small>`:v.treasures[s.move]&&i?button('relic',v.treasures[s.move].name,'tag',`data-name="${v.treasures[s.move].name}"`):''}</div>`
 }).join('')||'<p>无人赴约</p>'}</div>`
}
function pack(v,u,me){
 const final=v.phase==='finalPack',cards=u.cards||[0,1,2]
 return `<h2>${final?'定下行囊':'随身备招'}</h2>
 <p>${final?'三擂共用这三张，每次上场重新抽一张。':'选三张，随机带一张同行。绝活始终在身。'}</p>
 ${v.round===0&&!final?'<p class="hint">同行救人可得请帖。三十六岁凭帖应战，三擂赢两擂。</p>':''}
 <div class="cards">${v.collection.map((m,i)=>button('card',`<span>${m}</span><small>${cards.includes(i)?icon('check')+'已选':'换入'}</small>`,cards.includes(i)?'picked':'',`data-i="${i}" aria-pressed="${cards.includes(i)}"`)).join('')}</div>
 ${v.collection.length>3?'<p class="hint">先点选中的招式放回，再换入新招。</p>':''}
 ${act('pack',final?'锁定三招':'抽一招，去见师父','primary',cards.length===3?'':'disabled')}
 ${!final&&me.secret?act('pack',`改带独门 · 见${me.secret.from}出${me.secret.to}`,'light','data-secret="1"')+'<p class="hint">放弃抽牌。若当场使出，陆遥见过便能在论剑时识破。</p>':''}`
}
function forecast(v){
 const o=v.opportunities?.[0]
 return o?`<p class="note">自练可参悟「${o.title}」<br><b>见${o.from}，出${o.to}</b>，截下别人的招。<small> 同一往事只传一人。</small></p>`:''
}
function markedPath(v,moves){
 return moves.map((m,i)=>i&&v.treasures[m]?`<b class="marked">${m}〔${relic(v,m)}〕</b>`:m).join(' → ')
}
function study(v,u,me){
 const choice=v.options[u.publish]
 return `<h2>习得「${me.learned}」</h2><p>自练，收入收藏。传世，抽走这页插进往事，宝物也一起搬走。</p>
 ${forecast(v)}
 ${act('train','自练 · 收入收藏',choice?'light':'primary')}
 ${v.options.length?`<h3>传世 · 选一处试排</h3>
 <div class="targets">${v.options.map((o,i)=>button('preview',o.title+' · '+hands[o.slot-1],i===u.publish?'picked':'',`data-i="${i}"`)).join('')}</div>`:'<p>这趟没有可换的位置。</p>'}
 ${choice?`<div class="changes">${choice.changes.map(c=>`<p><b>${c.title}</b><del>${markedPath(v,c.before)}</del>今　${markedPath(v,c.after)}</p>`).join('')}</div>${act('publish','确认传世 · 放弃自练','primary',`data-i="${u.publish}"`)}`:''}`
}
function actionPanel(v,u,me){
 if(!v.pending.includes(v.me)){
  return `<h2>${me.learned&&v.phase==='road'?'已留下拜师':'静候同伴'}</h2>
  ${v.phase==='pack'&&v.draw?`<p>已备好随身招「${v.draw}」。</p>`:''}
 <p>${v.phase==='road'&&!me.learned?'你的选择已锁定。':''}等候 ${toNames(v,v.pending)} 完成选择。</p>
  ${button('book',icon('book')+'查看武谱','light')}`
 }
 switch(v.phase){
 case 'pack':case 'finalPack':return pack(v,u,me)
 case 'road':return `<h2>拜师，还是同行？</h2>
 <div class="teacher"><div>师父传授<strong>${v.teacher}</strong></div>
 <p>${v.event.path.slice(1).includes(v.teacher)?'这招就在眼前的招序里。':'这招不在本趟的普通招序里。'}无人拜师，陆遥就学会它。今天帮你，论剑时对付你。</p></div>
 <p>随身 · <b>${v.usingSecret?'独门 '+me.secret.from+' → '+me.secret.to:v.draw}</b></p>
 ${forecast(v)}
 ${act('go',icon('wind')+'同行 <small>去救人，争取请帖</small>')}
 ${act('stay',icon('scroll')+'拜师 <small>学这招，错过本趟</small>','light')}
 <p class="hint">同时暗选。若全员留下，这趟就无人赴险。</p>`
 case 'report':{
  const r=v.last
  return `<div class="verdict"><h2>${r.duel?r.success?'此擂得胜':'陆遥胜出':r.success?'故人留帖':'此行失手'}</h2>
  ${!r.duel&&v.players.some(p=>p.learned)?`<p>拜师 · ${v.players.flatMap((p,i)=>p.learned?[who(v,i)+'学'+p.learned]:[]).join('、')}</p>`:''}
 <p>${r.attendees.length?'赴约 · '+toNames(v,r.attendees):r.duel?'这一段岁月没有留下请帖。':'所有人都去拜师了。'}</p>
  ${r.luLearned?`<p>陆遥学会了「${r.luLearned}」</p>`:''}
  ${r.notes.map(n=>`<p class="note">${esc(n)}</p>`).join('')}
  ${!r.duel&&r.success?`<p>三十六岁，${toNames(v,r.attendees)} 可赴此约。</p>`:''}
  ${act('next','继续　'+icon('arrow'))}
  ${button('replay',icon('eye')+'再看一次','quiet')}</div>`
 }
 case 'study':return study(v,u,me)
 case 'insight':return `<h2>悟出独门一式</h2><p>回想旧事，只换这一手，你便能破局。本局只可悟一次。</p>
 ${v.options.map((o,i)=>act('learn',`${o.title}　见${o.from}出${o.to}`,'light',`data-i="${i}"`)).join('')}
 ${act('skip','暂不领悟','quiet')}`
 case 'ticket':return `<h2>请谁来应战？</h2><p>你代全队选帖。陆遥起手，按今日招序，最后一招定胜负。</p>
 ${v.tickets.map(t=>`<h3>${t.age} 岁 · ${t.title}</h3><p>今日　${markedPath(v,t.path)}</p>
 ${t.attendees.map(i=>act('choose',`${who(v,i)} · ${v.players[i].skill}　赴约`,'light',`data-event="${t.id}" data-player="${i}"`)).join('')}`).join('')}`
 case 'duel':return `<h2>与陆遥问剑</h2><p>陆遥起手，你要接下最后一剑。三张中随机带一招。</p>
 <p class="note">${v.history[v.event.id]?.age} 岁那年，${who(v,v.history[v.event.id]?.steps.at(-1)?.actor)}用「${v.history[v.event.id]?.steps.at(-1)?.move}」收招。</p>
 <p>${(v.cards||[]).join('　')}</p>${act('fight','抽招应战')}
 ${me.secret?me.secret.seen?'<p>陆遥已看破你的独门绝技。</p>':act('fight',`改带独门 · 见${me.secret.from}出${me.secret.to}`,'light','data-secret="1"'):''}`
 default:return ''
 }
}
export function game(v,u){
 const me=v.players[v.me],report=v.phase==='report',end=v.phase==='end',final=v.age===36||v.phase==='finalPack'||end
 const preview=v.phase==='study'&&v.options[u.publish]
 const old=preview&&v.history.find(h=>h.id===preview.event)
 const e=report?v.last:old?{...old,path:preview.changes.find(c=>c.title===old.title)?.after||old.path}:v.event
 const art=e?.id!=null&&e.id>=0?e.id:4
 const title=end?(v.winner==='team'?'问剑得胜':'陆遥胜出'):e?.title||(v.phase==='ticket'?'故人来请':'故人论剑')
 const goal=old?'试排只改变今后的招序。当年的成败与赴约人照旧。':end?'十八年江湖路，今日各自珍重。':final?'陆遥起手，收招的一方得胜。三擂先取两胜。':e?.goal
 return `<section class="adventure">
 <div class="line"><b>${final?'三十六岁':v.age+' 岁'}　${final?'论剑':chapters[Math.floor(v.round/2)]+'篇'}</b>
 <div class="years">${[18,21,24,27,30,33,36].map(a=>`<span class="${a===v.age?'now':a<v.age?'past':''}">${a}</span>`).join('')}</div>
 <span class="${report?'lateScore':''}">${final?`你们 ${v.score[0]} ∶ ${v.score[1]} 陆遥`:`故人帖　${v.history.filter(r=>r.success).length} / 6`}</span></div>
 <div class="spread"><div class="scene"><div class="painting" style="--x:${art%2*100}%;--y:${Math.floor(art/2)*50}%"></div>
 <div class="intro"><div class="eyebrow">${old?'传世试排 · '+old.age+' 岁':end?'江湖终章':final?'故人三擂 · '+(chapters[v.stage]||'问剑'):'江湖奇遇 · 第'+(v.round+1)+'趟'}</div>
 <h2>${esc(title)}</h2><p>${esc(goal)}</p>
 ${!final&&!old&&!report&&e?.reward?button('relic',icon('lantern')+'救成可得 · '+e.reward,'reward',`data-name="${e.reward}"`):''}</div>
 <div class="lower">${e&&!end?chain(v,e,report):''}
 ${v.phase==='ticket'?`<div class="memory">${v.tickets.map(t=>{const s=v.history[t.id].steps.at(-1);return `<p>${t.title}　当年由${who(v,s.actor)}以「${s.move}」收招</p>`}).join('')}</div>`:''}
 ${!end&&e&&!report?'<small>普通招序 · 宝物和独门可变招</small>':''}</div></div>
 <div class="paper decision">
 ${end?`<h2>${v.score[0]} ∶ ${v.score[1]}</h2><p>你们与陆遥的最后一战</p>
 ${v.duels.map(d=>`<p>${esc(d.title)}　<b>${d.success?'你们胜':'陆遥胜'}</b></p>`).join('')}
 ${button('archive','回看十八年','light')}
 ${v.me===0||v.solo?act('again','再闯江湖'):'<p>等待房主再开一局</p>'}${button('home','回到主菜单','quiet')}`:
 `<div class="identity"><b>${who(v,v.me)}</b><span>${me.school} · 绝活 ${me.skill}</span>${v.solo?tag('双席轮控'):''}</div>${actionPanel(v,u,me)}`}
 </div></div>
 <div class="under"><div>${v.players.map((p,i)=>`<span class="${i===v.me?'you':''}">${who(v,i)} <small>${p.learned&&v.phase==='road'?'拜师中':p.skill}</small></span>`).join('')}<span>陆遥 <small>${[...new Set(v.lu)].join(' · ')}</small></span></div>
 ${button('book',icon('book')+'天下武谱','tool')+button('archive',icon('scroll')+'旧事','tool')}</div></section>`
}
