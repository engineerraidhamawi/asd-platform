'use client'
import {useState} from 'react'
import {sampleAnswers,samplePrior} from '@/lib/fictionalSession'
import Remote from '@/components/asd/Remote'
import {names,roles,type Role,type State} from '@/lib/remote'
const date='2026-12-01T10:00:00Z'
function example(ar:boolean):State{
 const part=(values:string[])=>({answers:values.map(value=>({value})),submitted:date})
 return {consent:date,patient:part(ar?['بدأت المشي في السنة الثانية','تطلب الماء بالإشارة','ترسم مع أختها','تفضل التنبيه المسبق','ترتاح في الأماكن الهادئة','تساعدها البطاقات المصورة']:['Walked in the second year','Points for water','Draws with her sister','Prefers advance notice','Enjoys quiet spaces','Picture cards help']),
 school:part(ar?['شاركت في الرسم','استخدمت بطاقة','انتظرت قرب الباب','ساعد الجدول المصور']:['Joined art time','Used a card','Waited by the door','Visual timetable helped']),
 student:{supervised:date,submitted:date,answers:structuredClone(sampleAnswers)}}
}
export default function Tour(){
 const [ar,toggle]=useState(true),[role,select]=useState<Role>('doctor'),[state,set]=useState<State>(()=>example(true))
 const t=(a:string,b:string)=>ar?a:b
 return <main dir={ar?'rtl':'ltr'} className="min-h-screen bg-slate-50 text-slate-800 p-4"><div className="mx-auto max-w-3xl">
 <header className="flex items-center justify-between bg-slate-900 rounded-xl p-4 text-white"><img width="112" alt="TAYFA" src="/tayfa-reverse.svg"/><button onClick={()=>{toggle(!ar);set(example(!ar));select('doctor')}}>{t('English · إعادة المثال','العربية · Reset example')}</button></header>
 <a className="block my-3 text-teal-800 font-bold underline" href="/specialist-demo">{t("لوحة الأخصائي التجريبية","Specialist dashboard demo")}</a><a className="block my-3 text-teal-800 font-bold underline" href="/student-demo">{t("تجربة الطالب","Student experience")}</a><a href="/studio" className="block my-3 p-3 bg-teal-700 rounded-xl text-white text-center font-bold">{t('استوديو طيفا · محاكاة التسجيل و١٢ نشاطاً','Tayfa Studio · Recording simulation and 12 activities')}</a><h1 className="text-xl mt-5 font-bold">{t('التقييم عن بُعد · نور (٨ سنوات)','Remote assessment · Nour (8 years)')}</h1>
 <p className="my-3 text-sm">{t('عرض افتراضي بلا حفظ. لا تدخل معلومات حقيقية. جرّب مراجعة المثال أو ابدأ من موافقة ولي الأمر ثم بدّل الأدوار.','Fictional data, no storage. Do not enter real information. Review the example or start with guardian consent and switch roles.')}</p>
 <div className="flex flex-wrap gap-2 mb-3">{roles.map(k=><button key={k} className={'rounded-lg px-4 py-2 '+(role===k?'bg-teal-700 text-white':'bg-white border')} onClick={()=>select(k)}>{names[k][ar?0:1]}</button>)}</div>
 <button className="text-teal-800 underline me-4" onClick={()=>{set({patient:{answers:[]},student:{answers:[]},school:{answers:[]}});select('patient')}}>{t('بدء تجربة جديدة','Start new walkthrough')}</button>
 <button className="text-teal-800 underline" onClick={()=>{set(example(ar));select('doctor')}}>{t('عرض مثال مكتمل','Show completed example')}</button>
 <Remote key={role} role={role} ar={ar} demo={{prior:state.student?.submitted===date?samplePrior:undefined,row:{id:'demo-001',label:t('نور (٨ سنوات)','Nour (8 years)'),revision:0,createdAt:date,state},update:set}}/>
 </div></main>
}