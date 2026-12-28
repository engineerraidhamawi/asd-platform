'use client'
import {useLanguage} from '@/hooks/useLanguage'
import {useAppStore} from '@/store/useAppStore'
import {summarize} from '@/lib/intake'
import {STEPS} from '@/lib/questions'

export function ResultsView({demo=false,answers}:{demo?:boolean,answers?:Record<string,number>}) {
  const {lang,dir} = useLanguage()
  const {questionnaireData,reset} = useAppStore()
  const data = answers ?? questionnaireData
  const summary = summarize(data)
  if (!summary) return <p>{lang==='ar'?'لا توجد إجابات مكتملة':'No complete responses'}</p>
  return <section dir={dir} className="mx-auto max-w-3xl space-y-5 rounded-2xl border p-6">
    <img className="tayfa-badge" width="110" src="/tayfa-logo.svg" alt="طيفا TAYFA"/><h1 className="text-xl font-bold">{lang==='ar'?'ملخص الإجابات':'Response summary'} · 40/40</h1>
    <p>{lang==='ar'?'للمراجعة فقط. لا يُقدّم الاستبيان تشخيصاً أو درجة خطورة.':'For review only. No diagnosis or risk score is assigned.'}</p>
    <div className="rounded-xl bg-teal-50 p-3 text-sm text-teal-900">
      <strong>{lang==='ar'?'موجز للمراجعة':'Review brief'}</strong>
      {summary.sections.map(({part,frequencies,count},i)=>{
        const s=STEPS[i]
        const v=s.scaleValues.filter(v=>frequencies[v]===Math.max(...Object.values(frequencies)))
        return <p key={part}>{lang==='ar'?'القسم':'Section'} {i+1} · {lang==='ar'?'الأكثر تكراراً':'Most frequent'} {v.map(x=>s.scaleLabels[s.scaleValues.indexOf(x)][lang]).join(' / ')} ({frequencies[v[0]]}/{count})</p>
      })}
    </div>
    {summary.sections.map(({part,count,frequencies},i)=>{
      const step = STEPS[i]
      return <details key={part} className="rounded-xl border p-4">
        <summary className="cursor-pointer font-semibold">{lang==='ar'?'القسم':'Section'} {i+1} · {count}/{count}</summary>
        <p className="my-3 text-teal-700">{step.scaleValues.map((v,j)=>step.scaleLabels[j][lang]+' '+(frequencies[v]??0)).join(' · ')}</p>
        {step.questions.map((q,j)=><div key={j} className="flex justify-between gap-4 border-t py-2">
          <span>{q[lang]}</span><strong>{step.scaleLabels[step.scaleValues.indexOf(data[part+'_'+j])][lang]}</strong>
        </div>)}
      </details>
    })}
    {!answers && <button className="rounded-xl bg-teal-700 px-5 py-3 text-white" onClick={()=>demo?location.reload():reset()}>{lang==='ar'?'إنهاء':'Finish'}</button>}
  </section>
}
