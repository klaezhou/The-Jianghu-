export const ages = [18, 21, 24, 27, 30, 33, 36]
export const stats = ['内功', '身法', '悟性']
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
 ['守阵','留到下一波，替队友兜底','伏魔掌','＋4，下波自动再加 3','舍身符','＋3，没人跟出时再加 3'],
 ['蓄势','空手蓄气，选好爆发时机','两仪剑','＋4，有气时再加 5 并耗气','归元诀','＋3，波末蓄气。空手也能蓄气，最多一层'],
 ['合剑','双牌抢攻，还是拆开救两场','破云剑','＋4，同出任意锦囊再加 2','剑穗','＋3，同出武功再加 3'],
 ['拾遗','等人先走，或跟着撞退','游龙杖','＋4，每名已撤者再加 2，最多加 6','分金帖','＋3，紧接着与别人同撤额外得 2 银'],
 ['同心','猜谁愿意一起出手','回风剑','＋4，恰有一位队友出牌时再加 3','同心结','＋3，恰有一位队友出牌且获胜，得 1 点声望'],
 ['夺先','抢独功，亮出野心再决定去留','孤月斩','＋4，无队友出牌时再加 5','夺宝令','＋3，紧接着独退且有人留，额外得 3 银']
].map(([style,goal,art,artText,scheme,schemeText],i)=>({style,goal,art,artText,scheme,schemeText,attr:i%3}))
export const common=[['开路烟','＋4，首波再加 2'],['追风索','＋4，第二波起再加 2'],['双飞针','＋3，同出另一张牌再加 3']]
export const training=['精研 · 每波出武功时多加 1','巧思 · 每波出锦囊时多加 1']
export function resolveMove(p,cards,{wave,left,helpers}) {
  const has=k=>cards.some(c=>c.key===k)
  const art=has('art'), scheme=has('scheme'), trick=cards.some(c=>c.key!=='art')
  let power=(p.guard||0)+(cards.length?0:1)+(art?p.training[0]:0)+(trick?p.training[1]:0)
  for(const {key} of cards) power+=({art:4,scheme:3,open:wave===1?6:4,late:wave>1?6:4,pair:cards.length===2?6:3})[key]
  const s=p.sect
  if(s===0&&scheme&&!helpers)power+=3
  if(s===1&&art&&p.charged)power+=5
  if(s===2&&art&&trick)power+=2+(scheme?3:0)
  if(s===3&&art)power+=Math.min(6,left*2)
  if(s===4&&art&&helpers===1)power+=3
  if(s===5&&art&&!helpers)power+=5
  return {power,guard:s===0&&art?3:0,charged:s===1&&(!cards.length||scheme||(!art&&p.charged)),
    share:s===3&&scheme,bond:s===4&&scheme&&helpers===1,steal:s===5&&scheme}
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
export const personal = ['江湖故交','故人赠银','残卷合璧','钱庄分红','月下相逢','有失有得','旧友相助','失窃','山中奇遇','旧债上门']

export const goals=['靠上波护阵再赢一波','消耗蓄气打出两仪剑并获胜','武功与锦囊同出并获胜','与至少一人同时撤出','恰好与一名队友出牌并获胜','独自撤出且有人继续']
export function mission(sect,c) {
  return [c.guard>0,c.charged&&c.art,c.art&&c.trick,c.leave&&c.leaving>=2,
    c.played&&c.helpers===1,c.leave&&c.leaving===1&&c.remaining>0][sect]
}

export const patterns=['破绽','合围','静守']
export const patternText={破绽:'恰好一人出牌，队伍＋2',合围:'至少两人出牌，队伍＋2',静守:'无人出牌，队伍＋2'}
export function enemyBonus(pattern,count) {
  return ({破绽:count===1,合围:count>=2,静守:count===0})[pattern]?2:0
}
