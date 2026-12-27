export const geoBranches = [
  {id:'airport-road',city:'Warri',address:'Magnifique Building, Airport Road, Warri',phone:'[FILL IN]',hours:'[FILL IN]'},
  {id:'delta-mall',city:'Effurun',address:'Shops 20 & 23 Delta Mall, Effurun',phone:'[FILL IN]',hours:'[FILL IN]'},
] as const
export const ownerServicePrice = '[FILL IN]'
export const ownerDelivery = '[FILL IN]'
export function productIntroduction(name:string,summary:string,price?:number) {
  return [summary.trim(), 'Pinksky Beauty & Wellness lists '+name+' in its beauty catalogue in Warri and Effurun.', 'Price: '+(typeof price==='number' && Number.isFinite(price) && price>0 ? '₦'+price.toLocaleString('en-NG') : '[FILL IN]')+'. Delivery: '+ownerDelivery+'.'].filter(Boolean).join(' ')
}
export function parseFaq(value?:string) {
  return (value || '').split(/\r?\n/).flatMap(line=>{
    const separator=line.indexOf('|')
    if(separator<1)return []
    const question=line.slice(0,separator).trim(),answer=line.slice(separator+1).trim()
    return question&&answer?[{question,answer}]:[]
  })
}
export function branchSchemas(site:string) {
  return geoBranches.map(b=>({'@context':'https://schema.org','@type':'BeautySalon','@id':site+'/locations#'+b.id,name:'Pinksky Beauty & Wellness',url:site+'/locations',address:{'@type':'PostalAddress',streetAddress:b.address,addressLocality:b.city,addressRegion:'Delta State',addressCountry:'NG'}}))
}
