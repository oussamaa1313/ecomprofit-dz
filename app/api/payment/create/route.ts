
import { NextResponse } from 'next/server';
import { pool, ensureSchema } from '../../../../lib/db';
import type { PoolClient } from 'pg';
import { randomBytes, createHash } from 'crypto';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  let client: PoolClient | null = null;
  let transactionStarted = false;

  try {
    const key = process.env.SLICKPAY_PUBLIC_KEY;
    const appUrl = process.env.APP_URL;
    const base =
      process.env.SLICKPAY_BASE_URL ||
      'https://prodapi.slick-pay.com';

    if (!key || !appUrl || !process.env.DATABASE_URL) {
      return NextResponse.json(
        { error: 'Payment service is not configured' },
        { status: 503 }
      );
    }

    const body = await req.json();

    const firstname = String(body.firstname || '').trim();
    const lastname = String(body.lastname || '').trim();
    const phone = String(body.phone || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const address = String(body.address || '').trim();

    if (
      !firstname ||
      !lastname ||
      !phone ||
      !email ||
      !address ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return NextResponse.json(
        { error: 'يرجى إدخال جميع المعلومات بشكل صحيح' },
        { status: 400 }
      );
    }

    await ensureSchema();

    // Create SlickPay invoice
    const slickResponse = await fetch(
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
          url: `${appUrl}/payment/return`,
          note: 'EcomProfit DZ - Lifetime Access',
          items: [
            {
              name: 'EcomProfit DZ Lifetime Access',
              price: 500,
              quantity: 1
            }
          ]
        }),
        cache: 'no-store'
      }
    );

    const data = await slickResponse.json();

    if (!slickResponse.ok) {
      console.error('SlickPay error:', data);

      return NextResponse.json(
        { error: 'تعذر إنشاء فاتورة الدفع' },
        { status: 502 }
      );
    }

    const paymentUrl = data?.data?.url || data?.url;
    const invoiceId = data?.data?.id || data?.id;

    if (!paymentUrl || !invoiceId) {
      console.error('Unexpected SlickPay response:', data);

      return NextResponse.json(
        { error: 'استجابة غير متوقعة من SlickPay' },
        { status: 502 }
      );
    }

    // Generate a private checkout token
    const checkoutToken = randomBytes(32).toString('hex');

    const checkoutTokenHash = createHash('sha256')
      .update(checkoutToken)
      .digest('hex');

    // Save customer and pending order
    client = await pool.connect();

    await client.query('BEGIN');
    transactionStarted = true;

    const customerResult = await client.query(
      `INSERT INTO customers
       (firstname, lastname, phone, email, address)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [firstname, lastname, phone, email, address]
    );

    await client.query(
      `INSERT INTO payment_orders
       (customer_id, invoice_id, amount, status, checkout_token_hash)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        customerResult.rows[0].id,
        String(invoiceId),
        500,
        'pending',
        checkoutTokenHash
      ]
    );

    await client.query('COMMIT');
    transactionStarted = false;

    return NextResponse.json({
      paymentUrl,
      invoiceId: String(invoiceId),
      checkoutToken
    });

  } catch (error) {
    if (client && transactionStarted) {
      try {
        await client.query('ROLLBACK');
      } catch {
        // Ignore rollback errors
      }
    }

    console.error('Payment creation error:', error);

    return NextResponse.json(
      { error: 'حدث خطأ أثناء إنشاء عملية الدفع' },
      { status: 500 }
    );

  } finally {
    client?.release();
  }
}
