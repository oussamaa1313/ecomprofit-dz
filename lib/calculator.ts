// Transcribed from the user's Excel sheet (sheet "1"). Keep formulas unchanged.
export type Inputs = {
  quantity: number; salePrice: number; wholesalePrice: number;
  adsCostUsd: number; confirmationRate: number; deliveryRate: number;
  charges: number; usdRate: number;
};
const safe = (n: number) => Number.isFinite(n) ? n : 0;
export function calculate(i: Inputs) {
  const f6 = safe((i.adsCostUsd * i.usdRate) / i.confirmationRate); // Excel F6
  const f8 = safe(f6 / i.deliveryRate); // Excel F8
  const h4 = safe(f8 / i.usdRate); // Excel H4
  const h7 = i.quantity + (i.quantity-i.quantity*i.confirmationRate) + (i.quantity-i.quantity*i.confirmationRate*i.deliveryRate);
  const i7 = i.quantity * i.deliveryRate * i.confirmationRate;
  const j7 = i.salePrice-i.wholesalePrice-f8-i.charges;
  return {
    adsRealCostPerOrderUsd: h4,
    profitRate: safe(j7/i.salePrice), leadsNeeded: h7,
    deliveredOrders: i7, netProfit: j7,
    expectedFinalProfit: j7*i.quantity, deliveredProfit: j7*i7,
    excelF6: f6, excelF8: f8
  };
}
