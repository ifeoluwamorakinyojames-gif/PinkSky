export const pickupStations=[
{id:'airport-road',name:'Airport Road, Warri',address:'Magnifique Building, Airport Road, Warri'},
{id:'delta-mall',name:'ShopMall, Effurun',address:'Shops 20 & 23, Delta Mall, Effurun'},
{id:'complex',name:'Complex',address:'Confirm exact pickup address with Pinksky'}
]
export function checkoutPrice(p:{salePrice?:unknown;regularPrice?:unknown}){
for(const v of [p.salePrice,p.regularPrice]) if(typeof v==='number'&&Number.isFinite(v)&&v>0&&Number.isSafeInteger(Math.round(v*100))) return Math.round(v*100)
return null
}
export const money=(kobo:number)=>new Intl.NumberFormat('en-NG',{style:'currency',currency:'NGN'}).format(kobo/100)
