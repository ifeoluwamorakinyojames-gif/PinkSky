import {createClient} from '@sanity/client'
import {isPublicRetailProduct} from '../src/catalogueSafety'
import {productHeading,cleanField,retailPrice} from '../src/geoContent'

type Product = { _id:string;slug?:string;name?:string;brand?:string;size?:string;category?:string;description?:string;shortDescription?:string;regularPrice?:number;salePrice?:number;stockQuantity?:number;gtin?:string;images?:string[] }
const SITE='https://pinkskybeauty.com'
const xml=(value:unknown)=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]||c))
const tag=(key:string,value:unknown)=>'<g:'+key+'>'+xml(value)+'</g:'+key+'>'
export const onRequestGet=async ({env}:{env:{SANITY_STUDIO_PROJECT_ID?:string;SANITY_STUDIO_DATASET?:string}})=>{
  try {
    if(!env.SANITY_STUDIO_PROJECT_ID)throw new Error('Missing CMS project')
    const client=createClient({projectId:env.SANITY_STUDIO_PROJECT_ID,dataset:env.SANITY_STUDIO_DATASET||'production',apiVersion:'2025-02-19',useCdn:false})
    const rows=await client.fetch<Product[]>(`*[_type=="product" && published==true && defined(slug.current)]{_id,"slug":slug.current,name,brand,size,category,description,shortDescription,regularPrice,salePrice,stockQuantity,gtin,"images":images[].asset->url}`)
    const items=rows.flatMap(p=>{
      if(!isPublicRetailProduct(p)||/\b(?:enhancement|enhancer|slimming|weight loss|peptide|hormone|whitening injection)\b/i.test([p.name,p.category,p.slug].join(' ')))return []
      const price=retailPrice(p)
      const title=productHeading(p).slice(0,150)
      const description=cleanField(p.description||p.shortDescription).slice(0,5000)
      const images=(p.images||[]).filter(v=>typeof v==='string'&&v.startsWith('https://cdn.sanity.io/'))
      if(!p.slug||!/^[a-z0-9][a-z0-9-]*$/i.test(p.slug)||!title||!description||!images.length||price===undefined||typeof p.stockQuantity!=='number'||!Number.isFinite(p.stockQuantity)||p.stockQuantity<0)return []
      return ['<item>'+tag('id',p._id)+tag('title',title)+tag('description',description)+tag('link',SITE+'/product/'+p.slug)+tag('image_link',images[0])+images.slice(1,11).map(v=>tag('additional_image_link',v)).join('')+tag('price',price.toFixed(2)+' NGN')+tag('availability',p.stockQuantity>0?'in_stock':'out_of_stock')+(p.brand?tag('brand',p.brand):'')+(p.gtin&&/^(\d{8}|\d{12,14})$/.test(p.gtin)?tag('gtin',p.gtin):'')+(p.category?tag('product_type',p.category):'')+'</item>']
    })
    return new Response('<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel><title>Pinksky Beauty &amp; Wellness</title><link>'+SITE+'</link><description>Beauty retail product catalogue</description>'+items.join('')+'</channel></rss>',{headers:{'content-type':'application/xml; charset=utf-8','cache-control':'public, max-age=300'}})
  }catch(error){console.error('Merchant feed unavailable',error);return new Response('Feed temporarily unavailable',{status:503,headers:{'cache-control':'no-store'}})}
}
