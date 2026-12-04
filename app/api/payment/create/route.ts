import { NextResponse } from 'next/server';
// Server-side only. Never expose SLICKPAY_PUBLIC_KEY in browser code.
export async function POST(req: Request) {
  const key = process.env.SLICKPAY_PUBLIC_KEY;
  const contact = process.env.SLICKPAY_CONTACT_UUID;
  const base = process.env.SLICKPAY_BASE_URL || 'https://devapi.slick-pay.com';
  if (!key || !contact) return NextResponse.json({error:'SlickPay is not configured'}, {status:503});
  const body = await req.json().catch(()=>({}));
  const email = typeof body.email === 'string' ? body.email : undefined;
  const phone = typeof body.phone === 'string' ? body.phone : undefined;
  const response = await fetch(`${base}/api/v2/users/invoices`, {
    method:'POST', headers:{'Accept':'application/json','Content-Type':'application/json','Authorization':`Bearer ${key}`},
    body:JSON.stringify({amount:500,contact,url:`${process.env.APP_URL}/payment/return`,email,phone,note:'EcomProfit DZ - Lifetime access',items:[{name:'EcomProfit DZ Lifetime Access',price:500,quantity:1}]})
  });
  const data = await response.json();
  if (!response.ok) return NextResponse.json({error:'Could not create SlickPay invoice',details:data}, {status:502});
  const paymentUrl = data?.data?.url || data?.url;
  const invoiceId = data?.data?.id || data?.id;
  if (!paymentUrl || !invoiceId) return NextResponse.json({error:'Unexpected SlickPay response',details:data}, {status:502});
  // TODO: Persist a pending order and bind invoiceId to the authenticated user in PostgreSQL.
  return NextResponse.json({paymentUrl,invoiceId});
}
