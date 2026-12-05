import { NextRequest, NextResponse } from 'next/server';
import { randomBytes, createHash } from 'crypto';
import { pool, ensureSchema } from '../../../../lib/db';

export const runtime = 'nodejs';

const hash = (value: string) =>
  createHash('sha256').update(value).digest('hex');

export async function POST(req: NextRequest) {
  let client: Awaited<ReturnType<typeof pool.connect>> | undefined;

  try {
    const key = process.env.SLICKPAY_PUBLIC_KEY;
    const appUrl = process.env.APP_URL?.replace(/\/$/, '');
    const base = (process.env.SLICKPAY_BASE_URL || 'https://prodapi.slick-pay.com').replace(/\/$/, '');

    if (!key || !appUrl || !process.env.DATABASE_URL) {
      return NextResponse.json({ error: 'خدمة الدفع غير مهيأة' }, { status: 503 });
    }

    const body = await req.json();
    const firstname = String(body.firstname || '').trim();
    const lastname = String(body.lastname || '').trim();
    const phone = String(body.phone || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const address = String(body.address || '').trim();

    if (!firstname || !lastname || !phone || !email || !address ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'يرجى إدخال جميع المعلومات بشكل صحيح' }, { status: 400 });
    }

    await ensureSchema();

    const slickResponse = await fetch(`${base}/api/v2/users/invoices`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        amount: 500,
        firstname,
        lastname,
        phone,
        email,
        address,
        url: `${appUrl}/payment/return`,
        note: 'EcomProfit DZ - Lifetime Access',
        items: [{ name: 'EcomProfit DZ Lifetime Access', price: 500, quantity: 1 }],
      }),
      cache: 'no-store',
    });

    const data = await slickResponse.json();
    if (!slickResponse.ok) {
      console.error('SlickPay invoice creation failed:', data);
      return NextResponse.json({ error: 'تعذر إنشاء فاتورة الدفع' }, { status: 502 });
    }

    // SlickPay's documented response puts the payment URL at the root and invoice ID at root or data.
    const paymentUrl = data?.data?.url || data?.url;
    const invoiceId = data?.data?.id || data?.id;
    if (!paymentUrl || !invoiceId) {
      console.error('Unexpected SlickPay response shape:', data);
      return NextResponse.json({ error: 'استجابة غير متوقعة من SlickPay' }, { status: 502 });
    }

    const checkoutToken = randomBytes(32).toString('hex');
    const checkoutTokenHash = hash(checkoutToken);

    client = await pool.connect();
    await client.query('BEGIN');

    const customer = await client.query(
      `INSERT INTO customers (firstname, lastname, phone, email, address)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [firstname, lastname, phone, email, address]
    );

    await client.query(
      `INSERT INTO payment_orders
       (customer_id, invoice_id, amount, status, checkout_token_hash)
       VALUES ($1, $2, 500, 'pending', $3)`,
      [customer.rows[0].id, String(invoiceId), checkoutTokenHash]
    );

    await client.query('COMMIT');

    const response = NextResponse.json({ paymentUrl });
    response.cookies.set('ep_checkout', checkoutToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 30 * 60,
    });
    return response;
  } catch (error) {
    if (client) {
      try { await client.query('ROLLBACK'); } catch {}
    }
    console.error('Payment creation error:', error);
    return NextResponse.json({ error: 'حدث خطأ أثناء إنشاء عملية الدفع' }, { status: 500 });
  } finally {
    client?.release();
  }
}
