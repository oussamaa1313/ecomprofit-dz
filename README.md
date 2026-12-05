# EcomProfit DZ

Next.js 15 application for an Algerian e-commerce profit calculator. The calculator formulas in `lib/calculator.ts` are preserved from the supplied workbook.

## Environment variables (Railway)

- `DATABASE_URL` — Railway PostgreSQL connection string.
- `APP_URL` — full public website URL, e.g. `https://your-domain.com` (no trailing slash).
- `SLICKPAY_PUBLIC_KEY` — private server-side SlickPay API key. Never expose it in browser code.
- `SLICKPAY_BASE_URL` — `https://prodapi.slick-pay.com` for production.
- `SLICKPAY_STATUS_BASE_URL` — `https://api.slick-pay.com` for invoice status checks.

The application creates its database tables automatically when the payment/access APIs are first used.

## Payment and access flow

1. Visitor sees the offer and locked calculator.
2. Visitor enters contact details and requests a 500 DZD SlickPay invoice.
3. The server stores the customer, invoice ID, and a hash of a random short-lived checkout token.
4. SlickPay redirects to `/payment/return`.
5. The server looks up the invoice using the HttpOnly checkout cookie, verifies the invoice directly with SlickPay, checks its paid status and amount, and only then creates a lifetime entitlement.
6. The server sets an HttpOnly access cookie. The database entitlement is retained; the cookie lasts 10 years on that browser.

## Important production notes

- Never grant access based only on a return URL or browser-supplied invoice ID.
- Test using SlickPay sandbox credentials before accepting real payments. Then use the live key and production base URLs only after confirming the merchant account is authorized.
- The access cookie persists on the same browser/device. If a customer clears cookies or changes device/browser, this version does not yet include email magic-link recovery; the entitlement remains in PostgreSQL but needs a support/recovery flow to restore access.
- Confirm the SlickPay invoice response and amount format on a test invoice before launching. Provider documentation may evolve.
