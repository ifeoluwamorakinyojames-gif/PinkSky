import {geoBranches, ownerServicePrice, productIntroduction, parseFaq, branchSchemas} from '../src/geoContent'
import {isPublicRetailProduct} from '../src/catalogueSafety'
import {createClient} from '@sanity/client'

interface Env {
  SANITY_STUDIO_PROJECT_ID: string
  SANITY_STUDIO_DATASET?: string
}

interface Context {
  request: Request
  env: Env
  next: () => Promise<Response>
}

type PageData = {
  title?: string
  description?: string
  image?: string
  imageAlt?: string
}

const SITE = 'https://pinkskybeauty.com'
const SITE_NAME = 'Pinksky Beauty & Wellness'
// Catalogue-specific metadata based on published product information.
const PRODUCT_SEO: Record<string, {title:string;description:string}> = {
  "forever-bright-toothgel-nigeria": {
    "title": "Forever Bright Toothgel 130g | Pinksky Nigeria",
    "description": "Aloe vera and bee propolis toothgel. Explore Forever Bright Toothgel 130g at Pinksky Beauty & Wellness. Enquire about price and availability in Warri or Effurun."
  },
  "forever-aloe-cleanser-nigeria": {
    "title": "Forever Aloe Cleanser 118ml | Pinksky Nigeria",
    "description": "Aloe vera facial cleanser. Explore Forever Aloe Cleanser 118ml at Pinksky Beauty & Wellness. Enquire about price and availability in Warri or Effurun."
  },
  "cocco-glow-acne-control-facial-wash": {
    "title": "COCCO Acne Control Face Wash 100ml | Pinksky Nigeria",
    "description": "Salicylic acid and tea tree oil facial wash. Explore COCCO Acne Control Face Wash 100ml at Pinksky Beauty & Wellness. Enquire about price and availability in Warri or Effurun."
  },
  "chapet-lip-pomade": {
    "title": "Chapet Lip Pomade 4.5g | Pinksky Nigeria",
    "description": "Everyday lip balm. Explore Chapet Lip Pomade 4.5g at Pinksky Beauty & Wellness. Enquire about price and availability in Warri or Effurun."
  },
  "karite-lip-oil": {
    "title": "Karité Lip Oil 5ml | Pinksky Nigeria",
    "description": "Glossy lip oil. Explore Karité Lip Oil 5ml at Pinksky Beauty & Wellness. Enquire about price and availability in Warri or Effurun."
  },
  "nivea-black-white-invisible-clear-200ml": {
    "title": "NIVEA Black & White Invisible Clear 200ml | Pinksky Nigeria",
    "description": "Antiperspirant deodorant spray. Explore NIVEA Black & White Invisible Clear 200ml at Pinksky Beauty & Wellness. Enquire about price and availability in Warri or Effurun."
  },
  "paloma-classic-super-soft-tissue": {
    "title": "Paloma Classic Super Soft Tissue | Pinksky Nigeria",
    "description": "3-ply facial tissues, 100 sheets. Explore Paloma Classic Super Soft Tissue at Pinksky Beauty & Wellness. Enquire about price and availability in Warri or Effurun."
  },
  "forever-aloe-lips-with-jojoba": {
    "title": "Forever Aloe Lips with Jojoba 4.25g | Pinksky Nigeria",
    "description": "Aloe vera and jojoba lip balm. Explore Forever Aloe Lips with Jojoba 4.25g at Pinksky Beauty & Wellness. Enquire about price and availability in Warri or Effurun."
  },
  "cocco-glow-skin-perfector-niacinamide-face-serum": {
    "title": "COCCO Niacinamide Face Serum 30ml | Pinksky Nigeria",
    "description": "Glow Skin Perfector facial serum. Explore COCCO Niacinamide Face Serum 30ml at Pinksky Beauty & Wellness. Enquire about price and availability in Warri or Effurun."
  },
  "cocco-glow-lightening-face-cream": {
    "title": "COCCO Glow Lightening Face Cream 50ml | Pinksky Nigeria",
    "description": "Facial cream. Explore COCCO Glow Lightening Face Cream 50ml at Pinksky Beauty & Wellness. Enquire about price and availability in Warri or Effurun."
  },
  "cocco-strawberry-lip-scrub": {
    "title": "COCCO Strawberry Lip Scrub 15g | Pinksky Nigeria",
    "description": "Strawberry-scented lip scrub. Explore COCCO Strawberry Lip Scrub 15g at Pinksky Beauty & Wellness. Enquire about price and availability in Warri or Effurun."
  },
  "nivea-men-black-white-invisible-original-200ml": {
    "title": "NIVEA MEN Black & White Original 200ml | Pinksky Nigeria",
    "description": "Invisible Original antiperspirant spray. Explore NIVEA MEN Black & White Original 200ml at Pinksky Beauty & Wellness. Enquire about price and availability in Warri or Effurun."
  },
  "silicone-makeup-blender": {
    "title": "Silicone Makeup Blender | Pinksky Nigeria",
    "description": "Reusable foundation and concealer applicator. Explore Silicone Makeup Blender at Pinksky Beauty & Wellness. Enquire about price and availability in Warri or Effurun."
  },
  "jara-black-soap": {
    "title": "JARA Black Soap 100g | Pinksky Nigeria",
    "description": "Traditional-style cleansing soap. Explore JARA Black Soap 100g at Pinksky Beauty & Wellness. Enquire about price and availability in Warri or Effurun."
  },
  "sadoer-bioaqua-mixed-facial-sheet-masks": {
    "title": "SADOER & BIOAQUA Sheet Masks 25ml | Pinksky Nigeria",
    "description": "Assorted facial sheet masks. Explore SADOER & BIOAQUA Sheet Masks 25ml at Pinksky Beauty & Wellness. Enquire about price and availability in Warri or Effurun."
  },
  "cocco-hair-treatment-oil-100ml": {
    "title": "COCCO Hair Treatment Oil 100ml | Pinksky Nigeria",
    "description": "Hair conditioning oil. Explore COCCO Hair Treatment Oil 100ml at Pinksky Beauty & Wellness. Enquire about price and availability in Warri or Effurun."
  },
  "cocco-lice-treatment-oil": {
    "title": "COCCO Lice Treatment Oil 100ml | Pinksky Nigeria",
    "description": "Hair and scalp product. Explore COCCO Lice Treatment Oil 100ml at Pinksky Beauty & Wellness. Enquire about price and availability in Warri or Effurun."
  },
  "nivea-fresh-natural-quick-dry-deodorant-200ml": {
    "title": "NIVEA Fresh Natural Quick Dry 200ml | Pinksky Nigeria",
    "description": "Deodorant spray. Explore NIVEA Fresh Natural Quick Dry 200ml at Pinksky Beauty & Wellness. Enquire about price and availability in Warri or Effurun."
  },
  "cocco-pink-lip-balm": {
    "title": "COCCO Pink Lip Balm 10g | Pinksky Nigeria",
    "description": "Everyday lip balm. Explore COCCO Pink Lip Balm 10g at Pinksky Beauty & Wellness. Enquire about price and availability in Warri or Effurun."
  },
  "nivea-men-dry-impact-48h-200ml": {
    "title": "NIVEA MEN Dry Impact 48H 200ml | Pinksky Nigeria",
    "description": "Antiperspirant deodorant spray. Explore NIVEA MEN Dry Impact 48H 200ml at Pinksky Beauty & Wellness. Enquire about price and availability in Warri or Effurun."
  },
  "cpd-bang-cover-foundation": {
    "title": "CPD Bang Cover Foundation 30ml | Pinksky Nigeria",
    "description": "Champion Creations makeup foundation. Explore CPD Bang Cover Foundation 30ml at Pinksky Beauty & Wellness. Enquire about price and availability in Warri or Effurun."
  },
  "cocco-facial-moisturizing-cream-with-oatmeal": {
    "title": "COCCO Oatmeal Facial Moisturizer 100g | Pinksky Nigeria",
    "description": "Facial moisturizing cream with oatmeal. Explore COCCO Oatmeal Facial Moisturizer 100g at Pinksky Beauty & Wellness. Enquire about price and availability in Warri or Effurun."
  },
  "cocco-hydrating-facial-cleanser": {
    "title": "COCCO Hydrating Facial Cleanser 300ml | Pinksky Nigeria",
    "description": "Everyday facial cleanser. Explore COCCO Hydrating Facial Cleanser 300ml at Pinksky Beauty & Wellness. Enquire about price and availability in Warri or Effurun."
  }
}
function cleanSeo(value?: string): string {
  return (value || '').replace(/^\s*(?:SEO\s+title|Meta\s+description|Short\s+description|Full\s+description)\s*:?\s*/i,'').trim()
}
const DEFAULT_DESCRIPTION =
  'Beauty, wellness, teeth whitening, facials, nails and spa services in Warri and Effurun, Delta State.'

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, char => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }
    return entities[char] || char
  })
}

function meta(property: string, value: string, isName = false): string {
  const attribute = isName ? 'name' : 'property'
  return `<meta ${attribute}="${escapeHtml(property)}" content="${escapeHtml(value)}" />`
}

export async function onRequest(context: Context): Promise<Response> {
  const url = new URL(context.request.url)
  const pathname = url.pathname.replace(/\/+$/, '') || '/'

  // Do not interfere with APIs, admin, static assets or other routes.
  const isDirectory = ['/', '/services', '/shop', '/blog', '/locations', '/programs', '/reviews'].includes(pathname)
  const match = pathname.match(/^\/(service|article|product)\/([^/]+)$/)

  if (!isDirectory && !match) {
    return context.next()
  }

  const response = await context.next()
  const contentType = response.headers.get('content-type') || ''

  if (!response.ok || !contentType.includes('text/html')) {
    return response
  }

  let page: PageData | null = null
  let pageType = 'website'
  let initialContent = ''
  let structuredData: Record<string, unknown> | undefined
  const extraSchemas: Record<string, unknown>[] = []
  const faqSection = (faqs: {question:string;answer:string}[]) => {
    if (!faqs.length) return ''
    const verified = faqs.filter(f=>!f.answer.includes('[FILL IN]'))
    if (verified.length) extraSchemas.push({'@context':'https://schema.org','@type':'FAQPage',mainEntity:verified.map(f=>({'@type':'Question',name:f.question,acceptedAnswer:{'@type':'Answer',text:f.answer}}))})
    return '<section><h2>Frequently asked questions</h2>'+faqs.map(f=>'<h3>'+escapeHtml(f.question)+'</h3><p>'+escapeHtml(f.answer)+'</p>').join('')+'</section>'
  }
  const branchText = geoBranches.map(b=>'<p>'+escapeHtml(b.address)+'. Phone: '+b.phone+'. Hours: '+b.hours+'.</p>').join('')
  if (['/','/locations'].includes(pathname)) extraSchemas.push(...branchSchemas(SITE))
  const articleLinks = (items: {title?: string; slug?: string}[]) => items.filter(item => item.slug && /^[a-z0-9][a-z0-9-]*$/i.test(item.slug)).map(item => `<li><a href="/article/${escapeHtml(item.slug!)}">${escapeHtml(item.title || item.slug!)}</a></li>`).join('')

  // CMS-backed HTML for public directory pages, visible to every visitor without JS.
  if (['/', '/services', '/locations', '/reviews', '/programs', '/blog'].includes(pathname)) {
    try {
      const client = createClient({projectId:context.env.SANITY_STUDIO_PROJECT_ID,dataset:context.env.SANITY_STUDIO_DATASET || 'production',apiVersion:'2025-02-19',useCdn:false})
      const data = await client.fetch<any>(`{
        "services": *[_type == "service" && published == true && defined(slug.current)] | order(order asc){name,"slug":slug.current,short,description,items,"image":heroImage.asset->url,"alt":heroImage.alt},
        "articles": *[_type == "article" && published == true && defined(slug.current)] | order(coalesce(publishedAt,_createdAt) desc){title,"slug":slug.current,summary,publishedAt,"image":featuredImage.asset->url,"alt":featuredImage.alt},
        "reviews": *[_type == "review" && published == true]{customerName,text,rating,source},
        "programs": *[_type == "offerProgram" && published == true]{title,description,priceText,"image":image.asset->url}
      }`)
      const e = (v:unknown) => escapeHtml(typeof v === 'string' ? v : '')
      const picture = (v:any) => typeof v.image === 'string' && v.image.startsWith('https://cdn.sanity.io/') ? '<img loading="lazy" style="max-width:100%;height:auto" src="'+e(v.image)+'" alt="'+e(v.alt || v.name || v.title)+'">' : ''
      const unique = (items:any[]) => Array.from(new Map(items.filter(v=>typeof v.slug==='string' && /^[a-z0-9][a-z0-9-]*$/i.test(v.slug)).map(v=>[v.slug,v])).values())
      const services = unique(data.services || []).map(v=>'<article><h2><a href="/service/'+e(v.slug)+'">'+e(v.name)+'</a></h2>'+picture(v)+'<p>'+e(v.short)+'</p><p>'+e(v.description)+'</p><p>Starting price: TODO — owner to confirm.</p></article>').join('')
      const articles = unique(data.articles || []).map(v=>'<article><h2><a href="/article/'+e(v.slug)+'">'+e(v.title)+'</a></h2>'+picture(v)+'<p>'+e(v.summary)+'</p><p>'+e(v.publishedAt)+'</p></article>').join('')
      const reviews = (data.reviews || []).filter((v:any)=>v.text && v.customerName).map((v:any)=>'<blockquote><p>'+e(v.text)+'</p><footer>'+e(v.customerName)+(typeof v.rating==='number' && v.rating>=1 && v.rating<=5?' — '+v.rating+'/5':'')+'</footer></blockquote>').join('') || '<p>No published customer reviews yet.</p>'
      const programs = (data.programs || []).map((v:any)=>'<article><h2>'+e(v.title)+'</h2>'+picture(v)+'<p>'+e(v.description)+'</p><p>'+e(v.priceText || 'TODO — owner to confirm package price')+'</p></article>').join('')
      const locations = '<section><h2>Visit our branches</h2><article><h3>Warri</h3><p>Magnifique Building, Airport Road, Warri</p><p>Phone/WhatsApp: TODO — owner to confirm</p><p>Hours: TODO — owner to confirm</p></article><article><h3>Effurun</h3><p>Shops 20 and 23, Delta Mall, Effurun</p><p>Phone/WhatsApp: TODO — owner to confirm</p><p>Hours: TODO — owner to confirm</p></article></section>'
      const titles:Record<string,string> = {'/':'Salon & Spa in Warri and Effurun','/services':'Salon & Spa Services in Warri and Effurun','/locations':'Our Warri and Effurun Locations','/reviews':'Pinksky Customer Reviews','/programs':'Beauty Packages and Memberships','/blog':'Beauty & Wellness Blog'}
      const sections:Record<string,string> = {'/': '<p>Pinksky Beauty &amp; Wellness offers salon, spa and beauty services in Warri and Effurun.</p>'+services+locations+programs+reviews+articles,'/services':services+locations,'/locations':locations,'/reviews':reviews,'/programs':programs,'/blog':articles}
      initialContent = '<main><h1>'+e(titles[pathname])+'</h1>'+sections[pathname]+'</main>'
    } catch(error) { console.error('Public page content lookup failed',error); return new Response('Content temporarily unavailable',{status:503,headers:{'retry-after':'300','cache-control':'no-store'}}) }
  }
  if (pathname === '/') {
    page = {title: 'Pinksky Beauty & Wellness | Warri & Effurun', description: DEFAULT_DESCRIPTION, image: SITE + '/resources/pinksky-home-banner.jpg', imageAlt: 'Pinksky Beauty & Wellness in Warri and Effurun'}
  } else if (pathname === '/shop') {
    page = {title: 'Beauty Products in Warri & Effurun | Pinksky Beauty Shop', description: 'Shop skincare, beauty and wellness products at Pinksky Beauty & Wellness in Warri and Effurun.', image: SITE + '/resources/pinksky-home-banner.jpg', imageAlt: 'Pinksky Beauty & Wellness beauty shop'}
    try {
      const client = createClient({projectId:context.env.SANITY_STUDIO_PROJECT_ID,dataset:context.env.SANITY_STUDIO_DATASET || 'production',apiVersion:'2025-02-19',useCdn:false})
      const products = await client.fetch<{name?: string;slug?: string;brand?:string;category?:string;description?:string;shortDescription?:string}[]>(`*[_type == "product" && published == true && defined(slug.current)] | order(name asc){name,brand,category,description,shortDescription,"slug":slug.current}`)
      initialContent = '<main><h1>Beauty products in Warri &amp; Effurun</h1><ul>' + products.filter(isPublicRetailProduct).filter(p => p.slug && /^[a-z0-9][a-z0-9-]*$/i.test(p.slug)).map(p => '<li><a href="/product/' + escapeHtml(p.slug!) + '">' + escapeHtml(p.name || p.slug!) + '</a></li>').join('') + '</ul></main>'
    } catch (error) { console.error('Shop lookup failed',error); return new Response('Shop temporarily unavailable',{status:503,headers:{'retry-after':'300','cache-control':'no-store'}}) }
  } else if (pathname === '/locations') {
    page = {title: 'Our Locations in Warri & Effurun | Pinksky', description: 'Find Pinksky Beauty & Wellness branches and book beauty services in Warri and Effurun.'}
  } else if (pathname === '/programs') {
    page = {title: 'Beauty Packages & Programs | Pinksky', description: 'Explore beauty and wellness packages and programs at Pinksky Beauty & Wellness.'}
  } else if (pathname === '/reviews') {
    page = {title: 'Customer Reviews | Pinksky Beauty & Wellness', description: 'Read customer experiences and reviews for Pinksky Beauty & Wellness in Warri and Effurun.'}
  } else if (pathname === '/services') {
    page = {
      title: 'Beauty & Wellness Services in Warri | Pinksky',
      description: 'Explore Pinksky beauty and wellness services in Warri and Effurun, including facials, teeth whitening, nails, massage and grooming.',
    }
  } else if (pathname === '/blog') {
    page = {
      title: 'Beauty & Wellness Blog | Pinksky',
      description: 'Explore beauty, skincare, wellness and grooming articles from Pinksky Beauty & Wellness in Warri and Effurun.',
    }
    try {
      const client = createClient({projectId: context.env.SANITY_STUDIO_PROJECT_ID, dataset: context.env.SANITY_STUDIO_DATASET || 'production', apiVersion: '2025-02-19', useCdn: false})
      const items = await client.fetch<{title?: string; slug?: string}[]>(`*[_type == "article" && published == true && defined(slug.current)] | order(coalesce(publishedAt,_createdAt) desc){title,"slug":slug.current}`)
      if (!initialContent) initialContent = '<main><h1>Beauty &amp; Wellness Blog</h1><ul>' + articleLinks(items) + '</ul></main>'
    } catch (error) { console.error('Blog listing lookup failed', error); return new Response('Blog temporarily unavailable', {status:503, headers:{'retry-after':'300','cache-control':'no-store'}}) }
  } else if (match) {
    const kind = match[1]
    let slug: string

    try {
      slug = decodeURIComponent(match[2])
    } catch {
      return response
    }

    const projectId = context.env.SANITY_STUDIO_PROJECT_ID
    const dataset = context.env.SANITY_STUDIO_DATASET || 'production'

    if (!projectId || !/^[a-z0-9-]+$/i.test(projectId)) {
      return new Response('Content temporarily unavailable', {status:503, headers:{'retry-after':'300','cache-control':'no-store'}})
    }

    try {
      const client = createClient({
        projectId,
        dataset,
        apiVersion: '2025-02-19',
        useCdn: false,
      })

      if (kind === 'service') {
        const item = await client.fetch<{
          name?: string
          seoTitle?: string
          metaDescription?: string
          short?: string
          description?: string
          image?: string
          imageAlt?: string
          items?: string[]; duration?: string; seoFaqText?: string
        } | null>(
          `*[_type == "service" && published == true && slug.current == $slug][0]{
            name, seoTitle, metaDescription, short, description, items, duration, seoFaqText,
            "image": heroImage.asset->url, "imageAlt": heroImage.alt
          }`,
          {slug},
        )

        if (!item) return new Response('Service not found',{status:404,headers:{'x-robots-tag':'noindex'}})
        if (item) {
          page = {
            title: item.seoTitle || `${item.name} in Warri & Effurun | Pinksky`,
            description: item.metaDescription || item.short || item.description || DEFAULT_DESCRIPTION,
            image: item.image,
            imageAlt: item.imageAlt,
          }
          const name = item.name || 'Beauty service'
          const priceAnswer = ownerServicePrice + ' — owner to confirm starting price and what it includes.'
          const question = 'How much is ' + name + ' in Warri?'
          initialContent = '<main><h1>'+escapeHtml(name)+' in Warri &amp; Effurun</h1>'+
            (item.image?.startsWith('https://cdn.sanity.io/')?'<img src="'+escapeHtml(item.image)+'" alt="'+escapeHtml(item.imageAlt || name)+'" style="max-width:100%;height:auto">':'')+
            '<p>'+escapeHtml(item.short || item.description || name)+'. Pinksky Beauty &amp; Wellness offers this service in Warri and Effurun. Duration: '+escapeHtml(item.duration || '[FILL IN]')+'. Starting price: '+priceAnswer+'</p><p>'+escapeHtml(item.description || '')+'</p><ul>'+(item.items || []).map(v=>'<li>'+escapeHtml(v)+'</li>').join('')+'</ul>'+
            '<h2>Starting price</h2><p>'+priceAnswer+'</p>'+faqSection([{question,answer:priceAnswer},...parseFaq(item.seoFaqText).filter(f=>f.question!==question)])+'<h2>Where to book</h2>'+branchText+'<a href="/locations">Choose a branch</a><p><a href="/blog">Read our beauty guides</a></p></main>'
          extraSchemas.push(...branchSchemas(SITE))
          structuredData = {'@context':'https://schema.org','@type':'Service',name,description:page.description,url:SITE+pathname,areaServed:['Warri','Effurun'],provider:{'@type':'BeautySalon',name:SITE_NAME,url:SITE}}
          pageType = 'service'
        }
      } else if (kind === 'article') {
        const item = await client.fetch<{
          title?: string; seoTitle?: string; metaDescription?: string; summary?: string;
          image?: string; imageAlt?: string; authorName?: string; publishedAt?: string; updatedAt?: string;
          seoFaqText?:string; body?: { _type?: string; style?: string; children?: {text?: string}[]; url?: string; alt?: string }[];
        } | null>(
          `*[_type == "article" && published == true && slug.current == $slug][0]{
            title, seoTitle, metaDescription, summary, authorName, publishedAt, seoFaqText, "updatedAt": _updatedAt,
            "image": featuredImage.asset->url, "imageAlt": featuredImage.alt,
            body[]{..., "url": asset->url}
          }`, {slug})
        if (!item) return new Response('Article not found', {status:404, headers:{'content-type':'text/plain; charset=utf-8','x-robots-tag':'noindex'}})
        pageType = 'article'
        page = {
          title: item.seoTitle || (item.title || 'Beauty article') + ' | Pinksky',
          description: item.metaDescription || item.summary || DEFAULT_DESCRIPTION,
          image: item.image, imageAlt: item.imageAlt,
        }
        const heading = escapeHtml(item.title || 'Beauty article')
        const body = (Array.isArray(item.body) ? item.body : []).map(block => {
          if (block._type === 'image' && block.url?.startsWith('https://cdn.sanity.io/')) return '<img src="' + escapeHtml(block.url) + '" alt="' + escapeHtml(block.alt || '') + '" loading="lazy">'
          if (block._type !== 'block') return ''
          const tag = ['h2','h3','h4','blockquote'].includes(block.style || '') ? block.style! : 'p'
          return '<' + tag + '>' + escapeHtml((block.children || []).map(child => child.text || '').join('')).replace(/\n/g,'<br>') + '</' + tag + '>'
        }).join('')
        const related = await client.fetch<{title?: string; slug?: string}[]>(`*[_type == "article" && published == true && defined(slug.current) && slug.current != $slug] | order(coalesce(publishedAt,_createdAt) desc)[0...8]{title,"slug":slug.current}`, {slug}).catch(() => [])
        initialContent = '<main><a href="/blog">Beauty guides</a><article><h1>' + heading + '</h1>' +
          (item.image?.startsWith('https://cdn.sanity.io/') ? '<img src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(item.imageAlt || item.title || '') + '" style="max-width:100%;height:auto">' : '') +
          '<p>By ' + escapeHtml(item.authorName || '[FILL IN]') + '</p><p>Published: '+escapeHtml(item.publishedAt || '[FILL IN]')+' · Updated: '+escapeHtml(item.updatedAt || '[FILL IN]')+'</p>' +
          (item.summary ? '<p>' + escapeHtml(item.summary) + '</p>' : '') + body +
          faqSection(parseFaq(item.seoFaqText))+'</article><nav><h2>More beauty guides</h2><ul>' + articleLinks(related) + '</ul><a href="/services">Explore our services</a></nav></main>'
        structuredData = {'@context':'https://schema.org','@type':'BlogPosting',headline:item.title,description:page.description,url:SITE+pathname,mainEntityOfPage:SITE+pathname,image:item.image,datePublished:item.publishedAt,dateModified:item.updatedAt,author:item.authorName ? {'@type':/team|editorial|pinksky/i.test(item.authorName) ? 'Organization' : 'Person',name:item.authorName} : {'@type':'Organization',name:SITE_NAME},publisher:{'@type':'Organization',name:SITE_NAME,url:SITE}}
      } else if (kind === 'product') {
        const item = await client.fetch<{
          name?: string; seoTitle?: string; metaDescription?: string; shortDescription?: string;
          description?: string; brand?: string; category?: string; size?: string; sku?: string;
          regularPrice?: number; salePrice?: number; stockQuantity?: number;
          image?: string; imageAlt?: string; images?: string[]; ingredients?:string; benefits?:string[]; howToUse?:string;
        } | null>(
          `*[_type == "product" && published == true && slug.current == $slug][0]{
            name, seoTitle, metaDescription, shortDescription, description, brand, category, size, sku,
            regularPrice, salePrice, stockQuantity, ingredients, benefits, howToUse,
            "image": images[0].asset->url, "imageAlt": images[0].alt, "images": images[].asset->url
          }`, {slug},
        )
        if (!item || !isPublicRetailProduct({...item,slug})) return new Response('Product not found', {status:404, headers:{'content-type':'text/plain; charset=utf-8','x-robots-tag':'noindex'}})
        pageType = 'product'
        const name = item.name || 'Beauty product'
        page = {
          title: PRODUCT_SEO[slug]?.title || cleanSeo(item.seoTitle) || name + ' | Pinksky Beauty Shop, Warri & Effurun',
          description: PRODUCT_SEO[slug]?.description || cleanSeo(item.metaDescription) || cleanSeo(item.shortDescription).slice(0,160) || cleanSeo(item.description).slice(0,155) || 'Enquire about ' + name + ' at Pinksky Beauty & Wellness in Warri and Effurun.',
          image: item.image, imageAlt: item.imageAlt,
        }
        const price = [item.salePrice,item.regularPrice].find(v => typeof v === 'number' && Number.isFinite(v) && v > 0)
        if (price !== undefined) page.title = (page.title || name) + ' · ₦' + price.toLocaleString('en-NG')
        const images = (item.images || []).filter(v => typeof v === 'string' && v.startsWith('https://cdn.sanity.io/'))
        const related = await client.fetch<{name?: string; slug?: string;brand?:string;category?:string;description?:string;shortDescription?:string}[]>(`*[_type == "product" && published == true && defined(slug.current) && slug.current != $slug][0...30]{name,brand,category,description,shortDescription,"slug":slug.current}`,{slug}).catch(() => [])
        initialContent = '<main><a href="/shop">Beauty shop</a><article><h1>' + escapeHtml(name) + '</h1>' +
          (images[0] ? '<img src="' + escapeHtml(images[0]) + '" alt="' + escapeHtml(item.imageAlt || name) + '" style="max-width:100%;height:auto">' : '') +
          [productIntroduction(name,cleanSeo(item.shortDescription),price),item.brand,item.size,item.description,item.ingredients ? 'Ingredients / specifications: '+item.ingredients : 'Ingredients / specifications: [FILL IN]',item.howToUse].filter(v => typeof v === 'string' && v.trim()).map(v => '<p>' + escapeHtml(cleanSeo(v)) + '</p>').join('') +
          '<p>' + (price !== undefined ? escapeHtml(new Intl.NumberFormat('en-NG',{style:'currency',currency:'NGN'}).format(price)) : '[FILL IN]') + '</p></article><nav><h2>Explore more products</h2><ul>' +
          related.filter(isPublicRetailProduct).slice(0,8).filter(p => p.slug && /^[a-z0-9][a-z0-9-]*$/i.test(p.slug)).map(p => '<li><a href="/product/' + escapeHtml(p.slug!) + '">' + escapeHtml(p.name || p.slug!) + '</a></li>').join('') + '</ul><a href="/locations">Visit our locations</a></nav></main>'
        structuredData = {'@context':'https://schema.org','@type':'Product',name,description:page.description,url:SITE+pathname,
          ...(images.length ? {image:images} : {}),...(item.brand ? {brand:{'@type':'Brand',name:item.brand}} : {}),...(item.sku ? {sku:item.sku} : {}),
          ...(price !== undefined ? {offers:{'@type':'Offer',price,priceCurrency:'NGN',url:SITE+pathname,...(typeof item.stockQuantity === 'number' ? {availability:item.stockQuantity > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock'} : {})}} : {})}
      }
    } catch (error) {
      console.error('Pinksky page metadata lookup failed', error)
      if (match) return new Response('Content temporarily unavailable', {status:503, headers:{'retry-after':'300'}})
      return response
    }
  }

  // Topic clusters use only published, eligible records. Never invent a product or URL.
  if (match && initialContent && page) {
    try {
      const client = createClient({projectId:context.env.SANITY_STUDIO_PROJECT_ID,dataset:context.env.SANITY_STUDIO_DATASET || 'production',apiVersion:'2025-02-19',useCdn:false})
      const data = await client.fetch<any>(`{
        "services": *[_type=="service" && published==true && defined(slug.current)]{name,"slug":slug.current,short},
        "articles": *[_type=="article" && published==true && defined(slug.current)]{title,"slug":slug.current,summary},
        "products": *[_type=="product" && published==true && defined(slug.current)]{name,brand,category,description,shortDescription,"slug":slug.current}
      }`)
      const topicPatterns = [/teeth|tooth|dental|oral care|toothgel/i,/facial|skincare|skin care|cleanser|serum|acne|moisturi[sz]/i,/hair|wig|braid|scalp|barbing/i,/massage|spa|body oil/i,/nail|pedicure|manicure/i,/brow|lash|microblad/i]
      const subject = pathname+' '+page.title+' '+page.description
      const topics = topicPatterns.filter(p=>p.test(subject))
      const links = (rows:any[],prefix:string,limit:number) => rows.filter(r=>typeof r.slug==='string' && /^[a-z0-9][a-z0-9-]*$/i.test(r.slug) && pathname!==prefix+r.slug && topics.some(p=>p.test([r.name,r.title,r.slug,r.category,r.short,r.summary].filter(Boolean).join(' ')))).slice(0,limit).map(r=>'<li><a href="'+prefix+escapeHtml(r.slug)+'">'+escapeHtml(r.name || r.title || r.slug)+'</a></li>').join('')
      const groups = [['Related treatments',links(data.services || [],'/service/',3)],['Related beauty guides',links(data.articles || [],'/article/',3)],['Related retail products',links((data.products || []).filter(isPublicRetailProduct),'/product/',4)]]
      const cluster = '<nav aria-label="Related beauty resources">'+groups.filter(g=>g[1]).map(g=>'<h2>'+g[0]+'</h2><ul>'+g[1]+'</ul>').join('')+'<p><a href="/locations">Warri and Effurun branches</a> · <a href="/shop">Beauty catalogue</a> · <a href="/blog">Beauty guides</a></p></nav>'
      initialContent = initialContent.replace(/<\/main>$/,()=>cluster+'</main>')
    } catch(error) { console.error('Related content unavailable',error) }
  }

  // Leave unknown/unpublished records to existing React handling.
  if (!page) return response

  const title = page.title || SITE_NAME
  const description = page.description || DEFAULT_DESCRIPTION
  const canonical = SITE + pathname

  let html = await response.text()

  const tags = [
    `<title>${escapeHtml(title)}</title>`,
    meta('description', description, true),
    `<link rel="canonical" href="${escapeHtml(canonical)}" />`,
    meta('og:title', title),
    meta('og:description', description),
    meta('og:url', canonical),
    meta('og:type', pageType),
    meta('og:site_name', SITE_NAME),
    meta('twitter:card', 'summary_large_image', true),
    meta('twitter:title', title, true),
    meta('twitter:description', description, true),
  ]

  if (page.image) {
    const imageUrl = page.image.startsWith('https://cdn.sanity.io/')
      ? page.image.split('?')[0] + '?w=1200&fm=jpg&q=80'
      : page.image

    tags.push(meta('og:image', imageUrl))
    tags.push(meta('og:image:secure_url', imageUrl))
    if (page.imageAlt) tags.push(meta('og:image:alt', page.imageAlt))
    tags.push(meta('twitter:image', imageUrl, true))
    if (page.imageAlt) tags.push(meta('twitter:image:alt', page.imageAlt, true))
  }

  if (structuredData) tags.push('<script type="application/ld+json" id="pinksky-server-' + pageType + '-schema">' + JSON.stringify(structuredData).replace(/</g, '\\u003c') + '</script>')
  for (const schema of extraSchemas) tags.push('<script type="application/ld+json">'+JSON.stringify(schema).replace(/</g,'\\u003c')+'</script>')
  const navigation = '<nav aria-label="Explore Pinksky"><a href="/">Home</a> · <a href="/services">Services</a> · <a href="/shop">Shop</a> · <a href="/blog">Blog</a> · <a href="/locations">Locations</a> · <a href="/programs">Programs</a> · <a href="/reviews">Reviews</a></nav>'
  if (!initialContent && isDirectory) initialContent = '<main><h1>' + escapeHtml(title) + '</h1><p>' + escapeHtml(description) + '</p></main>'
  if (initialContent) initialContent = navigation + initialContent
  if (pageType === 'article' || pageType === 'product' || pageType === 'service') {
    const breadcrumb = {'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Home',item:SITE+'/'},{'@type':'ListItem',position:2,name:pageType === 'product' ? 'Shop' : pageType === 'service' ? 'Services' : 'Blog',item:SITE+(pageType === 'product' ? '/shop' : pageType === 'service' ? '/services' : '/blog')},{'@type':'ListItem',position:3,name:structuredData?.headline || structuredData?.name || title,item:canonical}]}
    tags.push('<script type="application/ld+json">' + JSON.stringify(breadcrumb).replace(/</g, '\\u003c') + '</script>')
  }
  if (initialContent) html = html.replace('<div id="root"></div>', () => '<div id="root">' + initialContent + '</div>')

  // Replace default template metadata to prevent duplicate tags.
  html = html.replace(/<title[^>]*>[\s\S]*?<\/title>/i, '')
  html = html.replace(/<meta\s+name="description"[^>]*>/i, '')
  html = html.replace(/<\/head>/i, tags.join('\n') + '\n</head>')

  const headers = new Headers(response.headers)
  headers.delete('content-length')
  headers.delete('etag')
  headers.set('content-type', 'text/html; charset=utf-8')

  return new Response(html, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}