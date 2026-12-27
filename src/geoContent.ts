export const branches = [
  {name:'Pinksky Beauty & Wellness — Warri',city:'Warri',address:'Magnifique Building, Airport Road, Warri',phone:'[FILL IN]',hours:'[FILL IN]'},
  {name:'Pinksky Beauty & Wellness — Effurun',city:'Effurun',address:'Shops 20 & 23 Delta Mall, Effurun',phone:'[FILL IN]',hours:'[FILL IN]'},
]
export const locationText = branches.map(b=>b.address).join('; ')
export const missing = '[FILL IN]'
export function cleanField(v?:string):string {
  return typeof v==='string'?v.replace(/^\s*(?:SEO title|Meta description|Short description|Full description)\s*:?\s*/i,'').trim():''
}
export function productHeading(p:{name?:string;brand?:string;size?:string}):string {
  const name=cleanField(p.name)
  const brand=cleanField(p.brand)
  const size=cleanField(p.size)
  return [brand && !name.toLowerCase().includes(brand.toLowerCase()) && !/^pink\s*sky$/i.test(brand)?brand:'',name,size && !name.replace(/\s/g,'').toLowerCase().includes(size.replace(/\s/g,'').toLowerCase())?size:''].filter(Boolean).join(' ').replace(/\b[A-Z]{4,}\b/g,w=>w[0]+w.slice(1).toLowerCase())
}
export function retailPrice(p:{salePrice?:number;regularPrice?:number}):number|undefined {
  return [p.salePrice,p.regularPrice].find(v=>typeof v==='number'&&Number.isFinite(v)&&v>0)
}
export function productPassage(p:{name?:string;brand?:string;size?:string;shortDescription?:string;description?:string;salePrice?:number;regularPrice?:number}):string {
  const price=retailPrice(p)
  const facts=cleanField(p.shortDescription||p.description).split(/(?<=[.!?])\s+/)[0]||'Product details: '+missing
  return facts+' Price: '+(price===undefined?missing:'₦'+price.toLocaleString('en-NG'))+'. Find '+productHeading(p)+' through Pinksky Beauty & Wellness in Warri or Effurun. Branch stock and delivery terms: '+missing+'.'
}
export function serviceHeading(s:{name?:string;seoHeading?:string}):string {
  const name=cleanField(s.name)||'Beauty service'
  return /warri|effurun/i.test(name)?name:name+' in Warri & Effurun'
}
export function servicePassage(s:{name?:string;short?:string;description?:string;duration?:string}):string {
  return (cleanField(s.short||s.description)||serviceHeading(s))+'. Duration: '+(cleanField(s.duration)||missing)+'. Starting price: '+missing+'. Locations: '+locationText+'. Choose your branch to request an appointment.'
}
export function faqPairs(value?:string):{question:string;answer:string}[]{
  return (value||'').split('\n').map(line=>{const [question,...answer]=line.split('|');return {question:question.trim(),answer:answer.join('|').trim()}}).filter(v=>v.question&&v.answer&&!v.answer.includes(missing)).slice(0,5)
}
const topics=[/teeth|tooth|dental|oral|whitening|scaling/i,/facial|skin|acne|cleanser|serum|moisturi[sz]|face/i,/hair|wig|braid|barb|scalp|dread/i,/massage|spa|relax/i,/nail|pedicure|manicure/i,/brow|lash|microblad/i]
export function topicLinks<T extends {slug?:string;name?:string;title?:string;category?:string}>(subject:string,rows:T[],limit=3):T[]{
  return rows.filter(v=>v.slug&&/^[a-z0-9][a-z0-9-]*$/i.test(v.slug)&&topics.some(t=>t.test(subject)&&t.test([v.name,v.title,v.category,v.slug].join(' ')))).slice(0,limit)
}
