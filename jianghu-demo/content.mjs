export const ages = [18, 21, 24, 27, 30, 33, 36]
export const stats = ['内功', '身法', '悟性']
export const baseStats=(sect,growth=[])=>stats.map((_,i)=>(i===schools[sect].attr?5:4)+(growth[i]??0))
export const sects = ['少林', '武当', '华山', '丐帮', '峨眉', '日月神教']
const names = [
  '觉明 慧远 玄慈 圆通 行空 澄心 明照 了尘 法言 无念',
  '沈砚 方云松 白鹤鸣 卓行云 江一苇 陶观澜 钟鹤 许青川 叶怀真 林疏竹',
  '林照雪 陆观棋 谢青萝 施九峰 闵清和 柳霜亭 顾长风 宋寒舟 楚青崖 萧云岫',
  '梁破浪 叶知秋 杜三娘 费小七 许连舟 乔半斤 齐老六 何长街 鲁小满 余半山',
  '温如玉 洛绣 云鹭 苏雪衣 秦秋水 许晚晴 何寻梅 周瑶 白佩兰 祝芷',
  '祝红衣 燕无声 祁明月 石照夜 曲小楼 尹晴 顾星河 韩孤雁 闻人秋 桑月'
]
export const heroes = names.flatMap((group,sect)=>group.split(' ').map(name=>({name,sect})))
export const schools = [
 ['守阵','留到下一波，替队友兜底','伏魔掌','＋4，波末存 3 护体，上限 6','舍身符','＋3，没人跟出时再加 3'],
 ['蓄势','空手蓄气，选好爆发时机','两仪剑','＋4，有气时再加 5 并耗气','归元诀','＋3，波末蓄气。空手也能蓄气，最多一层'],
 ['合剑','双牌抢攻，还是拆开救两场','破云剑','＋4，同出任意锦囊再加 2','剑穗','＋3，同出武功再加 3'],
 ['拾遗','等人先走，或跟着撞退','游龙杖','＋4，每名已撤者再加 2，最多加 6','分金帖','＋3，紧接着与别人同撤额外得 2 银'],
 ['同心','猜谁愿意一起出手','回风剑','＋4，暗选的搭档出牌时再加 3','同心结','＋3，暗选的搭档出牌且获胜，得 1 点声望'],
 ['夺先','抢独功，亮出野心再决定去留','孤月斩','＋4，无队友出牌时再加 5','夺宝令','＋3，紧接着独退且有人留，额外得 3 银']
].map(([style,goal,art,artText,scheme,schemeText],i)=>({style,goal,art,artText,scheme,schemeText,attr:i%3}))
export const common=[['开路烟','＋4，首波只有你出牌且胜，下波得临时追风索'],['追风索','＋4，已有队友撤出时接镖，本场通关得人脉，不叠加'],['双飞针','＋3，恰好两人出牌且胜，两人下波各得临时回燕镖，每波限一次']]
export const studyRounds=[0,2,4]
export const paths=[
 [['金钟','只打舍身符'],['无相','空手消耗护体'],['断后','留下且有人撤出']],
 [['坐忘','空手蓄气'],['太极','有气时出剑守阴'],['随云','与人同撤']],
 [['独孤','只出一张破云剑'],['飞剑','空手消耗剑意'],['追风','留下且有人撤出']],
 [['拾荒','有人已撤时打分金帖'],['打狗','独自出牌且打游龙杖'],['散财','与人同撤']],
 [['并蒂','搭档出牌且打回风剑'],['照影','搭档空手且打同心结'],['守约','全员继续']],
 [['孤星','独自出牌且打孤月斩'],['暗渡','两名队友出牌（双人局一名）且打夺宝令'],['夺魁','独退且有人留']]
]
export function pathText(sect,i,level) {
  return paths[sect][i][1]+(i===2?'，得 '+level+' 银':'，出力＋'+level*2+(level===2?'，本场首次触发且胜，回收一张出牌或得 1 银':''))
}
export function exitGift(p,c) {
  const match=[c.stay&&c.leaving>0,c.leave&&c.leaving>1,c.stay&&c.leaving>0,
    c.leave&&c.leaving>1,c.stay&&c.leaving===0,c.leave&&c.leaving===1&&c.remaining>0]
  return match[p.sect]?p.training[2]||0:0
}
export const disciplines=[
 '护体跨地点保留。每波可消耗 3 或 6 点，等量增加出力。',
 '先阴后阳。蓄气出剑时可改为守阴，放弃爆发，获胜得 2 银并保留气。',
 '武功和锦囊同出攒 1 剑意，跨地点保留，上限 2。花 1 点加 3，花 2 点加 7。',
 '每场可带四张。指定一张藏牌，若离场时没打出，便收回库存。',
 '每波暗选一名搭档。两人一起出牌可完成目标，对方出牌还能触发本门招式。',
 '撤出时可押最多 2 银。独退且有人留，净赚双倍押银。撞退损失押银。'
]
export function resolveStyle(p,cards,{wave,size=4,left,helpers,spend=0,hold=false,partner=null,partnerPlayed=false}) {
  const has=k=>cards.some(c=>c.key===k)
  const art=has('art'), scheme=has('scheme'), trick=cards.some(c=>!isArt(c))
  let power=cards.length?0:1
  for(const c of cards)power+=basePower(c)
  const additions=[]
  const add=(name,value)=>{
    if(value){power+=value;additions.push([name,value])}
  }
  const solo=cards.length===1
  const dawn=has('line4')&&p.charged&&!art
  if(has('line0')&&spend>=3)add('降魔杵',4)
  if(dawn)add('朝阳剑耗气',6)
  if(!cards.length&&p.previous?.includes('line7'))add('龟息诀',5)
  if(has('line9')&&solo&&p.previous?.length===1&&isArt({key:p.previous[0]}))add('燕返',5)
  if(has('line18')&&partner!=null&&!partnerPlayed)add('拂尘',5)
  const s=p.sect
  const seal=has('seal')
  if(s===0)add('护体',spend)
  if(s===2)add('剑意',[0,3,7][spend])
  if(s===0&&scheme&&!helpers)add('舍身符',3)
  if(s===1&&art&&p.charged&&!hold)add('两仪剑耗气',5)
  if(s===2&&art&&trick)add('破云剑合招',2)
  if(s===2&&scheme&&cards.some(isArt))add('剑穗',3)
  if(s===3&&art)add('游龙杖',Math.min(6,left*2))
  if(s===4&&art&&partnerPlayed)add('回风剑',3)
  if(s===5&&art&&!helpers)add('孤月斩',5)
  const empty=!cards.length
  const hits=[
    [scheme&&cards.length===1,empty&&spend>0],
    [empty,art&&hold&&p.charged],
    [art&&cards.length===1,empty&&spend>0],
    [scheme&&left>0,art&&!helpers],
    [art&&partnerPlayed,scheme&&partner!==null&&!partnerPlayed],
    [art&&!helpers,scheme&&helpers>=Math.min(2,size-1)]
  ][s]
  const route=hits.findIndex((hit,i)=>hit&&p.training[i])
  const level=route<0?0:p.training[route]
  if(level)add(paths[s][route][0],2*level)
  const effect=level?paths[s][route][0]+' ＋'+2*level:''
  return {power,additions,effect,bait:s===5&&(seal||has('line22')&&helpers>0),stay:has('stay'),recover:level===2&&!p.recovered,guard:has('line1')&&solo?6:s===0?Math.min(6,(p.guard||0)-spend+(art?3:0)+(seal?3:0)+(has('line2')&&helpers<size-left-1?3:0)):0,
    blades:has('line11')&&solo?2:s===2?Math.min(2,(p.blades||0)-spend+Number(cards.some(isArt)&&trick)+Number(seal)):0,
    income:(s===1&&p.charged&&art&&hold?2:0),
    charged:s===1&&(!cards.length||scheme||seal||has('line5')||has('line7')||((!art||hold)&&!dawn&&p.charged)),
    share:s===3&&scheme,bond:s===4&&scheme&&partnerPlayed,steal:s===5&&scheme}
}
export const sites = [
  ['少林后山','藏经阁外响起警钟，来人却往山下走。','石阶尽头，守山弟子拦住一伙蒙面人。'],
  ['武当金顶','夜雨打落松针，剑阵中忽然空出一个位置。','山门的铜铃被人摘走，石坪上留下两道剑痕。'],
  ['华山栈道','一辆押送剑谱的车横在栈道上。','云雾散去，有人正在砍断吊桥的绳索。'],
  ['洛阳镖局','镖车未动，库房里却少了一只木箱。','夜里有人抬着沉甸甸的箱子翻过院墙。'],
  ['峨眉竹海','林中传出笛音，采药的人迟迟没有回来。','竹叶下压着一封求救信，墨迹尚未干透。'],
  ['黑木崖','崖边的铁索绷紧，山下有人攀了上来。','酒宴散场，暗门后传来金铁相击的声音。']
]
export const enemies = ['蒙面刀客','追命剑客','白衣术士','断桥双煞','无影盗','黑袍护法']
export const treasures = ['白玉令','龙纹印','沉香匣','玄铁剑','金丝软甲','青铜鼎']
export const books = ['洗髓经','太玄经','无相剑谱','九转心法','天山秘卷','归元诀']
export const romances = ['月下同游','西窗共雨','梅林相逢','折柳相送','白首之约']
export const goals=['消耗护体并赢一波','先蓄气，下波用阳式两仪剑获胜','武功与锦囊同出并获胜','与至少一人同时撤出','自己与暗选搭档都出牌并胜','独自撤出且有人继续']
export function mission(sect,c) {
  return [c.guard>0,c.charged&&c.art,c.art&&c.trick,c.leave&&c.leaving>=2,
    c.played&&c.partnerPlayed,c.leave&&c.leaving===1&&c.remaining>0][sect]
}

export const patterns=['破绽','合围','静守','双煞','追击','背水']
export const patternText={双煞:'恰好两人出牌，队伍＋4',追击:'全员出牌，队伍＋3',背水:'半数以上队员空手（含一半），队伍＋3',破绽:'恰好一人出牌，队伍＋2',合围:'至少两人出牌，队伍＋2',静守:'无人出牌，每位在场者贡献额外 1 点'}
export function enemyBonus(pattern,count,n=2) {
  if(pattern==='静守')return count===0?n:0
  if(pattern==='双煞')return count===2?4:0
  if(pattern==='追击')return count===n?3:0
  if(pattern==='背水')return count*2<=n?3:0
  return ({破绽:count===1,合围:count>=2})[pattern]?2:0
}

export const variants=[
 ['金刚护法','＋4，差 1～3 点才过关时，自动耗 3 旧护体救场','不动明王','＋3，存 3 护体。战败收回未用牌'],
 ['回风掌','＋4，有气且胜，下一波把本掌换成两仪剑，不耗气','太极镜','＋3，蓄气。胜后把同出的另一张牌收回库存'],
 ['折梅式','＋4，与锦囊同出且胜，下一波再用一张剑穗','藏锋匣','＋3，存 1 剑意。若单出且胜，下一波拔出破云剑'],
 ['百家拳','＋4，队友出武功且胜，学得游龙杖入库','顺手牵羊','＋3，随人同撤时，从留场余银中再取至多 2 银'],
 ['并肩剑','＋4，与搭档都出牌且胜，搭档收回首张出牌至库存','莲灯','＋3，若搭档空手且胜，为其下一波送一张追风索'],
 ['截月刀','＋4，只有你出牌且胜时，先把本波银元收入囊中','假退帖','＋3，可付 1 银假退留场。若恰有一人真退，他只拿一半整银，物品留下']
]
export const commonKeys=['open','late','pair','finish','solo','crowd','salvage','stay','purse']
common.push(['封山令','＋3，末波通关时，将一件额外宝藏放入公池。同波限一次'],['替身纸人','＋2，战败收回所有未打出的牌'],['连环弩','＋3，两名队友出牌（双人局一名）且胜，下一波获得双飞针'],
 ['回燕镖','＋3，胜后飞回手中，下一波可再打。离场消失'],['压阵旗','＋3，全员继续则给所有在场者发一张临时开路烟'],['押镖契','＋2，本场坚持到通关才得一件人脉，撤退或失败作废。每场一次'])
export const isArt=c=>['art','secret'].includes(c.key)||(/^line\d+$/.test(c.key)&&Number(c.key.slice(4))%2===0)
export const encounters=[
 ['渡口故人','旧友要走水路，托你照看行囊。','收下盘缠','得 4 银','护送一程','付 2 银，结交一位人脉',2,'friend'],
 ['花灯夜市','一盏莲灯漂到了脚边。','摆摊卖灯','得 3 银','共游长街','付 1 银，得一段姻缘',1,'love'],
 ['断剑重铸','剑炉将熄，只够最后一锤。','留下剑铭','声望＋1','重铸名剑','付 5 银，得一件宝藏',5,'treasure'],
 ['藏经暗格','半卷残页上，留着一行小字。','誊抄出售','得 5 银','补全残卷','付 6 银，得公共秘籍',6,'book'],
 ['山雨围庄','庄中缺粮，雨势未歇。','疏通山道','得 3 银','开仓赈济','付 3 银，声望＋2',3,'honor'],
 ['故人寄剑','同门捎来一个油布包。','折为现银','得 4 银','拆开剑匣','得本门新武功及 1 声望',0,'skill'],
 ['竹林赌局','桌上只剩最后两枚筹码。','见好就收','声望＋1','再押一局','付 2 银，等概率得宝藏或 1 银',2,'risk'],
 ['钱庄分红','掌柜请你重新估一估这笔买卖。','领取分红','得 2 银，每存 3 银再得 1 银','捐出红利','声望＋1',0,'bank'],
 ['镖局夜宴','总镖头邀你坐上主桌。','领赏离席','得 4 银','置办酒席','付 4 银，得人脉及 1 声望',4,'host'],
 ['无名侠骨','山道旁立着一方无字碑。','留名碑上','声望＋1','修缮石碑','付 4 银，得姻缘及 1 声望',4,'stone']
]

export const tactics=[
 ['听风令','＋2，带入就能私看下一波敌人和奖励。打出后失去后续侦察。','scout'],
 ['归鞘符','＋2，胜后立即真撤，收回未打出的非临时入场牌。','escape'],
 ['孤城帖','＋3，胜后有人撤且只剩你，获得一张临时本门武功。','duel']
]

// One school-specific alternative in the existing tactic slot.
export const signatures=[
 ['众生伞','＋2，若战败，自动耗 3 旧护体，全队带回普通余牌。护体不足无效','shelter'],
 ['借力打力','＋1，恰有一名队友出牌，再借其出力，最多借 8 点','mirror'],
 ['剑影留痕','＋2，同出武功且胜，下波再得一张该武功的临时牌','echo'],
 ['拾荒杖法','＋2，若有人撤而你留下，下波得临时游龙杖，已撤者越多越强','scraps'],
 ['同渡','＋2，与暗选搭档一走一留，走者保一张普通余牌，留者得临时第二武功','ferry'],
 ['黄雀在后','＋2，你留下且恰有一人真撤，从他分到的池银中截取至多 2 银','oriole']
]
export const tacticOptions=sect=>[...tactics,signatures[sect]]

// A pair of electives per lineage. Tuple order is stable for saved card keys.
export const lineages=[
 ['金刚流','先单出铸钟诀，再把护体砸进降魔杵。','铸钟诀 → 降魔杵，花 3 护体',
  ['降魔杵',3,'主动耗至少 3 护体，额外出力 ＋4'],
  ['铸钟诀',2,'单出时，波末护体补满至 6']],
 ['渡厄流','替空手的同伴挡一波，再用护体护住全队余牌。','渡厄掌 → 护心灯，花 3 护体',
  ['渡厄掌',4,'有队友平招，波末存 3 护体，上限 6'],
  ['护心灯',2,'主动耗护体且胜，每名在场者保护 1 张普通余牌']],
 ['纯阳流','先点火再爆发。同波两把剑只能用一份气。','点火诀 → 临时朝阳剑',
  ['朝阳剑',4,'有气耗气再加 6。与两仪剑同出时此招不耗气也不加力'],
  ['点火诀',2,'波末蓄气。胜后下波得临时朝阳剑']],
 ['归藏流','留气换银，敢在下一波空手才能吃满回报。','龟息诀 → 平招 → 沧浪掌',
  ['沧浪掌',4,'出招前有气且胜，得 2 银。此掌不耗气'],
  ['龟息诀',3,'波末蓄气，紧接下一波平招额外出力 ＋5']],
 ['快剑流','拆开打，一波出一招。临时飞燕可以再次飞回。','飞燕剑 → 燕返，分两波单出',
  ['飞燕剑',4,'单出且胜，下波得一张临时飞燕剑'],
  ['燕返',3,'上波只出一门武功且本波单出，出力 ＋5']],
 ['重剑流','先收剑，再花两层剑意合剑，把锦囊带回来。','磨剑石 → 断岳剑 ＋ 剑穗',
  ['断岳剑',4,'耗 2 剑意且胜，收回同出的非临时锦囊'],
  ['磨剑石',2,'单出时，波末剑意补满至 2']],
 ['游商流','藏牌打出去也能回来。找人一起撤，多结交一位人脉。','把讨酒棍藏好，配分账簿同撤',
  ['讨酒棍',3,'若此牌是藏牌，打出且胜仍收回库存'],
  ['分账簿',2,'胜后立刻与人同撤，另结交 1 位人脉']],
 ['拾遗流','等别人带钱离场，独自迎敌也有后手。','百衲袋 → 临时赶狗棒',
  ['赶狗棒',4,'已有队友撤出且胜，收回 1 张同出的普通锦囊'],
  ['百衲袋',2,'有人真撤而你留，下波得临时赶狗棒和分金帖']],
 ['双剑流','赌搭档愿意出手，还敢跟你一起留下。','比翼剑 ＋ 并蒂莲 → 双方留场',
  ['比翼剑',4,'搭档出牌且胜，下波双方各得临时双飞针'],
  ['并蒂莲',2,'搭档出牌且胜，紧接着两人都留，各得 2 银']],
 ['守望流','专挑想省牌的搭档。你承担眼前压力，换他下波出手。','拂尘 ＋ 长明灯，搭档平招',
  ['拂尘',3,'暗选的搭档平招，出力 ＋5'],
  ['长明灯',2,'搭档平招且胜，下波你得临时并肩剑，他得临时双飞针']],
 ['孤锋流','挑别人都想省牌的时机出刀，然后决定独退还是追击。','残月刃 ＋ 夜行衣 → 独退',
  ['残月刃',4,'仅你出牌且胜，随即独退且有人留，另得 1 人脉'],
  ['夜行衣',2,'若只有你出牌且胜，真撤收回全部普通余牌，留下得临时截月刀']],
 ['设局流','故意引人跟出，亮出假退威胁，再赌全桌不敢走。','钩月刀 ＋ 空城计 → 无人真撤',
  ['钩月刀',4,'有人跟出且胜，允许花 1 银假退'],
  ['空城计',2,'本波胜后若无人真撤，自动接镖，通关得 1 人脉，不叠加']]
].map(([name,plan,example,weapon,trick])=>({name,plan,example,cards:[weapon,trick]}))

export const lineCards=lineages.flatMap((l,i)=>l.cards.map(([name,power,rule],j)=>({
  name,key:'line'+(2*i+j),type:j?'锦囊':'武功',source:sects[Math.floor(i/2)],lineName:l.name,
  basePower:power,text:'＋'+power+'，'+rule
})))
export const schoolLine=(sect,lineage)=>lineages[sect*2+lineage]
export const electives=(sect,lineage)=>lineCards.slice(sect*4+lineage*2,sect*4+lineage*2+2)
const powers=Object.fromEntries([
  ...common.map(([name,text],i)=>[commonKeys[i],text]),
  ...tactics.map(([,text,key])=>[key,text]),...signatures.map(([,text,key])=>[key,text]),
  ['art',schools[0].artText],['scheme',schools[0].schemeText],['secret',variants[0][1]],['seal',variants[0][3]],
  ...lineCards.map(c=>[c.key,c.text])
].map(([key,text])=>[key,Number(text.match(/^＋(\d+)/)[1])]))
export function basePower(c){return powers[c.key]}
