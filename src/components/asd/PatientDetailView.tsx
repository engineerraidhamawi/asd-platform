'use client'
import {useEffect,useState} from 'react'
import {useLanguage} from '@/hooks/useLanguage'
import {useAppStore} from '@/store/useAppStore'
import {STEPS} from '@/lib/questions'
import {summarize} from '@/lib/intake'
import Remote from '@/components/asd/Remote'
import {CareWorkspace} from './CareWorkspace'
import {ResultsView} from './ResultsView'

type Patient = {id:string,name:string,age:number,gender:string,notes:string,sessions:{id:string,status:string,createdAt:string}[]}
async function request(url:string,init?:RequestInit){
  const r = await fetch(url,init)
  if (!r.ok) throw Error()
  return r.json()
}
export function PatientDetailView(){
  const {privacy,selectedPatientId,navigate,startSession} = useAppStore()
  const {lang,dir} = useLanguage()
  const [patient,setPatient] = useState<Patient>()
  const [answers,setAnswers] = useState<Record<string,number>>()
  const [error,setError] = useState(false)
  const [busy,setBusy] = useState(false)
  const [compare,setCompare]=useState<{before:Record<string,number>,after:Record<string,number>,dates:string[]}>()
  const ar = lang==='ar'
  useEffect(()=>{
    let active = true
    request('/api/patients/'+selectedPatientId).then(p=>{if(active)setPatient(p)}).catch(()=>{if(active)setError(true)})
    return ()=>{active=false}
  },[selectedPatientId])
  async function compareLatest(){
    if(!patient)return
    setBusy(true);setError(false);setAnswers(undefined)
    try{
      const sets:{answers:Record<string,number>,date:string}[]=[]
      for(const s of patient.sessions.filter(s=>s.status==='completed').slice(0,10)){
        const rows=await request('/api/assessments?sessionId='+s.id)
        for(const row of rows){
          let d
          try{d=JSON.parse(row.rawData)}catch{continue}
          if(d?.summary?.version==='intake-v1'&&summarize(d.answers)){
            sets.push({answers:d.answers,date:new Date(row.createdAt).toLocaleString(lang)})
            break
          }
        }
        if(sets.length===2)break
      }
      if(sets.length<2)throw Error()
      setCompare({before:sets[1].answers,after:sets[0].answers,dates:[sets[1].date,sets[0].date]})
    }catch{setError(true)}finally{setBusy(false)}
  }
  async function open(id?:string){
    if (!patient || busy) return
    setCompare(undefined);setBusy(true); setError(false); setAnswers(undefined)
    try {
      if (id) {
        const rows = await request('/api/assessments?sessionId='+id)
        const data = JSON.parse(rows[0].rawData)
        if (data.summary?.version!=='intake-v1') throw Error()
        setAnswers(data.answers)
      } else {
        const session = await request('/api/sessions',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({patientId:patient.id})})
        startSession(session.id,patient.id,patient.name,patient.age,patient.gender)
      }
    } catch {setError(true)} finally {setBusy(false)}
  }
  if(!patient)return <button onClick={()=>navigate('patients')}>{error?(ar?'تعذر تحميل الملف · العودة':'Record unavailable · Back'):'…'}</button>
  return <>{useAppStore.getState().user?.role==='doctor'&&<Remote role="doctor" patientId={patient.id} ar={ar} mask={privacy}/>}<CareWorkspace key={patient.id} child={patient} start={()=>open()} busy={busy}><div dir={dir} className="space-y-3">
    {error && <p role="alert">{ar?'تعذر فتح الجلسة أو لا يوجد ملخص متوافق':'Session unavailable or no compatible summary'}</p>}
    {patient && <>
      {patient.sessions.filter(s=>s.status==='completed').length>=2&&<button className="mx-3 text-teal-700" disabled={busy} onClick={compareLatest}>{ar?'مقارنة آخر استبيانين متوافقين':'Compare latest compatible responses'}</button>}
      {compare&&<section className="c-panel">
        <h2>{ar?'التغير في الإجابات':'Response changes'}</h2>
        <p>{compare.dates.join(' / ')}</p>
        <p>{Object.keys(compare.before).filter(k=>compare.before[k]!==compare.after[k]).length} / 40 {ar?'إجابات مختلفة':'answers changed'}</p>
        {STEPS.map(s=>s.questions.map((q,i)=>{
          const key=s.key+'_'+i,b=compare.before[key],a=compare.after[key]
          return b===a?null:<div className="border-t py-2" key={key}>{q[lang]} <strong>{s.scaleLabels[s.scaleValues.indexOf(b)][lang]} {ar?'←':'→'} {s.scaleLabels[s.scaleValues.indexOf(a)][lang]}</strong></div>
        }))}
      </section>}
      {answers && <ResultsView answers={answers}/>}
      {patient.sessions.map(s=><div className="flex justify-between rounded-xl border p-4" key={s.id}>
        {new Date(s.createdAt).toLocaleString(lang)}
        {s.status==='completed'?<button disabled={busy} onClick={()=>open(s.id)}>{ar?'عرض الإجابات':'Review responses'}</button>:<button disabled={busy} onClick={async()=>{
          if(s.status!=='pending'){
            try{await request('/api/assessments?draft=1&sessionId='+s.id)}catch{setError(true);return}
          }
          startSession(s.id,patient.id,patient.name,patient.age,patient.gender)
          if(s.status!=='pending')navigate('assess-questionnaire')
        }}>{s.status==='pending'?(ar?'مراجعة الموافقة':'Review consent'):(ar?'متابعة':'Continue')}</button>}
      </div>)}
    </>}
  </div></CareWorkspace></>
}
