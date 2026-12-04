import { NextResponse } from 'next/server';
// TODO before production: authenticate the user, load invoiceId from DB, verify amount=500,
// verify the SlickPay invoice status server-side, and grant lifetime access idempotently.
export async function POST(req: Request) {
  const key = process.env.SLICKPAY_PUBLIC_KEY;
  if (!key) return NextResponse.json({error:'SlickPay is not configured'}, {status:503});
  const {invoiceId} = await req.json();
  if (!invoiceId || !/^\d+$/.test(String(invoiceId))) return NextResponse.json({error:'Invalid invoice id'}, {status:400});
  const base = process.env.SLICKPAY_STATUS_BASE_URL || 'https://api.slick-pay.com';
  const r = await fetch(`${base}/api/v2/users/invoices/${invoiceId}`, {headers:{Accept:'application/json',Authorization:`Bearer ${key}`},cache:'no-store'});
  const data = await r.json();
  if (!r.ok) return NextResponse.json({error:'Could not verify invoice'}, {status:502});
  const status = data?.data?.payment_status;
  // No access is granted here yet: implement DB/user binding and verify amount + ownership first.
  return NextResponse.json({verified:status === 'paid',status});
}
