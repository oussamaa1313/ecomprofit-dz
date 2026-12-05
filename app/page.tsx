
'use client';

import { useMemo, useState } from 'react';
import { calculate, Inputs } from '../lib/calculator';

const initial: Inputs = {
  quantity: 200,
  salePrice: 2200,
  wholesalePrice: 280,
  adsCostUsd: 0.7,
  confirmationRate: 0.55,
  deliveryRate: 0.55,
  charges: 400,
  usdRate: 266
};

const fields: {
  key: keyof Inputs;
  label: string;
  step?: string;
  hint?: string;
}[] = [
  { key: 'quantity', label: 'الكمية', step: '1' },
  { key: 'salePrice', label: 'ثمن البيع (دج)' },
  { key: 'wholesalePrice', label: 'ثمن المنتج بالجملة (دج)' },
  { key: 'adsCostUsd', label: 'تكلفة الإعلانات ($)', step: '0.01' },
  {
    key: 'confirmationRate',
    label: 'نسبة تأكيد الطلبيات',
    step: '0.01',
    hint: 'مثال: 0.55 = 55%'
  },
  {
    key: 'deliveryRate',
    label: 'نسبة توصيل الطلبيات',
    step: '0.01',
    hint: 'مثال: 0.55 = 55%'
  },
  { key: 'charges', label: 'المصاريف (دج)' },
  { key: 'usdRate', label: 'سعر صرف الدولار (دج)' }
];

const money = (n: number) =>
  new Intl.NumberFormat('fr-DZ', {
    maximumFractionDigits: 2
  }).format(n) + ' دج';

export default function Home() {
  const [v, setV] = useState(initial);
  const [unlocked, setUnlocked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [customer, setCustomer] = useState({
    firstname: '',
    lastname: '',
    phone: '',
    email: '',
    address: ''
  });

  const result = useMemo(() => calculate(v), [v]);

  const update = (key: keyof Inputs, value: string) =>
    setV(p => ({ ...p, [key]: Number(value) }));

  const updateCustomer = (
    key: keyof typeof customer,
    value: string
  ) => setCustomer(p => ({ ...p, [key]: value }));

  async function handlePayment(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/payment/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(customer)
      });

      const data = await response.json();

      if (!response.ok || !data.paymentUrl) {
        throw new Error(
          data.error || 'تعذر إنشاء فاتورة الدفع'
        );
      }

      if (!data.invoiceId) {
        throw new Error('رقم الفاتورة غير موجود');
      }

      // Save invoice ID before redirecting to SlickPay
      sessionStorage.setItem(
        'ecomprofit_invoice',
        String(data.invoiceId)
      );

      window.location.assign(data.paymentUrl);

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'حدث خطأ، حاول مرة أخرى'
      );

      setLoading(false);
    }
  }

  return (
    <main className="wrap">
      <header>
        <div className="brand">
          <span className="logo">EP</span>
          <div>
            <b>
              EcomProfit <em>DZ</em>
            </b>
            <small>حاسبة أرباح التجارة الإلكترونية</small>
          </div>
        </div>

        <span className="pill">نسخة تجريبية</span>
      </header>

      <section className="hero">
        <div>
          <span className="eyebrow">
            للتجار وأصحاب المتاجر الإلكترونية
          </span>

          <h1>
            اعرف ربحك الحقيقي
            <br />
            <em>قبل ما تزيد تصرف على الإعلانات</em>
          </h1>

          <p>
            أدخل أرقام حملتك واحسب تكلفة الطلبات،
            التوصيل والربح المتوقع في مكان واحد.
          </p>
        </div>

        <div className="heroStat">
          <small>سعر الوصول مدى الحياة</small>
          <strong>
            500 <small>دج</small>
          </strong>
          <span>دفع مرة واحدة فقط</span>
        </div>
      </section>

      <section className="layout">
        <div className="panel">
          <div className="sectionTitle">
            <div>
              <span className="eyebrow">01 / INPUT</span>
              <h2>معلومات الحملة</h2>
            </div>

            <span className="tag">المدخلات</span>
          </div>

          <div className="fields">
            {fields.map(f => (
              <label key={f.key}>
                <span>{f.label}</span>

                <input
                  type="number"
                  step={f.step || 'any'}
                  value={v[f.key]}
                  onChange={e =>
                    update(f.key, e.target.value)
                  }
                />

                {f.hint && <small>{f.hint}</small>}
              </label>
            ))}
          </div>
        </div>

        <div className="panel results">
          <div className="sectionTitle">
            <div>
              <span className="eyebrow">02 / OUTPUT</span>
              <h2>نتائج الحساب</h2>
            </div>

            <span className="live">● مباشر</span>
          </div>

          <div className="mainResult">
            <strong>{money(result.netProfit)}</strong>
          </div>

          <div className="metrics">
            <div>
              <small>عدد الطلبيات المطلوبة</small>
              <b>{result.leadsNeeded.toFixed(2)}</b>
            </div>

            <div>
              <small>الطلبيات الموصلة</small>
              <b>{result.deliveredOrders.toFixed(2)}</b>
            </div>

            <div>
              <small>تكلفة الإعلان لكل طلبية ($)</small>
              <b>
                {result.adsRealCostPerOrderUsd.toFixed(2)} $
              </b>
            </div>

            <div>
              <small>نسبة الربح</small>
              <b>
                {(result.profitRate * 100).toFixed(2)}%
              </b>
            </div>

            <div>
              <small>الربح النهائي المتوقع</small>
              <b>{money(result.expectedFinalProfit)}</b>
            </div>

            <div>
              <small>الربح على الطلبيات الموصلة</small>
              <b>{money(result.deliveredProfit)}</b>
            </div>
          </div>

          <button
            className="pay"
            onClick={() => {
              setError('');
              setUnlocked(true);
            }}
          >
            افتح الحاسبة مدى الحياة – 500 دج
          </button>

          <small className="secure">
            الدفع الآمن عبر SlickPay · CIB
          </small>
        </div>
      </section>

      <footer>
        © 2026 EcomProfit DZ · أداة مساعدة لحساب مؤشرات التجارة الإلكترونية
      </footer>

      {unlocked && (
        <div
          className="modal"
          onClick={() => !loading && setUnlocked(false)}
        >
          <div
            className="modalCard"
            onClick={e => e.stopPropagation()}
          >
            <button
              className="close"
              type="button"
              onClick={() => setUnlocked(false)}
              disabled={loading}
            >
              ×
            </button>

            <h3>فتح الوصول مدى الحياة</h3>

            <p>
              أدخل معلوماتك لإتمام الدفع عبر SlickPay.
            </p>

            <div className="paymentNotice">
              <strong>500 دج</strong>
              <br />
              دفع مرة واحدة فقط · وصول مدى الحياة
            </div>

            <form onSubmit={handlePayment}>
              <label>
                الاسم
                <input
                  required
                  value={customer.firstname}
                  onChange={e =>
                    updateCustomer('firstname', e.target.value)
                  }
                  placeholder="الاسم"
                />
              </label>

              <label>
                اللقب
                <input
                  required
                  value={customer.lastname}
                  onChange={e =>
                    updateCustomer('lastname', e.target.value)
                  }
                  placeholder="اللقب"
                />
              </label>

              <label>
                رقم الهاتف
                <input
                  required
                  type="tel"
                  value={customer.phone}
                  onChange={e =>
                    updateCustomer('phone', e.target.value)
                  }
                  placeholder="05xxxxxxxx"
                />
              </label>

              <label>
                البريد الإلكتروني
                <input
                  required
                  type="email"
                  value={customer.email}
                  onChange={e =>
                    updateCustomer('email', e.target.value)
                  }
                  placeholder="example@email.com"
                />
              </label>

              <label>
                العنوان
                <input
                  required
                  value={customer.address}
                  onChange={e =>
                    updateCustomer('address', e.target.value)
                  }
                  placeholder="الولاية والبلدية والعنوان"
                />
              </label>

              {error && (
                <p role="alert" style={{ color: '#dc2626' }}>
                  {error}
                </p>
              )}

              <button
                className="pay"
                type="submit"
                disabled={loading}
              >
                {loading
                  ? 'جاري إنشاء الفاتورة...'
                  : 'الدفع الآن – 500 دج'}
              </button>

              <small className="secure">
                ستنتقل إلى صفحة SlickPay الآمنة لإتمام الدفع.
              </small>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
