/* Playable build orders. A third flag of 0 selects base recipes, no items or farm upgrades. */
(function(A){
'use strict';
const {N,tiers,name,title,numeric:num}=A;
const examples={
 15000000:['工作服','先铺羊场和纺织厂各六座。两边都不装物品，也不用筒仓，适合刚解锁工会的农夫岛。',[[1010315,6,0],[1010267,6,0]]],
 15000001:['面包','六座谷物农场接三座磨坊，每座磨坊供两座面包店。先把谷物库存铺起来，再开面包店。',[[1010291,6,0],[1010313,3,0],[1010262,6,0]]],
 15000002:['罐头食物','米歇尔大厨把罐头的两种原料换成猪只和小麦粉。三座强化谷物农场同时供应磨坊和猪场筒仓。',[[1010295,16],[1010313,5],[1010269,4],[1010262,3]]],
 15000003:['眼镜','目标每分钟 30 吨。用原木替代黄铜，回收本饼副产玻璃。六座玻璃厂满负荷需石英沙 27 吨，沙矿分两段海岸布置。',[[101250,19],[1010319,6],[1010560,4],[1010560,4],[1010266,4]]],
 15000004:['咖啡','在新世界烘焙并运回投资人岛。副产咖啡豆可回流，开机前仍需准备原料库存。另有巧克力可随船运出。',[[101252,16],[101251,6]]],
 118745:['皮靴','用推荐的换料物品，改在旧世界养猪制靴。猪场筒仓靠一座普通谷物农场供给。卸下换料卡后需要重新安排桑加牛。',[[118733,8],[1010269,3],[1010262,1,0]]],
 601379:['皮草大衣','旧世界两座狩猎小屋供应毛皮。新世界两座棉花园配一座棉纺织厂，每分钟运回 2 吨棉织物，供一座皮草贸易商生产 2 吨大衣。按基础产能计算。',[[1010325,1,0],[1010558,2,0],[1010318,1,0],[1010331,2,0]]],
 15000005:['炸大蕉饼','不装卡。每座炸大蕉饼店对应一座大蕉园和一座鱼油工厂，先找一段能放四座厂的海岸。',[[101264,4,0],[101263,4,0],[101262,4,0]]],
 15000006:['玉米饼','换料后改用鱼油和大蕉。海岸紧张时先看鱼油的可用产能，再决定开几家玉米饼店。',[[101271,4],[101262,4],[101263,2]]],
 5403:['香水','在新世界混合香水。安贝沙使节把椰子油换成蜂蜡，需从安贝沙接入航线。乙醇所需原木和玉米在新世界就地生产。',[[5657,5],[5814,1],[135134,2],[101260,2],[101270,2],[114453,1]]],
 112642:['干肉饼','无需物品，两个沿海鲸鱼猎人与两座内陆驯鹿猎人小屋配套。保留狩猎空地，接入暖炉并备煤。',[[112668,2,0],[112666,2,0],[112667,2,0]]],
 112643:['哈士奇雪橇','先铺哈士奇农场和雪橇骨架生产，再开两座成品厂。海豹皮的理论供需正好相抵，建议预留库存。',[[112680,2],[112682,5],[112681,2],[112674,1],[114703,1]]],
 114329:['华丽服饰','基础亚麻种植配四座磨坊和八座针织工坊，先安排水渠与肥沃度，再确定农田外形。',[[114466,8,0],[114441,4,0],[114448,8,0]]],
 114330:['壁毯','八座亚麻磨坊与八座织布机坊等量配套。亚麻和木蓝各五座，预留灌渠与燃料站道路。',[[114469,8],[114441,8],[114448,5],[114451,5]]]
};
function omissions(p,number){
 const mains=p.b.filter(b=>b.role==='main'),hub=p.b.find(b=>b.role==='hub');
 return mains.map((b,i)=>[i,hub?A.dist(b,hub):i]).sort((a,b)=>a[1]-b[1]).slice(Math.min(mains.length,Math.max(1,number|0))).map(a=>a[0])
}
function exclude(p,disabled){
 const groups=new Set([...disabled].map(b=>b.group).filter(g=>g!==undefined));
 if(p.gaps)p.gaps=p.gaps.filter(b=>!groups.has(b.group));
 p.b=p.b.filter(b=>!disabled.has(b)&&!groups.has(b.group))
}
function example(tier){
 const [label,note,parts]=examples[tier],balance=new Map();
 const net=(id,v)=>balance.set(id,(balance.get(id)||0)+v);
 const steps=parts.map(([key,count,special=1],i)=>{
  const id=String(key),n=N[id],mode=!special&&['农田','牧场'].includes(n.kind)?'wide':'dense';
  const p=A.plan(n,mode),omit=omissions(p,count),mains=p.b.filter(b=>b.role==='main');
  const chosen=special?A.defaults(n,p):[];
  exclude(p,new Set(omit.map(j=>mains[j])));
  const a=A.estimate(n,p,chosen.map(g=>A.cards[g]));
  for(const [id,v] of a.net)net(id,-v);
  for(const [id,v] of a.output)net(id,v);
  const desc=a.output.length?a.output.map(([k,q])=>name(k)+' '+num(q)+' 吨/分').join('、'):num(a.cycles)+' 轮/分';
  const caption=name(tier)+' · '+label+' '+(i+1)+' / '+parts.length+' · '+name(id)+' ×'+count;
  return {n,count,p,a,desc,conf:{id,chosen,omit,mode,sourceChoices:{},bonus:0,electric:false,fourth:false,title:caption,note:desc+'。'+note}}
 });
 const supply=[...balance].filter(([,v])=>v<-.00001).map(([id,v])=>[id,-v]);
 return {label,note,steps,supply,tier}
}
Object.assign(A,{examples,example,omissions,exclude});
})(globalThis.Atlas);
