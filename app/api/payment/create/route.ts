
import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const key = process.env.SLICKPAY_PUBLIC_KEY;
    const base = 'https://prodapi.slick-pay.com';

    if (!key) {
      return NextResponse.json(
        { error: 'SlickPay is not configured' },
        { status: 503 }
      );
    }

    const body = await req.json();

    const firstname = String(body.firstname || '').trim();
    const lastname = String(body.lastname || '').trim();
    const phone = String(body.phone || '').trim();
    const email = String(body.email || '').trim();
    const address = String(body.address || '').trim();

    if (!firstname || !lastname || !phone || !email || !address) {
      return NextResponse.json(
        { error: 'All customer details are required' },
        { status: 400 }
      );
    }

    const response = await fetch(
      `${base}/api/v2/users/invoices`,
      {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${key}`
        },
        body: JSON.stringify({
          amount: 500,
          firstname,
          lastname,
          phone,
          email,
          address,
          url: `${process.env.APP_URL}/payment/return`,
          note: 'EcomProfit DZ - Lifetime Access',
          items: [
            {
              name: 'EcomProfit DZ Lifetime Access',
              price: 500,
              quantity: 1
            }
          ]
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        { error: 'SlickPay invoice creation failed', details: data },
        { status: 502 }
      );
    }

    const paymentUrl = data?.data?.url || data?.url;
    const invoiceId = data?.data?.id || data?.id;

    if (!paymentUrl || !invoiceId) {
      return NextResponse.json(
        { error: 'Invalid SlickPay response' },
        { status: 502 }
      );
    }

    return NextResponse.json({ paymentUrl, invoiceId });

  } catch {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
