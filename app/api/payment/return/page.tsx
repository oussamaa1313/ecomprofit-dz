
'use client';

import { useEffect, useState } from 'react';

export default function PaymentReturn() {
  const [status, setStatus] = useState('checking');

  useEffect(() => {
    async function verifyPayment() {
      const invoiceId = sessionStorage.getItem('ecomprofit_invoice');

      if (!invoiceId) {
        setStatus('missing');
        return;
      }

      try {
        const response = await fetch('/api/payment/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ invoiceId })
        });

        const data = await response.json();

        if (response.ok && data.verified) {
          setStatus('success');
        } else if (response.ok) {
          setStatus('pending');
        } else {
          setStatus('error');
        }
      } catch {
        setStatus('error');
      }
    }

    verifyPayment();
  }, []);

  return (
    <main className="wrap" style={{ paddingTop: 80, textAlign: 'center' }}>
      <div className="panel" style={{ maxWidth: 550, margin: 'auto' }}>
        {status === 'checking' && (
          <>
            <h1>جاري التحقق من الدفع...</h1>
            <p>يرجى الانتظار، نتأكد من حالة العملية مع SlickPay.</p>
          </>
        )}

        {status === 'success' && (
          <>
            <h1>تم تأكيد الدفع بنجاح 🎉</h1>
            <p>شكراً لشرائك EcomProfit DZ.</p>
            <p>سيتم تفعيل الوصول بعد إتمام التحقق من الخادم.</p>
          </>
        )}

        {status === 'pending' && (
          <>
            <h1>الدفع قيد المعالجة</h1>
            <p>لم يصلنا تأكيد الدفع بعد. حاول التحقق لاحقاً.</p>
          </>
        )}

        {(status === 'error' || status === 'missing') && (
          <>
            <h1>تعذر التحقق من الدفع</h1>
            <p>لم نتمكن من تأكيد العملية. تواصل مع الدعم إذا تم خصم المبلغ.</p>
          </>
        )}

        <a href="/" style={{ display: 'inline-block', marginTop: 20 }}>
          العودة إلى الصفحة الرئيسية
        </a>
      </div>
    </main>
  );
}
