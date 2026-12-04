# EcomProfit DZ — starter project

Arabic RTL Next.js starter for an e-commerce profit calculator. Calculation formulas are transcribed from the supplied Excel workbook, sheet `1`.

## Run locally

1. Install Node.js 20+.
2. `npm install`
3. Copy `.env.example` to `.env.local` and fill sandbox credentials.
4. `npm run dev`

## Excel formula mapping

- `F6 = (D4 * D6) / E4`
- `F8 = F6 / F4`
- `H4 = F8 / D6`
- `K4 = J7 / B4`
- `H7 = A4 + (A4-A4*E4) + (A4-A4*E4*F4)`
- `I7 = A4 * F4 * E4`
- `J7 = B4-C4-F8-C6`
- `H10 = J7*A4`
- `I10 = J7*I7`

**Removed from the web interface:** the unused `E6` input, the `C11` break-even display, the `D1/D11` minimum-profit display, their displayed values (`0` and `10`), and the yellow explanatory notice. These items are not part of the calculator inputs or active calculation formulas.

## Payment integration status

The payment API routes are a starter only. SlickPay invoice creation is wired to the documented invoice endpoint shape, but payment verification, authenticated customer identity, PostgreSQL order persistence, amount/ownership validation, and idempotent lifetime-access granting must be completed before production. Never grant access based only on the browser return URL.

Use SlickPay sandbox credentials for testing. Production requires the merchant/API access enabled by SlickPay and the relevant bank/card-network authorization.
