'use client'
import {useEffect,useState} from 'react'
import {sampleAnswers} from '@/lib/fictionalSession'
import {type Row,riyadhDay,edition} from '@/lib/remote'
import Remote from '@/components/asd/Remote'
const names=[['نور','Nour'],['سامي','Sami'],['ريم','Reem'],['ليان','Layan'],['عمر','Omar'],['هند','Hind'],['زياد','Ziad']]
function samples():Row[]{
 const at=(d:number)=>new Date(Date.now()+d*86400000).toISOString()
 return names.map((_,k)=>{
 const date=at(-30),offset=[-3,0,4,9][k]
 const row:Row={id:'TY-'+(101+k),label:'',createdAt:date,revision:0,state:{consent:date,patient:{answers:[],submitted:date},student:{submitted:date,supervised:date,answers:structuredClone(sampleAnswers)}}}
 if(k<4){
  const values=[[2,3,4],[3,4,3],[2,4,5],[]][k]
  row.state.report={notes:'مثال تدريبي · Example review',plan:'متابعة أسبوعية · Weekly check',date}
  row.state.goals=[{title:['طلب الماء · Request water','مطابقة الصور · Match pictures','اتباع التعليمات · Follow instructions','التسلسل · Patterns'][k],exercise:[4,0,1,3][k],weekly:3,trials:5,baseline:1,target:4,due:riyadhDay(at(offset)),shared:false,closed:false,created:date,reviews:values.map((value,j)=>({value,at:at(-25+j*7),note:'متابعة تجريبية · Sample check',next:riyadhDay(at(j===values.length-1?offset:-18+j*7))}))}]
 }else if(k===5)row.state.draft={notes:'مسودة · Draft',plan:'متابعة · Follow-up',date}
 else if(k===6)row.state={patient:{answers:[]}}
 if(k<3){
  row.state.release={date:at(-4),summary:'ملخص افتراضي · Example summary',activities:[]}
  row.state.history=[{kind:'published',at:at(-4)}]
  if(k>0){row.state.opened=at(-3);row.state.history.push({kind:'opened',at:at(-3)})}
  if(k===2){row.state.ack=at(-2);row.state.history.push({kind:'acknowledged',at:at(-2)})}
  if(k===1)row.appointments=[new Date(Date.now()+36000000).toISOString()]
 }
 if(row.state.report){
  row.state.editions=[edition(row.state,'clinical',at(-1))]
  if(row.state.release){const family=edition(row.state,'family',row.state.release.date);row.state.editions.push(family);row.state.familyEdition=family.id}
 }
 return row
 })
}
export default function SpecialistDemo(){
 const [ar,toggle]=useState(true),[mask,hide]=useState(false),[rows,set]=useState<Row[]>([])
 useEffect(()=>set(samples()),[])
 const t=(a:string,b:string)=>ar?a:b
 return <main className="min-h-screen bg-slate-50 text-slate-800 p-3 md:p-6" dir={ar?'rtl':'ltr'}><div className="max-w-6xl mx-auto">
 <header className="flex items-center flex-wrap gap-4 bg-slate-900 rounded-xl text-white p-4"><img width="112" alt="TAYFA" src="/tayfa-reverse.svg"/><h1 className="font-bold text-lg grow">{t('لوحة الأخصائي','Specialist dashboard')}</h1>
 <button onClick={()=>hide(!mask)}>{mask?t('إظهار الأسماء','Show names'):t('إخفاء الأسماء','Hide names')}</button>
 <button onClick={()=>toggle(!ar)}>{ar?'English':'العربية'}</button></header>
 <p className="text-sm my-3">{t('بيانات افتراضية فقط. تُمسح التعديلات عند تحديث الصفحة.','Fictional records only. Refresh to reset changes.')}</p>
 {!!rows.length&&<Remote role="doctor" board ar={ar} mask={mask} samples={{rows:rows.map((r,j)=>({...r,label:names[j][ar?0:1]})),update:(id,state)=>set(old=>old.map(r=>r.id===id?{...r,state}:r))}}/>}
 <a className="text-teal-800 underline me-5" href="/intelligence-demo">{t("لوحة التحليل السريري","Clinical intelligence")}</a><a className="text-teal-800 underline" href="/remote-demo">{t('تجربة التقييم عن بُعد','Remote assessment tour')}</a>
 </div></main>
}