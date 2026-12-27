// Keep restricted stock in the CMS/admin; never expose it in public retail.
export function isPublicRetailProduct(p: {name?:string;slug?:string;category?:string;brand?:string;description?:string;shortDescription?:string}): boolean {
  const text = [p.name,p.slug,p.category,p.brand,p.description,p.shortDescription].filter(Boolean).join(' ')
  return !/inject(?:able|ion|ing|ed)|\b(?:ozempic|semaglutide|tirzepatide|mounjaro|wegovy|quattrox|glutax|veniscy|botox|botulinum|prescription|intravenous|mesotherapy|liraglutide|dulaglutide|retatrutide|saxenda|trulicity|glp[- ]?1|sexual enhancement|male enhancement|female enhancement|breast enhancement|buttock enhancement|penis enlargement|sildenafil|tadalafil)\b|\bcore\b/i.test(text)
}
