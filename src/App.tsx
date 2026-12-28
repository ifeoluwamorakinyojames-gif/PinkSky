import ShopCheckout, {type Cart} from './ShopCheckout'
import {checkoutPrice} from './checkoutShared'
import {isPublicRetailProduct} from './catalogueSafety'
import {lazy, Suspense, useEffect, useMemo, useState} from 'react'
const ArticleBody = lazy(() => import('./ArticleBody'))
const AdminDashboard = lazy(() => import('./AdminDashboard'))
const ReviewsPage = lazy(() => import('./ReviewsPage'))
const LuxeHomepage = lazy(() => import('./LuxeExactHomepage'))
import './related-content.css'
import {articlesForService,servicesForArticle,articlesForArticle} from './internalLinking'
import {displayServicePrice, displayServiceDuration, displayServiceEyebrow, serviceHeroImage, isSmallSourceImage, originalImageDimensions, relatedServicesForService} from './servicePageHelpers'
const BranchBookingModal = lazy(() => import('./BranchBookingModal'))
import {resolveBookingBranches, type BookingLocationRecord} from './bookingBranches'
import './luxe-nav.css'
import './service-detail.css'
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  MapPin,
  Menu,
  MessageCircle,
  Sparkles,
  Phone,
  Star,
  X,
} from 'lucide-react'

type Service = {
  _id?: string
  name: string
  slug: string
  eyebrow?: string
  short?: string
  description?: string
  price?: string
  duration?: string
  items?: string[]
  image?: string
  imageAlt?: string
  gallery?: string[]
  galleryAlts?: (string | null)[]

  seoKeyword?: string
  seoIntent?: string
  seoFaqText?: string
  seoHeading?: string
  seoTitle?: string
  metaDescription?: string
}

type Banner = {
  _id?: string
  title?: string
  image?: string
  imageUrl?: string
  src?: string
  alt?: string
  link?: string
  order?: number
  active?: boolean
  startAt?: string
  endAt?: string
}

type Article = {
  _id: string
  title: string
  slug: string
  intent: string
  summary?: string
  body?: any[]
  image?: string
  imageAlt?: string
  seoTitle?: string
  metaDescription?: string
  seoKeyword?: string
  seoFaqText?: string
  authorName?: string
  publishedAt?: string
}

type Product = {
  _id: string
  name: string
  slug: string
  brand?: string
  category?: string
  regularPrice?: number
  salePrice?: number
  sku?: string
  stockQuantity?: number
  size?: string
  shortDescription?: string
  description?: string
  benefits?: string[]
  ingredients?: string
  howToUse?: string
  images?: string[]
  imageAlts?: (string | null)[]
}

// Use a price only when Sanity has a valid positive numeric value.
function pinkskyPrice(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null
}

function PinkskyProductPrice({product}: {product: Product}) {
  const sale = pinkskyPrice(product.salePrice)
  const regular = pinkskyPrice(product.regularPrice)
  const price = sale ?? regular
  return <span className='pinksky-product-price'>{price === null
    ? 'Contact for price'
    : new Intl.NumberFormat('en-NG', {style: 'currency', currency: 'NGN', maximumFractionDigits: 0}).format(price)}
  </span>
}

type Location = {
  _id?: string
  name: string
  slug: string
  address: string
  note?: string
  phone?: string
  openingHours?: string[]
  image?: string
  imageAlt?: string
  bookingBranchId?: string
  whatsappNumbers?: string[]
  active?: boolean
}

type Program = {
  _id: string
  title: string
  type: string
  description?: string
  priceText?: string
  image?: string
}

type Review = {
  _id: string
  customerName: string
  text: string
  rating: number
  source?: string
  service?: string
  branchId?: string
  _createdAt?: string
}

type Settings = {
  businessName?: string
  tagline?: string
  phones?: string[]
  whatsappNumber?: string
  email?: string
  instagram?: string
  facebook?: string
  seoTitle?: string
  metaDescription?: string
  logo?: string
}

// PINKSKY_PHASE3B: FAQs are shown to readers and only then described in JSON-LD.
function seoFaqs(value?: string) {
  return (value || '').split('\n').map(line => {
    const at = line.indexOf('|')
    return at < 0 ? null : {question: line.slice(0,at).trim(), answer: line.slice(at+1).trim()}
  }).filter((item): item is {question:string;answer:string} => !!item && !!item.question && !!item.answer).slice(0,12)
}

function SeoFaqSection({value}: {value?: string}) {
  const faqs = seoFaqs(value)
  return faqs.length ? <section className='pinksky-seo-faqs' aria-label='Frequently asked questions'>
    <h2>Frequently asked questions</h2>
    {faqs.map((faq,i) => <details key={i}><summary>{faq.question}</summary><p>{faq.answer}</p></details>)}
  </section> : null
}

function routeValue() {
  const value = window.location.pathname.replace(/^\/+|\/+$/g, '')

  if (!value) {
    return {type: 'home', slug: ''}
  }

  const [type, slug = ''] = value.split('/')

  return {
    type: decodeURIComponent(type),
    slug: decodeURIComponent(slug),
  }
}

function go(value = '') {
  const path = value ? '/' + value : '/'

  window.history.pushState({}, '', path)
  window.dispatchEvent(new PopStateEvent('popstate'))
  window.scrollTo({top: 0, behavior: 'smooth'})
}

function Img({
  src, alt, priority = false, sizes,
}: {
  src: string
  alt: string
  priority?: boolean
  sizes?: string
}) {
  const original = originalImageDimensions(src)
  const isSanity = src.startsWith('https://cdn.sanity.io/images/')
  const originalUrl = src.split('?')[0]
  const widths = [320,480,640,800,960].filter(w=>!original||w<=original.width)
  const srcSet = isSanity && widths.length
    ? widths.map(w=>originalUrl+'?w='+w+'&fm=webp&q=75 '+w+'w').join(', ')
    : undefined
  return (
    <img
      src={src}
      srcSet={srcSet}
      sizes={srcSet ? (sizes || '(max-width: 700px) 100vw, 33vw') : undefined}
      alt={alt}
      width={original?.width}
      height={original?.height}
      loading={priority ? 'eager' : 'lazy'}
      decoding='async'
      fetchPriority={priority ? 'high' : 'low'}
    />
  )
}

function BannerCarousel({banners}: {banners: Banner[]}) {
  const [active, setActive] = useState(0)

  useEffect(() => {
    setActive(0)

    if (banners.length < 2) {
      return
    }

    const timer = window.setInterval(() => {
      setActive(value => (value + 1) % banners.length)
    }, 6000)

    return () => window.clearInterval(timer)
  }, [banners])

  if (!banners.length) {
    return null
  }

  const banner = banners[active] || banners[0]
  const image = banner.image || banner.src || banner.imageUrl

  if (!image) {
    return null
  }

  const node = (
    <img
      src={image}
      alt={banner.alt || banner.title || 'Pinksky promotion'}
      loading='lazy'
      decoding='async'
      fetchPriority='low'
    />
  )

  return (
    <section className='rollover-banner' aria-label='Featured promotions'>
      {banner.link ? <a href={banner.link}>{node}</a> : node}

      {banners.length > 1 && (
        <div className='banner-dots'>
          {banners.map((_, index) => (
            <button
              key={index}
              onClick={() => setActive(index)}
              className={index === active ? 'active' : ''}
              aria-label={`Show banner ${index + 1}`}
            />
          ))}
        </div>
      )}
    </section>
  )
}



function ServiceWhatsAppLinks({
  serviceName,
  onBook,
}: {
  serviceName: string
  onBook: (serviceName: string) => void
}) {
  return (
    <div className='actions' onClick={event => event.stopPropagation()}>
      <button
        className='primary'
        type='button'
        onClick={event => {event.stopPropagation(); onBook(serviceName)}}
      >
        <MessageCircle size={17} aria-hidden='true'/>
        Book this service
      </button>
    </div>
  )
}
export default function App() {
  const [route, setRoute] = useState(routeValue())
  const [menu, setMenu] = useState(false)

  const [services, setServices] = useState<Service[]>([])
  const [contentLoading, setContentLoading] = useState(true)
  const [banners, setBanners] = useState<Banner[]>([])
  const [articles, setArticles] = useState<Article[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [cart,setCart]=useState<Cart>(()=>{try{const v=JSON.parse(localStorage.getItem('pinksky-cart')||'{}');return Object.fromEntries(Object.entries(v).filter(([id,q])=>id.length<=128&&typeof q==='number'&&Number.isInteger(q)&&q>0&&q<=20)) as Cart}catch{return {}}})
  const [checkoutOpen,setCheckoutOpen]=useState(false)
  useEffect(()=>{try{localStorage.setItem('pinksky-cart',JSON.stringify(cart))}catch{}},[cart])
  const addToCart=(p:Product)=>{if(!checkoutPrice(p)||!p.stockQuantity||p.stockQuantity<1)return;setCart(old=>({...old,[p._id]:Math.min(20,p.stockQuantity!, (old[p._id]||0)+1)}));setCheckoutOpen(true)}

  const [locations, setLocations] = useState<Location[]>([])
  const [programs, setPrograms] = useState<Program[]>([])
  const [reviews, setReviews] = useState<Review[]>([])
  const [settings, setSettings] = useState<Settings>({})

  const [bookingSelection, setBookingSelection] = useState<{
    serviceName: string
    preferredBranchId?: string
  } | null>(null)
  useEffect(() => {
  const trackPage = () => {
    const gtag = (window as any).gtag

    if (typeof gtag === 'function') {
      gtag('event', 'page_view', {
        page_title: document.title,
        page_location: window.location.href,
        page_path: window.location.pathname,
      })
    }
  }

  trackPage()
  window.addEventListener('popstate', trackPage)

  return () => {
    window.removeEventListener('popstate', trackPage)
  }
}, [])
  const refreshContent = async () => {
    try {
      const response = await fetch('/api/content', {
        method: 'GET',
        headers: {
          Accept: 'application/json',
        },
        cache: 'no-store',
      })

      if (!response.ok) {
        throw new Error('Content API failed: ' + response.status)
      }

      const data = await response.json()

      const nextServices: Service[] = data.services || []
      const nextLocations: Location[] = data.locations || []

      setServices(nextServices)

      const mappedBanners: Banner[] = (data.banners || [])
        .filter((banner: Banner) => banner.active !== false)
        .filter(
          (banner: Banner) =>
            !!(banner.src || banner.image || banner.imageUrl),
        )
        .map((banner: Banner) => ({
          _id: banner._id,
          title: banner.title,
          src: banner.src || banner.image || banner.imageUrl,
          alt: banner.alt || banner.title || 'Pinksky promotion',
          link: banner.link,
          order: banner.order ?? 100,
          active: banner.active,
          startAt: banner.startAt,
          endAt: banner.endAt,
        }))
        .sort((a: Banner, b: Banner) => {
          return (a.order ?? 100) - (b.order ?? 100)
        })

      setBanners(mappedBanners)
      setArticles(data.articles || [])
      setProducts((data.products || []).filter(isPublicRetailProduct))
      setLocations(nextLocations)
      setSettings(data.settings || {})
      setPrograms(data.programs || [])
      setReviews(data.reviews || [])

    } catch (error) {
      console.error('PinkSky content refresh failed', error)

      setServices([])
      setBanners([])
      setArticles([])
      setProducts([])
      setLocations([])
      setPrograms([])
      setReviews([])
      setSettings({})
    } finally {
      setContentLoading(false)
    }
  }

  useEffect(() => {
    refreshContent()

    const routeListener = () => {
      setRoute(routeValue())
    }

    const focusListener = () => {
      refreshContent()
    }

    window.addEventListener('popstate', routeListener)
    window.addEventListener('focus', focusListener)

    let channel: BroadcastChannel | undefined

    try {
      channel = new BroadcastChannel('pinksky-cms')
      channel.onmessage = () => refreshContent()
    } catch {
      // BroadcastChannel is optional.
    }

    return () => {
      window.removeEventListener('popstate', routeListener)
      window.removeEventListener('focus', focusListener)
      channel?.close()
    }
  }, [])

const phones = settings.phones || []

const whatsappNumber = useMemo(() => {
  const configured =
    settings.whatsappNumber ||
    phones[0] ||
    '08101214336'

  return configured
    .replace(/[^\d+]/g, '')
    .replace(/^\+/, '')
    .replace(/^0/, '234')
}, [settings.whatsappNumber, phones])

const whatsapp = 'https://wa.me/' + whatsappNumber

  const service =
    route.type === 'service'
      ? services.find(item => item.slug === route.slug)
      : undefined

  const product =
    route.type === 'product'
      ? products.find(item => item.slug === route.slug)
      : undefined

  const article =
    route.type === 'article'
      ? articles.find(item => item.slug === route.slug)
      : undefined

  useEffect(() => {
  if ((route.type === 'article' && document.getElementById('pinksky-server-article-schema')) || (route.type === 'product' && document.getElementById('pinksky-server-product-schema'))) return
  const siteName = 'Pinksky Beauty & Wellness'
  const siteUrl = 'https://pinkskybeauty.com'

  const title = service
    ? service.seoTitle ||
      `${service.name} in Warri & Effurun | Pinksky`
    : product
      ? `${product.name} | Pinksky Beauty Shop`
      : article
        ? (article.seoTitle || `${article.title} | Pinksky`)
        : route.type === 'reviews'
          ? 'Customer Reviews & Star Ratings | Pinksky Beauty Warri & Effurun'
          : settings.seoTitle ||
            'Pinksky Beauty & Wellness | Warri & Effurun'

  const description = service
    ? service.metaDescription ||
      service.short ||
      service.description ||
      `${service.name} at Pinksky Beauty & Wellness in Warri and Effurun, Delta State.`
    : article?.metaDescription ||
      (route.type === 'reviews'
        ? 'Read real Pinksky Beauty & Wellness customer reviews and 1–5 star ratings for salon, spa and beauty services in Warri and Effurun. Share your experience.'
        : settings.metaDescription ||
          'Pinksky Beauty & Wellness in Warri and Effurun, Delta State.')

  document.title = title

  const setMeta = (
    selector: string,
    attribute: string,
    value: string,
  ) => {
    let element = document.querySelector(selector)

    if (!element) {
      element = document.createElement('meta')
      const match = selector.match(/\[(name|property)="([^"]+)"\]/)

      if (match) {
        element.setAttribute(match[1], match[2])
      }

      document.head.appendChild(element)
    }

    element.setAttribute(attribute, value)
  }

  setMeta(
    'meta[name="description"]',
    'content',
    description,
  )

  const canonicalUrl =
    siteUrl + (window.location.pathname.replace(/\/+$/, '') || '/')

  let canonical = document.querySelector(
    'link[rel="canonical"]',
  ) as HTMLLinkElement | null

  if (!canonical) {
    canonical = document.createElement('link')
    canonical.rel = 'canonical'
    document.head.appendChild(canonical)
  }

  canonical.href = canonicalUrl

  setMeta(
    'meta[property="og:title"]',
    'content',
    title,
  )

  setMeta(
    'meta[property="og:description"]',
    'content',
    description,
  )

  setMeta(
    'meta[property="og:url"]',
    'content',
    canonicalUrl,
  )

  setMeta(
    'meta[property="og:type"]',
    'content',
    service ? 'website' : article ? 'article' : 'website',
  )

  setMeta(
    'meta[property="og:site_name"]',
    'content',
    siteName,
  )

  setMeta(
    'meta[name="twitter:card"]',
    'content',
    'summary_large_image',
  )

  setMeta(
    'meta[name="twitter:title"]',
    'content',
    title,
  )

  setMeta(
    'meta[name="twitter:description"]',
    'content',
    description,
  )

  // Organization logo and blog metadata for search engines.
  document.getElementById('pinksky-brand-schema')?.remove()
  {
    const brandSchema = document.createElement('script')
    brandSchema.id = 'pinksky-brand-schema'
    brandSchema.type = 'application/ld+json'
    brandSchema.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Organization',
      '@id': siteUrl + '/#organization',
      name: siteName,
      url: siteUrl,
      logo: siteUrl + '/resources/file_00000000ce7c81f49d9b54ba3a2780c8.png',
      ...(settings.instagram ? {sameAs: [settings.instagram]} : {}),
    })
    document.head.appendChild(brandSchema)
  }

  document.getElementById('pinksky-article-schema')?.remove()
  if (article) {
    const articleSchema = document.createElement('script')
    articleSchema.id = 'pinksky-article-schema'
    articleSchema.type = 'application/ld+json'
    articleSchema.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: article.title,
      description,
      ...(article.authorName ? {author: {'@type':/team|editorial|pinksky/i.test(article.authorName) ? 'Organization' : 'Person',name:article.authorName}} : {}),
      ...(article.publishedAt ? {datePublished:article.publishedAt} : {}),
      mainEntityOfPage: canonicalUrl,
      url: canonicalUrl,
      ...(article.image ? {image: article.image} : {}),
      publisher: {
        '@type': 'Organization',
        name: siteName,
        url: siteUrl,
        logo: {'@type': 'ImageObject', url: siteUrl + '/resources/file_00000000ce7c81f49d9b54ba3a2780c8.png'},
      },
    })
    document.head.appendChild(articleSchema)
  }

  document.getElementById('pinksky-faq-schema')?.remove()
  const pageFaqs = seoFaqs(service?.seoFaqText || article?.seoFaqText)
  if (pageFaqs.length) {
    const faqScript = document.createElement('script')
    faqScript.id = 'pinksky-faq-schema'
    faqScript.type = 'application/ld+json'
    faqScript.textContent = JSON.stringify({
      '@context':'https://schema.org', '@type':'FAQPage',
      mainEntity:pageFaqs.map(faq => ({'@type':'Question',name:faq.question,
        acceptedAnswer:{'@type':'Answer',text:faq.answer}}))
    })
    document.head.appendChild(faqScript)
  }

  const oldSchema = document.getElementById(
    'pinksky-service-schema',
  )

  oldSchema?.remove()

  if (service) {
    const schema = document.createElement('script')

    schema.id = 'pinksky-service-schema'
    schema.type = 'application/ld+json'

    schema.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Service',
      name: service.name,
      description,
      url: canonicalUrl,
      image: service.image || undefined,
      provider: {
        '@type': 'BeautySalon',
        name: siteName,
        url: siteUrl,
        areaServed: [
          {
            '@type': 'City',
            name: 'Warri',
          },
          {
            '@type': 'Place',
            name: 'Effurun',
          },
        ],
      },
    })

    document.head.appendChild(schema)
  }

  return () => {
    document
      .getElementById('pinksky-service-schema')
      ?.remove()
    document.getElementById('pinksky-brand-schema')?.remove()
    document.getElementById('pinksky-article-schema')?.remove()
    document.getElementById('pinksky-faq-schema')?.remove()
  }
}, [service, product, article, settings])

  const openBooking = (serviceName?: string, locationName?: string) => {
    const location = (locationName || '').toLowerCase()
    const preferredBranchId =
      /delta.mall|shop.mall|shopmall|effurun/.test(location) ? 'delta-mall' :
      /airport.road|warri/.test(location) ? 'airport-road' : undefined

    setBookingSelection({
      serviceName: serviceName?.trim() || 'an appointment',
      preferredBranchId,
    })
  }

  if (route.type === 'admin') {
    return <Suspense fallback={<main className='content' role='status'>Loading Pinksky Admin…</main>}><AdminDashboard onExit={() => go()} /></Suspense>
  }

  const activeLocations = locations.filter(item => item.active !== false)
  const bookingBranches = resolveBookingBranches(locations as BookingLocationRecord[])

  const header = (
    <>
      <div className='announcement ft-site-announcement'>
        <span>Pinksky Beauty & Wellness</span>
        <span>Two studios in Warri & Effurun, Delta State</span>
      </div>
      <header className='ft-site-header'>
        <nav className='ft-site-nav ft-nav-first' aria-label='Main left navigation'>
          <a href='/'>Home</a>
          <a href='/services'>Services</a>
          <a href='/shop'>Beauty Shop</a>
        </nav>
        <a href='/' className='ft-nav-logo' aria-label='Pinksky Beauty & Wellness home'>
          <img src={'/resources/file_00000000ce7c81f49d9b54ba3a2780c8.png'} alt='Pinksky Beauty & Wellness' width={140} height={56}/>
        </a>
        <nav className='ft-site-nav ft-nav-second' aria-label='Main right navigation'>
          <a href='/blog'>Blog</a>
          <a href='/reviews'>Reviews</a>
          <a href='/locations'>Locations</a>
          <a href='/programs'>Packages</a>
        </nav>
        <button className='ft-nav-book' type='button' onClick={() => openBooking(service?.name)}>
          <Sparkles size={17} aria-hidden='true'/> Book Now
        </button>
        <button
          className='ft-nav-menu'
          type='button'
          aria-label={menu ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menu}
          aria-controls='ft-mobile-menu'
          onClick={() => setMenu(value => !value)}
        >
          {menu ? <X size={24}/> : <Menu size={24}/>}
        </button>
      </header>
      {menu && (
        <nav id='ft-mobile-menu' className='ft-mobile-menu' aria-label='Mobile navigation'>
          {[
            ['Home',''],['Services','services'],['Beauty Shop','shop'],
            ['Blog','blog'],['Reviews','reviews'],['Locations','locations'],['Packages','programs'],
          ].map(([label,path]) => (
            <a key={label} href={path ? '/' + path : '/'} onClick={() => setMenu(false)}>{label}</a>
          ))}
          <button type='button' onClick={() => {setMenu(false);openBooking()}}>
            <MessageCircle size={18}/> Book appointment
          </button>
        </nav>
      )}
    </>
  )

  const checkoutPanel=checkoutOpen&&<ShopCheckout products={products} cart={cart} setCart={setCart} close={()=>setCheckoutOpen(false)}/>
  const cartButton=<button type='button' className='secondary ps-cart-trigger' onClick={()=>setCheckoutOpen(true)}>Shopping bag ({Object.values(cart).reduce((a,b)=>a+b,0)})</button>
  const footer = (
    <footer>
      <img
        src={
          '/resources/file_00000000ce7c81f49d9b54ba3a2780c8.png'
        }
        alt='Pinksky'
      />

      <p>
        {settings.tagline ||
          'Beauty, wellness and confidence in Warri & Effurun.'}
      </p>

      <p><a href='/reviews'>Customer Reviews ★★★★★</a> · <a href='/reviews#write-review'>Write a review</a></p>

      <div className='pinksky-footer-branch-contact' aria-label='Pinksky branch contacts'>
        {bookingBranches.map(branch=>(
          <section key={branch.id}>
            <strong>{branch.id==='airport-road'?'Airport Road — Warri':'ShopMall — Effurun'}</strong>
            <div>{branch.whatsappNumbers.map(number=>(
              <a key={number}
                href={'https://wa.me/'+(number.replace(/\D/g,'').startsWith('0')?'234'+number.replace(/\D/g,'').slice(1):number.replace(/\D/g,''))}
                target='_blank' rel='noopener noreferrer'
                aria-label={'WhatsApp '+number+' at '+branch.name}>
                <MessageCircle size={14} aria-hidden='true'/> {number}
              </a>
            ))}</div>
          </section>
        ))}
        {!bookingBranches.length&&phones.map(phone=>(
          <a key={phone} href={'tel:'+phone.replace(/\s/g,'')}>{phone}</a>
        ))}
      </div>
    </footer>
  )

  const bookingModal = bookingSelection && (
    <Suspense fallback={<div className='pinksky-booking-loading' role='status'>Opening branch booking…</div>}>
      <BranchBookingModal
        branches={bookingBranches}
        services={services.map(item => item.name)}
        serviceName={bookingSelection.serviceName}
        preferredBranchId={bookingSelection.preferredBranchId}
        onClose={() => setBookingSelection(null)}
      />
    </Suspense>
  )

     if (
    contentLoading &&
    ['service', 'product', 'article'].includes(route.type)
  ) {
    return (
      <div>
        {header}

        <main className='content'>
          <p>Loading Pinksky...</p>
        </main>

        {footer}
        {checkoutPanel}
      </div>
    )
  }
   if (service) {
    const price = displayServicePrice(service.price)
    const duration = displayServiceDuration(service.duration)
    const heroImage = serviceHeroImage(service.image, service.gallery)
    const smallHero = isSmallSourceImage(heroImage)
    const options = Array.from(new Set((service.items || []).map(item=>item.trim()).filter(Boolean)))
    const relevantGuides = articlesForService(service, articles)
    const relatedServices = relatedServicesForService(service, services)
    const eyebrow = displayServiceEyebrow(service.eyebrow)
    return (
      <div>
        {header}
        <main className='pinksky-service-detail'>
          <section className='pinksky-service-page' aria-label={service.name}>
            <nav className='pinksky-breadcrumb' aria-label='Breadcrumb'>
              <a href='/'>Home</a><span aria-hidden='true'>/</span>
              <a href='/services'>Services</a><span aria-hidden='true'>/</span>
              <span aria-current='page'>{service.name}</span>
            </nav>
            <div className='pinksky-service-hero-grid'>
              <div className={'pinksky-service-hero-media'+(smallHero?' pinksky-service-low-res':'')}>
                <Img src={heroImage} alt={service.imageAlt?.trim() || service.name+' at Pinksky Beauty & Wellness'}
                  priority sizes='(max-width: 820px) calc(100vw - 32px), 46vw'/>
              </div>
              <div className='pinksky-service-hero-copy'>
                {eyebrow&&<span className='eyebrow'>{eyebrow}</span>}
                <h1>{service.seoHeading || service.name}</h1>
                {service.short&&<p className='pinksky-service-intro'>{service.short}</p>}
                {service.description&&<p className='pinksky-service-description'>{service.description}</p>}
                {(price||duration)&&<div className='pinksky-service-facts'>
                  {price&&<div><span>Price</span><strong>{price}</strong></div>}
                  {duration&&<div><span>Duration</span><strong>{duration}</strong></div>}
                </div>}
                <div className='pinksky-service-hero-actions'>
                  <button type='button' className='primary' onClick={()=>openBooking(service.name)}>
                    Book Appointment <ArrowRight size={18} aria-hidden='true'/>
                  </button>
                  {options.length>0&&<a className='secondary' href='#service-options'>Explore options <ArrowRight size={16} aria-hidden='true'/></a>}
                </div>
                <p className='pinksky-service-booking-note'>Choose Airport Road or ShopMall. Request a time online or contact the selected branch on WhatsApp.</p>
              </div>
            </div>
          </section>

          {options.length>0&&<section className='pinksky-service-block pinksky-treatment-section' id='service-options' aria-labelledby='pinksky-service-options-title'>
            <span className='pinksky-service-kicker'>THE SERVICE MENU</span>
            <h2 id='pinksky-service-options-title'>Treatments & care options</h2>
            <ul className='pinksky-treatment-menu'>
              {options.map(item=><li key={item}>
                <Check size={17} aria-hidden='true'/><span>{item}</span>
              </li>)}
            </ul>
          </section>}

          {!!service.gallery?.length&&<section className='pinksky-service-block pinksky-service-gallery-section' aria-label={service.name+' gallery'}>
            <span className='pinksky-service-kicker'>EXPLORE THE STUDIO</span>
            <h2>{service.name} gallery</h2>
            <div className='pinksky-service-gallery'>
              {service.gallery.filter(Boolean).map((image,index)=><Img
                key={image+index}
                src={image}
                alt={service.galleryAlts?.[index]?.trim() || `${service.name} at Pinksky Beauty & Wellness — gallery photo ${index + 1}`}
                sizes='(max-width: 700px) calc(100vw - 32px), (max-width: 1020px) 45vw, 30vw'
              />)}
            </div>
          </section>}

          {service.seoFaqText&&<div className='pinksky-service-block pinksky-service-questions'>
            <SeoFaqSection value={service.seoFaqText}/>
          </div>}

          {relevantGuides.length>0&&<section className='pinksky-related-guides' aria-label={'Guides about '+service.name}>
            <h2>Helpful guides about {service.name}</h2>
            <ul>{relevantGuides.map(item=><li key={item.slug}>
              <a href={'/article/'+item.slug}>{item.title}<ArrowRight size={16} aria-hidden='true'/></a>
            </li>)}</ul>
          </section>}

          {relatedServices.length>0&&<section className='pinksky-related-services' aria-labelledby='pinksky-related-services-title'>
            <div className='pinksky-related-heading'>
              <h2 id='pinksky-related-services-title'>Related Pinksky treatments</h2>
              <a className='secondary' href='/services'>All services <ArrowRight size={16} aria-hidden='true'/></a>
            </div>
            <div className='pinksky-related-grid'>
              {relatedServices.map(item=><article className='pinksky-related-card' key={item.slug}>
                <a href={'/service/'+item.slug}>
                  <Img src={item.image||'/resources/pinksky-logo.jpg'} alt={item.name}/>
                  <span>{item.name}</span>
                  {item.short&&<small>{item.short}</small>}
                  <strong>View service <ArrowRight size={16} aria-hidden='true'/></strong>
                </a>
              </article>)}
            </div>
          </section>}

          <section className='pinksky-service-final-booking' aria-labelledby='pinksky-service-last-cta'>
            <div>
              <span className='pinksky-service-kicker'>YOUR NEXT VISIT</span>
              <h2 id='pinksky-service-last-cta'>Ready to book {service.name}?</h2>
              <p>Choose a convenient Pinksky branch and request your preferred appointment date and time.</p>
            </div>
            <button type='button' className='primary' onClick={()=>openBooking(service.name)}>
              Choose a branch <ArrowRight size={18} aria-hidden='true'/>
            </button>
          </section>
        </main>
        {footer}
        {checkoutPanel}
        {bookingModal}
      </div>
    )
  }

  if (product) {
    const photos = (product.images || []).filter(Boolean)
    const inStock = typeof product.stockQuantity === 'number' && product.stockQuantity > 0
    return (
      <div>
        {header}
        <main className='content pinksky-product-detail'>
          <a className='back' href='/shop'>
            <ArrowLeft size={17} /> Back to Beauty Shop
          </a>
          <div className='pinksky-product-layout'>
            <div className='pinksky-product-gallery'>
              <Img src={photos[0] || '/resources/pinksky-logo.jpg'} alt={product.imageAlts?.[0]?.trim() || product.name} priority />
              {photos.length > 1 && <div className='pinksky-product-thumbnails'>
                {photos.slice(1, 5).map((photo, i) => <Img key={photo + i} src={photo} alt={product.imageAlts?.[i + 1]?.trim() || `${product.name} — product view ${i + 2}`} />)}
              </div>}
            </div>
            <div className='pinksky-product-summary'>
              <span className='eyebrow'>{product.brand || product.category || 'Pinksky Beauty Shop'}</span>
              <h1>{product.name}</h1>
              <h2><PinkskyProductPrice product={product} /></h2>
              {cartButton}
              {inStock&&checkoutPrice(product)!==null&&<button type='button' className='primary' onClick={()=>addToCart(product)}>Add to shopping bag</button>}
              {product.shortDescription && <p className='pinksky-product-intro'>{product.shortDescription}</p>}
              <p className='pinksky-product-stock'>{inStock ? `In stock: ${product.stockQuantity}` : 'Contact us to confirm availability'}</p>
              {(product.size || product.sku || product.category) && <dl className='pinksky-product-facts'>
                {product.size && <><dt>Size</dt><dd>{product.size}</dd></>}
                {product.sku && <><dt>Product code</dt><dd>{product.sku}</dd></>}
                {product.category && <><dt>Category</dt><dd>{product.category}</dd></>}
              </dl>}
              {whatsapp && <a className='primary pinksky-product-order'
                href={`${whatsapp}?text=${encodeURIComponent('Hello Pinksky, I would like to enquire about ' + product.name + ' and confirm the current price and availability.')}`}
                target='_blank' rel='noopener noreferrer'>
                <MessageCircle size={18} /> Order / ask on WhatsApp
              </a>}
            </div>
          </div>
          <div className='product-info pinksky-product-sections'>
            {product.description && <article><h2>About this product</h2><p>{product.description}</p></article>}
            {!!product.benefits?.length && <article><h2>Benefits</h2><ul className='pinksky-product-benefits'>
              {product.benefits.map((item, i) => <li key={`${i}-${item}`}><Check size={18} aria-hidden='true' /><span>{item}</span></li>)}
            </ul></article>}
            {product.ingredients && <article><h2>Ingredients / specifications</h2><p>{product.ingredients}</p></article>}
            {product.howToUse && <article><h2>How to use</h2><p>{product.howToUse}</p></article>}
          </div>
          {products.filter(item => item.slug !== product.slug).length > 0 && <section className='pinksky-product-related'>
            <h2>Explore more products</h2>
            <div className='grid'>{products.filter(item => item.slug !== product.slug).slice(0, 3).map(item =>
              <article className='card' key={item._id}>
                <a className='pinksky-product-related-link' href={'/product/' + item.slug}>
                  <Img src={item.images?.[0] || '/resources/pinksky-logo.jpg'} alt={item.name} />
                  <strong>{item.name}</strong><PinkskyProductPrice product={item} />
                </a>
              </article>)}</div>
          </section>}
        </main>
        {footer}
        {checkoutPanel}
        {bookingModal}
      </div>
    )
  }

  if (article) {
    return (
      <div>
        {header}

        <main className='article-page'>
          <a
            className='back'
            href='/blog'
          >
            <ArrowLeft size={17} /> Beauty Guides
          </a>

          {article.image && (
            <Img
              src={article.image}
              alt={article.imageAlt?.trim() || article.title}
              priority
            />
          )}

          {article.intent && (
            <span className='eyebrow'>
              {article.intent}
            </span>
          )}

          <h1>{article.title}</h1>
          {article.authorName && <p className='pinksky-byline'>By {article.authorName}</p>}

          {article.summary && (
            <p className='lead'>
              {article.summary}
            </p>
          )}

          

          <div className='article-body'>
            {article.body?.length ? (
              <Suspense fallback={<p role='status'>Loading article…</p>}><ArticleBody body={article.body}/></Suspense>
            ) : (
              <p>
                More details will be added by Pink
                Sky.
              </p>
            )}
          </div>

          <SeoFaqSection value={article.seoFaqText}/>
          {servicesForArticle(article,services).length>0&&
            <section className='pinksky-related-guides' aria-label='Related Pinksky services'>
              <h2>Explore the Pinksky treatments mentioned in this guide</h2>
              <p>Browse the service details and select Airport Road or ShopMall to request an appointment.</p>
              <ul>
                {servicesForArticle(article,services).map(item=>
                  <li key={item.slug}><a href={'/service/'+item.slug}>{item.name} in Warri & Effurun <ArrowRight size={16} aria-hidden='true'/></a></li>)}
              </ul>
            </section>}
          {articlesForArticle(article,articles).length>0&&
            <section className='pinksky-related-guides' aria-label='More relevant articles'>
              <h2>Read more about this topic</h2>
              <ul>
                {articlesForArticle(article,articles).map(item=>
                  <li key={item.slug}><a href={'/article/'+item.slug}>{item.title}<ArrowRight size={16} aria-hidden='true'/></a></li>)}
              </ul>
            </section>}
          <div className='pinksky-site-crosslinks'><a href='/blog'>All beauty guides <ArrowRight size={16}/></a><a href='/services'>Explore all services <ArrowRight size={16}/></a></div>
          <button
            className='primary'
            onClick={() => openBooking()}
          >
            Book a Pinksky service
          </button>
        </main>

        {footer}
        {checkoutPanel}
        {bookingModal}
      </div>
    )
  }

  if (route.type === 'services') {
    return (
      <div>
        {header}

        <main className='content'>
          <span className='eyebrow'>
            Pinksky services
          </span>

          <h1>Find the service for you.</h1>
          <p>Each published Pinksky service has its own shareable page. Explore treatments in Warri and Effurun and choose your preferred branch to book.</p>

          {services.length ? (
            <div className='grid'>
              {services.map(item => (
                <article
                  className='card'
                  key={item._id || item.slug}
                                 >
                  <a href={'/service/' + item.slug} aria-label={'View '+item.name+' service page'}>
                    <Img src={item.image || '/resources/pinksky-logo.jpg'} alt={item.name}/>
                  </a>

                  <div>
                    <h3><a href={'/service/' + item.slug}>{item.name}</a></h3>

                    {item.short && (
                      <p>{item.short}</p>
                    )}

                    <a href={'/service/' + item.slug}>
  View service <ArrowRight size={15} />
</a>

<ServiceWhatsAppLinks serviceName={item.name} onBook={openBooking} />
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p>
              No services are currently published.
            </p>
          )}
        </main>

        {footer}
        {checkoutPanel}
        {bookingModal}
      </div>
    )
  }

  if (route.type === 'shop') {
    return (
      <div>
        {header}

        <main className='content'>
          <span className='eyebrow'>
            Pinksky Beauty Shop
          </span>

          <h1>Take the glow home.</h1>
          {cartButton}

          {products.length ? (
            <div className='grid'>
              {products.map(item => (
                <article
                  className='card'
                  key={item._id}
                  onClick={() =>
                    go('product/' + item.slug)
                  }
                >
                  <Img
                    src={
                      item.images?.[0] ||
                      '/resources/pinksky-logo.jpg'
                    }
                    alt={item.name}
                  />

                  <div>
                    <h3>{item.name}</h3>

                    <p><PinkskyProductPrice product={item} /></p>
                    {!!item.stockQuantity&&item.stockQuantity>0&&checkoutPrice(item)!==null&&<button type='button' className='secondary' onClick={e=>{e.stopPropagation();addToCart(item)}}>Add to bag</button>}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p>
              Products will appear here when
              published in the CMS.
            </p>
          )}
        </main>

        {footer}
        {checkoutPanel}
        {bookingModal}
      </div>
    )
  }

  if (route.type === 'blog') {
    return (
      <div>
        {header}

        <main className='content'>
          <span className='eyebrow'>
            Beauty knowledge hub
          </span>

          <h1>Helpful Pinksky guides.</h1>
          <p>Explore individual beauty and wellness articles and share the guide most useful to you.</p>

          {articles.length ? (
            <div className='article-grid'>
              {articles.map(item => (
                <article key={item._id}>
                  {item.intent && (
                    <span>{item.intent}</span>
                  )}

                  <h3><a href={'/article/'+item.slug}>{item.title}</a></h3>

                  {item.summary && (
                    <p>{item.summary}</p>
                  )}

                  <a className='pinksky-blog-guide-link' href={'/article/'+item.slug}>
                    Read the full guide <ArrowRight size={15} />
                  </a>
                </article>
              ))}
            </div>
          ) : (
            <p>
              Articles will appear here when
              published in the CMS.
            </p>
          )}
        </main>

        {footer}
        {checkoutPanel}
        {bookingModal}
      </div>
    )
  }

  if (route.type === 'locations') {
    return (
      <div>
        {header}

        <main className='content'>
          <span className='eyebrow'>
            Our locations
          </span>

          <h1>Visit Pinksky.</h1>

          {locations.length ? (
            <div className='locations'>
              {locations.map(item => (
                <article
                  key={item._id || item.slug}
                >
                  <MapPin />

                  <h3>{item.name}</h3>

                  <p>{item.address}</p>

                  {item.note && <p>{item.note}</p>}

                  {item.phone && (
                    <p>{item.phone}</p>
                  )}

                  <button
                    className='secondary'
                    onClick={() =>
                      openBooking(
                        undefined,
                        item.name,
                      )
                    }
                  >
                    Book this branch
                  </button>
                </article>
              ))}
            </div>
          ) : (
            <p>
              Location information is currently
              unavailable.
            </p>
          )}
        </main>

        {footer}
        {checkoutPanel}
        {bookingModal}
      </div>
    )
  }

  if (route.type === 'reviews') {
    return (
      <div>
        {header}
        <Suspense fallback={<main className='content' role='status'>Loading reviews…</main>}><ReviewsPage
          reviews={reviews}
          services={services.map(item => item.name)}
          loading={contentLoading}
          onBook={() => openBooking()}
        /></Suspense>
        {footer}
        {checkoutPanel}
        {bookingModal}
      </div>
    )
  }

  if (route.type === 'programs') {
    return (
      <div>
        {header}

        <main className='content'>
          <span className='eyebrow'>
            More ways to experience Pinksky
          </span>

          <h1>
            Memberships, Packages & Gift Cards.
          </h1>

          {programs.length ? (
            <div className='grid'>
              {programs.map(item => (
                <article
                  className='program-card'
                  key={item._id}
                >
                  {item.image && (
                    <Img
                      src={item.image}
                      alt={item.title}
                    />
                  )}

                  <div>
                    <span>{item.type}</span>
                    <h3>{item.title}</h3>

                    {item.description && (
                      <p>{item.description}</p>
                    )}

                    {item.priceText && (
                      <strong>
                        {item.priceText}
                      </strong>
                    )}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p>
              Packages will appear here when
              published in the CMS.
            </p>
          )}
        </main>

        {footer}
        {checkoutPanel}
        {bookingModal}
      </div>
    )
  }

  return (
    <div>
      {header}
      <Suspense fallback={<main className='content' role='status'>Loading Pinksky…</main>}><LuxeHomepage
        promotion={banners.length > 0 ? <BannerCarousel banners={banners} /> : null}
        services={services}
        reviews={reviews}
        products={products}
        articles={articles}
        locations={activeLocations}
        programs={programs}
        loading={contentLoading}
        instagram={settings.instagram}
        onBook={openBooking}
      /></Suspense>
      {footer}
        {checkoutPanel}
      {bookingModal}
    </div>
  )
}
