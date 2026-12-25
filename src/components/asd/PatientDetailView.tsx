'use client'
import {useEffect,useState} from 'react'
import {useLanguage} from '@/hooks/useLanguage'
import {useAppStore} from '@/store/useAppStore'
import {ResultsView} from './ResultsView'

type Patient = {id:string,name:string,age:number,gender:string,notes:string,sessions:{id:string,status:string,createdAt:string}[]}
async function request(url:string,init?:RequestInit){
  const r = await fetch(url,init)
  if (!r.ok) throw Error()
  return r.json()
}
export function PatientDetailView(){
  const {selectedPatientId,navigate,startSession} = useAppStore()
  const {lang,dir} = useLanguage()
  const [patient,setPatient] = useState<Patient>()
  const [answers,setAnswers] = useState<Record<string,number>>()
  const [error,setError] = useState(false)
  const [busy,setBusy] = useState(false)
  const ar = lang==='ar'
  useEffect(()=>{
    let active = true
    request('/api/patients/'+selectedPatientId).then(p=>{if(active)setPatient(p)}).catch(()=>{if(active)setError(true)})
    return ()=>{active=false}
  },[selectedPatientId])
  async function open(id?:string){
    if (!patient || busy) return
    setBusy(true); setError(false); setAnswers(undefined)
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
  return <section dir={dir} className="mx-auto max-w-3xl space-y-5">
    <button onClick={()=>navigate('patients')}>{ar?'المرضى':'Patients'}</button>
    {error && <p role="alert">{ar?'تعذر فتح الجلسة أو لا يوجد ملخص متوافق':'Session unavailable or no compatible summary'}</p>}
    {patient && <>
      <h1 className="text-2xl font-bold">{patient.name} · {patient.age}</h1>
      <p>{patient.notes}</p>
      <button className="rounded-lg bg-teal-700 px-4 py-2 text-white" disabled={busy} onClick={()=>open()}>{ar?'استبيان جديد':'New questionnaire'}</button>
      {answers && <ResultsView answers={answers}/>}
      {patient.sessions.map(s=><div className="flex justify-between rounded-xl border p-4" key={s.id}>
        {new Date(s.createdAt).toLocaleString(lang)}
        {s.status==='completed'?<button disabled={busy} onClick={()=>open(s.id)}>{ar?'عرض الإجابات':'Review responses'}</button>:<span>{ar?'غير مكتمل':'Incomplete'}</span>}
      </div>)}
    </>}
  </section>
}
