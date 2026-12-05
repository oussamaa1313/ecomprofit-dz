
import { NextRequest, NextResponse } from 'next/server';
import { createHash, randomBytes } from 'crypto';
import type { PoolClient } from 'pg';
import { pool, ensureSchema } from '../../../../lib/db';

export const runtime = 'nodejs';

const hash = (value: string) =>
  createHash('sha256').update(value).digest('hex');

function parseAmount(value: unknown): number | null {
  if (typeof value !== 'string' && typeof value !== 'number') {
    return null;
  }

  const parsed = Number(
    String(value).replace(/,/g, '').replace(/[^0-9.]/g, '')
  );

  return Number.isFinite(parsed) ? parsed : null;
}

export async function POST(req: NextRequest) {
  let client: PoolClient | null = null;
  let transactionStarted = false;

  try {
    const key = process.env.SLICKPAY_PUBLIC_KEY;
    const checkoutToken = req.cookies.get('ep_checkout')?.value;

    const statusBase = (
      process.env.SLICKPAY_STATUS_BASE_URL ||
      'https://api.slick-pay.com'
    ).replace(/\/$/, '');

    if (!key || !checkoutToken || !process.env.DATABASE_URL) {
      return NextResponse.json(
        { verified: false, status: 'missing_checkout' },
        { status: 401 }
      );
    }

    await ensureSchema();

    const checkoutHash = hash(checkoutToken);

    const orderResult = await pool.query(
      `SELECT id, customer_id, invoice_id, amount, status
       FROM payment_orders
       WHERE checkout_token_hash = $1
       LIMIT 1`,
      [checkoutHash]
    );

    if (!orderResult.rowCount) {
      return NextResponse.json(
        { verified: false, status: 'unknown_checkout' },
        { status: 404 }
      );
    }

    const order = orderResult.rows[0];

    // Verify invoice directly with SlickPay
    const slickResponse = await fetch(
      `${statusBase}/api/v2/users/invoices/${encodeURIComponent(order.invoice_id)}`,
      {
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${key}`
        },
        cache: 'no-store'
      }
    );

    const slickData = await slickResponse.json();

    if (!slickResponse.ok) {
      console.error('SlickPay verification failed:', slickData);

      return NextResponse.json(
        { verified: false, status: 'provider_error' },
        { status: 502 }
      );
    }

    const invoice = slickData?.data || slickData;

    const completed =
      Number(slickData?.completed ?? invoice?.completed) === 1 ||
      invoice?.payment_status === 'paid';

    const paidAmount = parseAmount(
      invoice?.amount ?? slickData?.amount
    );

    if (!completed || Number(order.amount) !== 500 || paidAmount !== 500) {
      return NextResponse.json({
        verified: false,
        status: completed ? 'amount_mismatch' : 'pending'
      });
    }

    const accessToken = randomBytes(32).toString('hex');
    const accessHash = hash(accessToken);

    client = await pool.connect();

    await client.query('BEGIN');
    transactionStarted = true;

    const locked = await client.query(
      `SELECT id, customer_id, amount
       FROM payment_orders
       WHERE id = $1
       FOR UPDATE`,
      [order.id]
    );

    if (
      !locked.rowCount ||
      Number(locked.rows[0].amount) !== 500
    ) {
      await client.query('ROLLBACK');
      transactionStarted = false;

      return NextResponse.json(
        { verified: false, status: 'invalid_order' },
        { status: 400 }
      );
    }

    await client.query(
      `UPDATE payment_orders
       SET status = 'paid',
           paid_at = COALESCE(paid_at, NOW())
       WHERE id = $1`,
      [order.id]
    );

    await client.query(
      `INSERT INTO entitlements (customer_id, access_token_hash)
       VALUES ($1, $2)
       ON CONFLICT (customer_id)
       DO UPDATE SET access_token_hash = EXCLUDED.access_token_hash`,
      [order.customer_id, accessHash]
    );

    await client.query('COMMIT');
    transactionStarted = false;

    const response = NextResponse.json({
      verified: true,
      status: 'paid'
    });

    response.cookies.set('ep_access', accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 365 * 10
    });

    response.cookies.set('ep_checkout', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 0
    });

    return response;

  } catch (error) {
    if (client && transactionStarted) {
      try {
        await client.query('ROLLBACK');
      } catch {
        // Ignore rollback errors
      }
    }

    console.error('Payment verification error:', error);

    return NextResponse.json(
      { verified: false, status: 'verification_error' },
      { status: 500 }
    );

  } finally {
    client?.release();
  }
}
