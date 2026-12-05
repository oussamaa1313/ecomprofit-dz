'use client';

import { useEffect, useState } from 'react';

export default function PaymentReturn() {
  const [status, setStatus] = useState<'checking' | 'success' | 'pending' | 'error'>('checking');

  useEffect(() => {
    let active = true;
    fetch('/api/payment/verify', {
      method: 'POST',
      cache: 'no-store',
    })
      .then(async (response) => {
        const data = await response.json();
        if (!active) return;
        if (response.ok && data.verified) setStatus('success');
        else if (response.ok && data.status === 'pending') setStatus('pending');
        else setStatus('error');
      })
      .catch(() => {
        if (active) setStatus('error');
      });

    return () => { active = false; };
  }, []);

  return (
    <main className="wrap" style={{ paddingTop: 80, textAlign: 'center' }}>
      <div className="panel" style={{ maxWidth: 550, margin: 'auto' }}>
        {status === 'checking' && <><h1>جاري التحقق من الدفع...</h1><p>نتأكد من حالة العملية مباشرة مع SlickPay.</p></>}
        {status === 'success' && <><h1>تم تأكيد الدفع بنجاح 🎉</h1><p>تم تفعيل الوصول مدى الحياة على هذا المتصفح.</p><a className="returnLink" href="/">ادخل إلى الحاسبة</a></>}
        {status === 'pending' && <><h1>الدفع قيد المعالجة</h1><p>لم يصلنا تأكيد الدفع بعد. انتظر قليلاً ثم أعد المحاولة.</p><button className="pay" onClick={() => window.location.reload()}>إعادة التحقق</button></>}
        {status === 'error' && <><h1>تعذر تأكيد الدفع</h1><p>لم نتمكن من تأكيد العملية. إذا تم خصم المبلغ، احتفظ بإيصال الدفع وتواصل مع الدعم.</p><a href="/">العودة إلى الصفحة الرئيسية</a></>}
      </div>
    </main>
  );
}
