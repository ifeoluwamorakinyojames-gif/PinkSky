// Shared by edge rendering and React. Missing business facts are never invented.
export const BRANCHES = [
  {id:'airport-road',city:'Warri',address:'Magnifique Building, Airport Road, Warri'},
  {id:'delta-mall',city:'Effurun',address:'Shops 20 & 23 Delta Mall, Effurun'},
] as const
export const FILL = '[FILL IN]'
export const branchText = BRANCHES.map(b=>b.address).join('; ')
export function cleanText(value?:string|null) {
  return (value || '').replace(/^\s*(?:SEO title|Meta description|Short description|Full description)\s*:?\s*/i,'').trim()
}
export function productTitle(p:{name?:string;brand?:string;size?:string}) {
  let name=cleanText(p.name)
  if(name && name===name.toUpperCase()) name=name.toLowerCase().replace(/\b[a-z]/g,c=>c.toUpperCase())
  const brand=cleanText(p.brand), size=cleanText(p.size)
  if(brand && !/pink\s*sky/i.test(brand) && !name.toLowerCase().includes(brand.toLowerCase())) name=brand+' '+name
  if(size && !name.toLowerCase().replace(/\s/g,'').includes(size.toLowerCase().replace(/\s/g,''))) name+=' '+size
  return name.trim()
}
export function priceText(p:{salePrice?:number;regularPrice?:number}) {
  const price=[p.salePrice,p.regularPrice].find(v=>typeof v==='number' && Number.isFinite(v) && v>0)
  return price===undefined ? FILL : new Intl.NumberFormat('en-NG',{style:'currency',currency:'NGN',maximumFractionDigits:2}).format(price)
}
export function productPassage(p:{name?:string;brand?:string;size?:string;shortDescription?:string;salePrice?:number;regularPrice?:number}) {
  const summary=cleanText(p.shortDescription)
  return (summary ? summary+' ' : productTitle(p)+' — intended use and benefits: '+FILL+'. ')+'Price: '+priceText(p)+'. Pinksky Beauty & Wellness lists this product in its Warri and Effurun catalogue. Confirm branch availability before visiting. Delivery: '+FILL+'.'
}
export function parseFaq(value?:string|null) {
  return (value || '').split(/\r?\n/).flatMap(line=>{const i=line.indexOf('|');if(i<1)return [];const question=line.slice(0,i).trim(),answer=line.slice(i+1).trim();return question&&answer?[{question,answer}]:[]})
}
export function servicePassage(s:{name?:string;short?:string;duration?:string}) {
  return (cleanText(s.short)|| (s.name||'Service')+' details: '+FILL)+'. Duration: '+(cleanText(s.duration)||FILL)+'. Starting price: '+FILL+'. Visit Pinksky Beauty & Wellness at '+branchText+'. Choose your branch to book.'
}
export function serviceFaq(s:{name?:string;seoFaqText?:string}) {
  const name=s.name||'this service'
  const base=[{question:'How much is '+name+' in Warri?',answer:'Starting price and inclusions: '+FILL},{question:'Where can I book '+name+'?',answer:'Choose a branch: '+branchText+'.' }]
  return [...base,...parseFaq(s.seoFaqText).filter(q=>!/price|cost|how much/i.test(q.question))].slice(0,5)
}
