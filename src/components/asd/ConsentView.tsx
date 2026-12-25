'use client';
import { apiFetch } from "@/lib/api";

import { useAppStore } from '@/store/useAppStore';
import { useLanguage } from '@/hooks/useLanguage';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Shield, Lock, Eye, Trash2, Server, CheckCircle2 } from 'lucide-react';
import { useState } from 'react';

export function ConsentView({demo=false}:{demo?:boolean}) {
  const { navigate, sessionId, privacy, patientName } = useAppStore();
  const { lang, t, dir } = useLanguage();
  const [agreed, setAgreed] = useState([false, false, false, false, false]);
  const [submitting, setSubmitting] = useState(false);

  const [failed,setFailed] = useState(false)
  const allAgreed = agreed.every(Boolean);

  const handleConsent = async () => {
    if (!allAgreed || !sessionId) return;
    setSubmitting(true);
    try {
      if (!demo) {
        const res = await apiFetch('/api/sessions',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({sessionId,agreed,autosave:true})})
        if (!res.ok) throw Error()
      }
      navigate('assess-questionnaire')
    } catch {setFailed(true);setSubmitting(false)}
  }

  const PRINCIPLES = [
    {icon:Lock,title_ar:'التفويض',title_en:'Authority',desc_ar:'لدي صلاحية تقديم هذه المعلومات.',desc_en:'I am authorized to provide these observations.'},
    {icon:Eye,title_ar:'الهدف',title_en:'Purpose',desc_ar:'هذا الاستبيان لجمع الملاحظات فقط ولا يقدم تشخيصاً.',desc_en:'This form collects observations only. It provides no diagnosis.'},
    {icon:Server,title_ar:'التخزين',title_en:'Storage',desc_ar:'تُحفظ الإجابات تلقائياً على الخادم كمسودة قبل الإرسال، وتبقى عند التوقف. لا حفظ في العرض التجريبي.',desc_en:'Outside the demo, answers are automatically saved on the server as a draft and retained if you stop before submission.'},
    {icon:Shield,title_ar:'المراجعة',title_en:'Review',desc_ar:'يمكن للمختص المسؤول ومدير النظام مراجعة الإجابات.',desc_en:'The responsible clinician and administrator can review submitted answers.'},
    {icon:Trash2,title_ar:'المشاركة',title_en:'Participation',desc_ar:'أشارك طوعاً ويمكنني التوقف قبل الإرسال.',desc_en:'I participate voluntarily and may stop before submitting.'}
  ]

  return (
    <div className='max-w-3xl mx-auto space-y-6' dir={dir}>
      {failed && <p role="alert">{lang==='ar'?'تعذر تسجيل الموافقة':'Consent could not be confirmed'}</p>}
      <div className='text-center space-y-2'>
        <div className='w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center mx-auto'>
          <Shield className='w-6 h-6 text-emerald-600' />
        </div>
        <h1 className='text-2xl font-bold text-gray-900'>
          {lang === 'ar' ? 'الموافقة والأخلاقيات' : 'Consent & Ethics'}
        </h1>
        <p className='text-gray-500 text-sm'>
          {lang === 'ar'
            ? `قبل بدء تقييم ${privacy?'':patientName}، يرجى الاطلاع على سياسة الخصوصية والموافقة`
            : `Before assessing ${privacy?'':patientName}, please review the privacy policy and consent`
          }
        </p>
      </div>

      {/* Principles */}
      <div className='space-y-3'>
        {PRINCIPLES.map((p, i) => (
          <Card key={i} className='hover:shadow-sm transition-shadow'>
            <CardContent className='p-4 flex gap-4 items-start'>
              <div className='w-10 h-10 rounded-lg bg-emerald-50 flex items-center justify-center flex-shrink-0'>
                <p.icon className='w-5 h-5 text-emerald-600' />
              </div>
              <div className='flex-1'>
                <h3 className='text-sm font-semibold text-gray-900'>
                  {lang === 'ar' ? p.title_ar : p.title_en}
                </h3>
                <p className='text-xs text-gray-500 mt-1 leading-relaxed'>
                  {lang === 'ar' ? p.desc_ar : p.desc_en}
                </p>
              </div>
              <button
                onClick={() => { const n = [...agreed]; n[i] = !n[i]; setAgreed(n); }}
                className={`w-6 h-6 rounded-md border-2 flex items-center justify-center flex-shrink-0 transition-colors ${
                  agreed[i] ? 'bg-emerald-600 border-emerald-600' : 'border-gray-300'
                }`}
              >
                {agreed[i] && <CheckCircle2 className='w-4 h-4 text-white' />}
              </button>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Actions */}
      <div className='flex gap-3 justify-center pt-4'>
        <Button
          onClick={handleConsent}
          disabled={!allAgreed || submitting}
          className='bg-emerald-600 hover:bg-emerald-700 gap-2 min-w-[160px]'
        >
          {submitting
            ? (lang === 'ar' ? 'جاري الموافقة...' : 'Consenting...')
            : (lang === 'ar' ? 'الموافقة وبدء التقييم' : 'Consent & Start Assessment')
          }
        </Button>
        <Button variant='outline' onClick={() => navigate('dashboard')}>
          {t('cancel')}
        </Button>
      </div>
    </div>
  );
}