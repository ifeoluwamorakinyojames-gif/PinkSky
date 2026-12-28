import {useState,useRef,type FormEvent} from 'react'
import {pickupStations,checkoutPrice,money} from './checkoutShared'
import './shop-checkout.css'
type Product={_id:string;name:string;regularPrice?:number;salePrice?:number;stockQuantity?:number}
export type Cart=Record<string,number>
export default function ShopCheckout({products,cart,setCart,close}:{products:Product[];cart:Cart;setCart:(v:Cart)=>void;close:()=>void}){
const [mode,setMode]=useState('pickup'),[busy,setBusy]=useState(false),[error,setError]=useState(''),[receipt,setReceipt]=useState<any>(null)
const requestId=useRef(crypto.randomUUID())
const items=Object.entries(cart).map(([id,quantity])=>({p:products.find(p=>p._id===id),id,quantity}))
const invalid=items.some(({p,quantity})=>!p||!checkoutPrice(p)||!p.stockQuantity||p.stockQuantity<quantity)
const subtotal=items.reduce((n,{p,quantity})=>n+(p?checkoutPrice(p)||0:0)*quantity,0)
async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();if(busy||invalid||!items.length)return;setBusy(true);setError('')
const fields=Object.fromEntries(new FormData(e.currentTarget))
try{const response=await fetch('/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...fields,mode,requestId:requestId.current,items:items.map(({id,quantity})=>({id,quantity}))})})
const result=await response.json();if(!response.ok)throw Error(result.error||'Order could not be submitted');setReceipt(result);setCart({})}catch(e){setError(e instanceof Error?e.message:'Unable to submit order')}finally{setBusy(false)}}
return <div className="ps-checkout-overlay"><section className="ps-checkout" role="dialog" aria-modal="true" aria-label="Shopping cart and checkout"><button type="button" className="ps-checkout-close" onClick={close} disabled={busy} aria-label="Close checkout">×</button>
{receipt?<><h2>Order request received</h2><p>Your reference: <strong>{receipt.reference}</strong></p><p>Product subtotal: {money(receipt.subtotal)}</p><p>Payment has not been collected. Pinksky will confirm availability, pickup or delivery details and payment instructions.</p><button className="primary" onClick={close}>Continue shopping</button></>:<><h2>Your shopping bag</h2>
{items.map(({p,id,quantity})=><div key={id} className="ps-cart-line"><div><strong>{p?.name||'Unavailable product'}</strong><p>{p&&checkoutPrice(p)?money(checkoutPrice(p)!):'Price unavailable'}</p></div><label>Qty<input type="number" min="1" max={Math.min(20,p?.stockQuantity||1)} value={quantity} onChange={e=>{const q=Number(e.target.value);if(Number.isInteger(q)&&q>=1&&q<=Math.min(20,p?.stockQuantity||1))setCart({...cart,[id]:q})}} disabled={busy}/></label><button type="button" disabled={busy} onClick={()=>{const next={...cart};delete next[id];setCart(next)}}>Remove</button></div>)}
{!items.length?<p>Your cart is empty.</p>:<form onSubmit={submit}><h3>Contact details</h3><label>Full name<input name="name" required minLength={2} maxLength={120} autoComplete="name"/></label><label>Phone / WhatsApp<input name="phone" type="tel" required autoComplete="tel" maxLength={25}/></label><label>Email (optional)<input name="email" type="email" autoComplete="email"/></label>
<h3>How would you like to receive your order?</h3><div className="ps-checkout-options"><label><input type="radio" checked={mode==='pickup'} onChange={()=>setMode('pickup')}/> Store pickup</label><label><input type="radio" checked={mode==='delivery'} onChange={()=>setMode('delivery')}/> Delivery</label></div>
{mode==='pickup'?<label>Pickup station<select name="station" required defaultValue=""><option value="" disabled>Select pickup station</option>{pickupStations.map(p=><option key={p.id} value={p.id}>{p.name} — {p.address}</option>)}</select></label>:<><label>Street address<textarea name="address" required maxLength={300} autoComplete="street-address"/></label><label>City<input name="city" required autoComplete="address-level2"/></label><label>State<input name="state" required autoComplete="address-level1"/></label><label>Landmark<input name="landmark" maxLength={200}/></label></>}
<label>Additional instructions<textarea name="notes" maxLength={500}/></label><input name="website" tabIndex={-1} autoComplete="off" hidden/>
<div className="ps-checkout-total"><strong>Subtotal: {money(subtotal)}</strong><p>{mode==='pickup'?'Pickup fee: ₦0':'Delivery fee: to be confirmed before payment'}</p><p>Order request only — no online payment collected yet.</p></div>
{invalid&&<p role="alert">Remove unavailable items before proceeding.</p>}{error&&<p role="alert">{error}</p>}<button className="primary" disabled={busy||invalid}>{busy?'Submitting…':'Submit order request'}</button></form>}</>}
</section></div>
}
