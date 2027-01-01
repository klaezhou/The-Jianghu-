export const cards={
 guard:{name:'金钟罩',role:'guard',art:'bell',text:'无人抢，护镖者平分。多人撞抢且无人截，也归护镖者。',next:'heavy'},
 rob:{name:'飞燕剑',role:'rob',art:'fly',text:'独抢又没人截，整箱归你。出过就要停抢一趟。',next:'return'},
 counter:{name:'太极镜',role:'counter',art:'mirror',text:'有人抢，与其他回马枪平分。没人抢就扑空。',next:'yin'},
 heavy:{name:'断岳剑',role:'rob',art:'heavy',text:'抢镖。被回马枪截住，也能跟截镖者分。下趟禁抢。'},
 return:{name:'燕返',role:'counter',art:'return',text:'回马枪。无人抢，只要有人护镖，就跟护镖者分。'},
 yin:{name:'两仪剑',role:'guard',art:'yin',text:'护镖。若有人独抢成功，你能跟他分。被截则无效。'}
}
export const roles={guard:'护镖',rob:'抢镖',counter:'回马枪'}
export const moves=Object.keys(roles)
export const stakes=[12,24,12]

// Every row is ordered 护、抢、截. The basic move stays a common wire id.
// Only the follow-up is a distinct action, checked against last turn on the server.
export const styles={
 华山:{title:'抢先出剑',tip:'敢抢也敢截。预判有人跟抢，就提前备好夺命连环剑。',
   routes:[['守山式','tassel','heavy'],['飞燕剑','fly','return'],['剑气纵横','master0','rush']]},
 武当:{title:'以静制动',tip:'盯着还能抢的人。对手越少，越好算准这一剑。',
   routes:[['归元诀','qi','flow'],['回风掌','palm','redirect'],['太极镜','mirror','yin']]},
 少林:{title:'借势反震',tip:'别人护，你能抢。别人想截你，又能收杖护镖。',
   routes:[['金钟罩','bell','quake'],['伏魔杖','staff','lotus'],['罗汉拳','hit','staff']]},
 峨眉:{title:'盯住下家',tip:'只盯座次中的下一位。读准一人，就能借对方的招转身。',
   routes:[['莲灯诀','lamp','ribbon'],['双剑式','twin','bond'],['拂云掌','aid','echo']]},
 丐帮:{title:'乱中取利',tip:'越挤越好。别人一起抢或一起截，你有机会捡回整箱。',
   routes:[['打狗棒','stick','net'],['探囊手','hit','scavenge'],['拦路棍','master4','bowl']]},
 日月:{title:'藏招设局',tip:'看谁还留着后招。等别人交完再出手，或赌他今天就交。',
   routes:[['诱敌帖','decoy','moon'],['残月斩','moon','ambush'],['暗度陈仓','master5','switch']]}
}
export const schools=Object.keys(styles)
function art(name,role,icon,text){return {name,role,art:icon,text}}
Object.assign(cards,{
 rush:art('夺命连环剑','rob','master0','恰好另有一人亮抢，改出回马枪。下趟禁抢。'),
 flow:art('乾坤挪移','counter','master1','其他人都亮护，你也改为护镖。'),
 redirect:art('借力打力','guard','palm','恰好一人亮抢，改出回马枪。'),
 quake:art('金钟反震','guard','reflect','另有人亮护且没人亮截，改抢。抢后禁抢一趟。'),
 lotus:art('莲花印','counter','lotus','另有人亮截且没人亮抢，改护。'),
 staff:art('降魔禅杖','rob','staff','有人亮回马枪，收杖改护镖。下趟禁抢。'),
 ribbon:art('牵云绫','rob','ribbon','下家亮回马枪，立刻改护镖。下趟禁抢。'),
 bond:art('并蒂莲','guard','master3','下家拿到基本赏，你也跟着分。'),
 echo:art('回音剑','counter','echo','下家亮护且没人亮抢，改抢。抢后禁抢一趟。'),
 net:art('天罗网','rob','net','撞抢且无人截，跟护镖者分。没人护就捡回整箱。下趟禁抢。'),
 scavenge:art('拾遗手','counter','scavenge','无人抢且至少两人截，跟护镖者分。全员截就捡回整箱。'),
 bowl:art('讨酒钵','guard','bowl','基本赏只归另一人时，你也分一份。'),
 moon:art('孤月刀','rob','moon','只有你接招，失手也跟赢家分。无人得赏则落空。下趟禁抢。'),
 ambush:art('伏刃','guard','ambush','若有别人的后招拿到基本赏，你也分一份。'),
 switch:art('移形换影','counter','switch','只有你接招且没人亮抢，改为抢镖。抢后禁抢一趟。')
})
export function cardFor(p,id){
 const i=moves.indexOf(id)
 if(!p.school||i<0)return cards[id]
 const [name,art,next]=styles[p.school].routes[i]
 return {...cards[id],name,art,next}
}
export const canRob=p=>cards[p.last]?.role!=='rob'&&p.resolved!=='rob'
export const follow=p=>!p.spent&&cardFor(p,p.last)?.next
export function handIds(p,combo){
 const ids=moves.filter(k=>k!=='rob'||canRob(p))
 const next=combo&&follow(p)
 if(next&&(cards[next].role!=='rob'||canRob(p)))ids.push(next)
 return ids
}
