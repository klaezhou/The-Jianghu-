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
export const canRob=p=>cards[p.last]?.role!=='rob'
export const follow=p=>!p.spent&&cards[p.last]?.next
