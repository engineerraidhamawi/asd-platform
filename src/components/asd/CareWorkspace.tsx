'use client'
import {useEffect,useState,type ReactNode,type FormEvent} from 'react'
import {Activity,BookOpen,CalendarDays,CheckCircle2,ClipboardList,FileText,Heart,MessageCircle,Plus,Printer,Star,RefreshCw,UserRound,Sun,ArrowLeft,ArrowRight} from 'lucide-react'
import {useLanguage} from '@/hooks/useLanguage'
import {useAppStore} from '@/store/useAppStore'
import './care.css'

type Entry={id:string,kind:string,body:string,level:string,category:string,ref:string,day:string,createdAt:string,source:string}
type Child={notes?:string|null,id:string,name:string,age:number,sessions:{id:string,status:string,createdAt:string}[]}
const now=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Riyadh'})
const domains=['communication','social','daily','motor']
const options=['assisted','practice','independent']
export function CareWorkspace({child,children,start,busy}:{child:Child,children:ReactNode,start:()=>void,busy:boolean}){
  const {lang,dir}=useLanguage()
  const {user,privacy,navigate}=useAppStore()
  const doctor=user?.role==='doctor'
  const t=(ar:string,en:string)=>lang==='ar'?ar:en
  const names:Record<string,string>={
    publication:t('تقرير معتمد للأسرة','Approved family report'),overview:doctor?t('نظرة عامة','Overview'):t('طفلي','My child'),passport:t('جواز النمو','Developmental passport'),
    assessments:t('التقييمات','Assessments'),plan:t('خطة المتابعة','Care plan'),note:t('ملاحظة سريرية خاصة','Private clinical note'),
    observation:t('ملاحظة الأسرة','Family observation'),priority:t('أولوية الأسرة','Family priority'),strength:t('نقطة قوة','Strength'),
    message:t('الرسائل','Messages'),goal:t('هدف','Goal'),activity:t('الأنشطة','Activities'),appointment:t('المواعيد','Appointments'),
    achievement:t('إنجاز','Achievement'),skill:t('مهارة','Skill'),notes:t('الملاحظات','Notes'),done:t('تم النشاط','Activity completed'),
    cancel:t('إلغاء','Cancel'),communication:t('التواصل','Communication'),social:t('التفاعل الاجتماعي','Social interaction'),
    daily:t('الاستقلالية','Daily living'),motor:t('المهارات الحركية','Motor skills'),sleep:t('النوم','Sleep'),play:t('اللعب','Play'),
    other:t('أخرى','Other'),assisted:t('بمساعدة','With help'),practice:t('قيد التدريب','Practising'),independent:t('مستقل','Independent'),
    planned:t('مخطط','Planned'),achieved:t('تحقق','Achieved'),report:t('تقرير المتابعة','Progress report')
  }
  const [tab,setTab]=useState('overview')
  const [items,setItems]=useState<Entry[]>([])
  const [connected,setConnected]=useState(false)
  const [status,setStatus]=useState('loading')
  const [kind,form]=useState('')
  const [target,setTarget]=useState<Entry>()
  const [category,setCategory]=useState('')
  const [saving,setSaving]=useState(false)
  const [failed,setFailed]=useState(false)
  const [version,refresh]=useState(0)
  const [months,period]=useState(3)
  const [end,setEnd]=useState(now().slice(0,7))
  const [date,setDate]=useState(now())
  const [stamp,setStamp]=useState<Date>()
  const code='ASD-'+child.id.slice(-8).toUpperCase()
  const label=privacy?code:child.name
  const format=(d:string)=>new Date(d.length===10?d+'T12:00:00Z':d).toLocaleDateString(lang==='ar'?'ar-EG-u-nu-latn':'en-GB',{timeZone:'Asia/Riyadh',day:'numeric',month:'short',year:'numeric'})
  useEffect(()=>{
    if(user?.role==='admin')return
    const c=new AbortController()
    fetch('/api/care?patientId='+encodeURIComponent(child.id),{cache:'no-store',signal:c.signal})
      .then(r=>r.ok?r.json():Promise.reject()).then(d=>{
        if(c.signal.aborted)return
        setItems(d.entries);setConnected(d.connected);setStatus('ready');setStamp(new Date())
      }).catch(()=>{if(!c.signal.aborted)setStatus('error')})
    return ()=>c.abort()
  },[child.id,version])
  function open(k:string,cat='',entry?:Entry){setFailed(false);setTarget(entry);setCategory(cat);form(k)}
  function show(k:string){setTab(k);open('')}
  async function send(data:Record<string,string>){
    if(saving)return
    setSaving(true);setFailed(false)
    try{
      const r=await fetch('/api/care',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,patientId:child.id})})
      if(!r.ok)throw Error()
      open('');refresh(x=>x+1)
    }catch{setFailed(true)}finally{setSaving(false)}
  }
  function save(e:FormEvent<HTMLFormElement>){
    e.preventDefault()
    if(kind==='publication'&&!confirm(t('اعتماد هذا النص ومشاركته مع الأسرة؟','Approve this text and share it with the family?')))return
    void send({...Object.fromEntries(new FormData(e.currentTarget)) as Record<string,string>,kind,ref:target?.id||''})
  }
  const all=(k:string)=>items.filter(x=>x.kind===k)
  const cancelled=new Set(all('cancel').map(x=>x.ref))
  const completed=new Set(all('done').map(x=>x.ref))
  const superseded=new Set(all('goal').map(x=>x.ref))
  const goals=all('goal').filter(x=>!superseded.has(x.id))
  const appointments=all('appointment').filter(x=>!cancelled.has(x.id)).sort((a,b)=>(a.day+a.level).localeCompare(b.day+b.level))
  const future=appointments.filter(x=>x.day+' '+x.level>=now()+' '+new Date().toLocaleTimeString('en-GB',{timeZone:'Asia/Riyadh',hour:'2-digit',minute:'2-digit'}))
  const activities=all('activity').filter(x=>!cancelled.has(x.id))
  const wins=all('achievement').sort((a,b)=>b.day.localeCompare(a.day))
  const add=(k:string,text?:string)=><button type="button" className="care-add" onClick={()=>open(k)}><Plus/>{text||names[k]}</button>
  const empty=<p className="care-empty">{t('لا توجد بيانات مسجلة','No entries yet')}</p>
  const title=(text:string,action?:ReactNode)=><div className="care-line"><h2>{text}</h2>{action}</div>
  const rows=(entries:Entry[])=>entries.length?entries.map(e=><article key={e.id}>
    <small>{names[e.kind]}{e.level&&names[e.level]?' · '+names[e.level]:''} · {format(e.day||e.createdAt)} · {e.source==='doctor'?t('الطبيب','Clinician'):t('الأسرة','Family')}{e.category?' · '+names[e.category]:''}</small>
    <p>{e.body}</p>
  </article>):empty
  const plan=<section>{title(t('الأهداف الحالية','Current goals'),doctor&&tab!=='report'&&add('goal'))}
    {goals.length?goals.map(g=><article key={g.id} className="care-line"><div><p>{g.body}</p>{g.day&&<small>{t('المراجعة','Review')} · {format(g.day)}</small>}</div>
      <span className={'care-state '+g.level}>{names[g.level]}</span>
      {doctor&&tab!=='report'&&<button onClick={()=>open('goal','',g)}>{t('تحديث','Update')}</button>}
    </article>):empty}
  </section>
  const visits=(short:boolean)=><section>{title(short?t('الموعد القادم','Next appointment'):names.appointment,doctor&&add('appointment',t('موعد','Visit')))}
    {(short?future.slice(0,1):appointments).map(e=><article key={e.id}><strong><CalendarDays/> {format(e.day)} · <bdi>{e.level}</bdi> {t('الرياض','Riyadh')}</strong><p>{e.body}</p>
      {doctor&&!short&&<button onClick={()=>confirm(t('إلغاء الموعد؟','Cancel appointment?'))&&send({kind:'cancel',ref:e.id})}>{names.cancel}</button>}
    </article>)}
    {!(short?future:appointments).length&&empty}
    {short&&<button onClick={()=>show('appointment')}>{t('كل المواعيد','All appointments')}</button>}
  </section>
  const tasks=(short:boolean)=>{
    const visible=activities.filter(x=>x.day===(short?now():date))
    return <section>{title(short?t('أنشطة اليوم','Today’s activities'):names.activity,doctor&&add('activity',t('نشاط','Assign')))}
      {!short&&<input type="date" aria-label={names.activity} value={date} onChange={e=>setDate(e.target.value)}/>}
      {visible.length?visible.map(e=><article className="care-line" key={e.id}><Activity/><div><p>{e.body}</p><small>{e.level} {t('دقيقة','min')}</small></div>
      {completed.has(e.id)?<span className="care-state achieved"><CheckCircle2/> {names.done}</span>:doctor?<button onClick={()=>confirm(t('إلغاء النشاط؟','Cancel activity?'))&&send({kind:'cancel',ref:e.id})}>{names.cancel}</button>:<button disabled={saving||e.day>now()} onClick={()=>send({kind:'done',ref:e.id})}>{t('تم','Complete')}</button>}</article>):empty}
      {short&&<button onClick={()=>show('activity')}>{t('عرض الأنشطة','Activity calendar')}</button>}
    </section>
  }
  const monthKeys=Array.from({length:months},(_,i)=>{
    const d=new Date(end+'-01T12:00:00Z')
    d.setUTCMonth(d.getUTCMonth()-months+1+i)
    return d.toISOString().slice(0,7)
  })
  const passport=<section>{title(t('تطور المهارات','Skill history'),doctor&&tab==='passport'&&add('skill',t('تسجيل مهارة','Record skill')))}
    <div className="care-line care-tools"><select aria-label={names.passport} value={months} onChange={e=>period(Number(e.target.value))}>{[3,6,12].map(n=><option key={n} value={n}>{n} {t('أشهر','months')}</option>)}</select>
    <input type="month" aria-label={t('حتى','Through')} value={end} max={now().slice(0,7)} onChange={e=>{if(/^\d{4}-\d{2}$/.test(e.target.value))setEnd(e.target.value)}}/></div>
    <div className="care-scroll"><table><thead><tr><th>{names.skill}</th>{monthKeys.map(m=><th key={m}>{new Date(m+'-01T12:00Z').toLocaleDateString(lang==='ar'?'ar-EG':'en-GB',{month:'short',year:'numeric'})}</th>)}</tr></thead>
    <tbody>{domains.map(domain=><tr key={domain}><th>{names[domain]}</th>{monthKeys.map(m=>{
      const x=all('skill').filter(e=>e.category===domain&&e.day.startsWith(m)).sort((a,b)=>b.day.localeCompare(a.day))[0]
      return <td key={m}>{x?<span className={'care-state '+x.level} title={x.body}>{names[x.level]}</span>:'—'}</td>
    })}</tr>)}</tbody></table></div>
    <small>{t('آخر ملاحظة مسجلة لكل شهر. — تعني عدم وجود ملاحظة.','Latest recorded observation per month. A dash means no observation.')}</small>
  </section>
  const achievements=<section>{title(t('الإنجازات','Achievements'),doctor&&tab==='passport'&&add('achievement'))}{rows(tab==='overview'?wins.slice(0,1):wins)}</section>
  const tabs=doctor?['overview','passport','assessments','plan','notes','activity','appointment','message']:['overview','activity','passport','appointment','message','publication','plan']
  const timeline=[...items.filter(x=>!['cancel','done'].includes(x.kind)).map(x=>({id:x.id,date:x.createdAt,label:names[x.kind]})),...child.sessions.map(x=>({id:x.id,date:x.createdAt,label:t('جلسة تقييم','Assessment session')}))].sort((a,b)=>b.date.localeCompare(a.date))
  const printing=tab==='report'||tab==='passport'
  const actionLabel=kind==='note'?names.note:kind==='message'?t('رسالة جديدة','New message'):names[kind]
  if(user?.role==='admin')return <section><button onClick={()=>navigate('patients')}>{t('المرضى','Patients')}</button><h1>{label}</h1>{children}</section>
  return <div className={'care '+(doctor?'clinical-record':'family-record')} dir={dir} data-care={tab}>
    <div className="care-line care-tools">
      <button onClick={()=>navigate(doctor?'patients':'my-assessments')}>{lang==='ar'?<ArrowRight/>:<ArrowLeft/>} {doctor?t('المرضى','Patients'):t('اختيار طفل','Choose child')}</button>
      <small>{stamp&&stamp.toLocaleTimeString(lang,{hour:'2-digit',minute:'2-digit'})} <button onClick={()=>refresh(n=>n+1)}><RefreshCw/>{t('تحديث','Refresh')}</button></small>
    </div>
    <section className="care-banner">
      <div className="care-avatar">{doctor?<UserRound/>:<Sun/>}</div>
      <div><h1>{!doctor&&tab==='overview'?t('يوم ','Today · '):''}{label}</h1>
      <small>{!privacy&&<>{child.age} {t('سنوات','years')} · <bdi>{code}</bdi> · </>}{doctor?t('ملف المريض','Patient profile'):t('بوابة الأسرة','Family portal')}</small></div>
      {!doctor&&<div className="care-play" aria-hidden="true"><span/><span/><span/><span/><Star/></div>}
      <div className="care-tools care-actions">
        {doctor&&<button className="bg-teal-700" disabled={busy} onClick={start}><ClipboardList/>{t('استبيان جديد','New questionnaire')}</button>}
        {doctor?add('note'):add('observation',t('تسجيل ملاحظة','Add observation'))}
        {!printing?doctor&&<button onClick={()=>show('report')}><FileText/>{names.report}</button>:<button disabled={status!=='ready'||!!kind} onClick={()=>window.print()}><Printer/>{t('طباعة / حفظ PDF','Print / Save PDF')}</button>}
      </div>
    </section>
    <nav className="care-tabs">{tabs.map(key=><button key={key} data-tab={key} aria-pressed={key===tab} onClick={()=>show(key)}>{names[key]}</button>)}</nav>
    {status==='error'&&<p role="alert">{t('تعذر تحميل الملف. اضغط تحديث.','Could not load record. Select Refresh.')}</p>}
    {status==='loading'&&<p role="status">{t('جارٍ التحميل…','Loading…')}</p>}
    {failed&&<p role="alert">{t('تعذر الحفظ. راجع البيانات وحاول مجدداً.','Save failed. Check the details and retry.')}</p>}
    {kind&&<form key={kind+category+(target?.id||'')} onSubmit={save} className="care-form">
      <h2>{actionLabel}</h2>
      <small>{kind==='note'?t('للطبيب المعالج فقط','Visible to the assigned doctor only'):t('تظهر للأسرة والطبيب المرتبطين بالملف','Shared with the linked family and doctor')}</small>
      <div className="care-fields">
        {['skill','observation'].includes(kind)&&<label>{t('المجال','Domain')}<select name="category" defaultValue={category||undefined}>{(kind==='skill'?domains:['communication','sleep','play','other']).map(k=><option value={k} key={k}>{names[k]}</option>)}</select></label>}
        {['goal','skill'].includes(kind)&&<label>{t('الحالة','Status')}<select name="level" required defaultValue={target?.level||''}><option value="" disabled>—</option>{(kind==='skill'?options:['planned','practice','achieved']).map(k=><option key={k} value={k}>{names[k]}</option>)}</select></label>}
        {['skill','goal','activity','appointment','achievement'].includes(kind)&&<label>{kind==='goal'?t('تاريخ المراجعة','Review date'):t('التاريخ','Date')}<input type="date" name="day" required={kind!=='goal'} max={['skill','achievement'].includes(kind)?now():undefined} defaultValue={target?.day||(kind==='goal'?'':kind==='activity'?date:now())}/></label>}
        {kind==='activity'&&<label>{t('المدة بالدقائق','Minutes')}<input name="level" type="number" min="1" max="240" required/></label>}
        {kind==='appointment'&&<label>{t('الوقت بتوقيت الرياض','Time in Riyadh')}<input name="level" type="time" required/></label>}
      </div>
      <textarea aria-label={actionLabel} placeholder={t('التفاصيل','Details')} name="body" rows={2} maxLength={2000} required={kind!=='skill'} defaultValue={target?.body}/>
      <div className="care-actions"><button disabled={saving} className="care-solid">{kind==='message'?t('إرسال','Send'):t('حفظ','Save')}</button><button disabled={saving} type="button" onClick={()=>open('')}>{names.cancel}</button></div>
    </form>}
    {status==='ready'&&<>
      {!connected&&<small className="care-tools">{t('لم يكتمل الربط بين الطبيب والأسرة. يتم الربط من إدارة المستخدمين.','Doctor and family link pending. An administrator can link accounts in User Management.')}</small>}
      {tab==='overview'&&<div className="care-grid"><div>
        {doctor?<><section>{title(t('ملخص الزيارة','Visit summary'),add('strength'))}
          <article><strong><Star/> {names.strength}</strong><p>{all('strength')[0]?.body||'—'}</p></article>
          <article><strong><Heart/> {names.priority}</strong><p>{all('priority')[0]?.body||'—'}</p></article>
        </section>{plan}</>:<>{tasks(true)}<section>{title(t('تسجيل سريع','Quick observation'),add('priority'))}
          <div className="care-quick">{['communication','sleep','play'].map(k=><button key={k} onClick={()=>open('observation',k)}>{k==='play'?<Activity/>:k==='sleep'?<Sun/>:<MessageCircle/>}{names[k]}</button>)}</div>
          {rows(all('observation').slice(0,3))}
          {all('observation').length>3&&<details><summary>{t('السجل السابق','Earlier observations')}</summary>{rows(all('observation').slice(3))}</details>}
        </section></>}
      </div><div>{visits(true)}
        {doctor?<><section>{title(t('تسلسل المتابعة','Care timeline'))}
          {timeline.length?timeline.slice(0,6).map(x=><div key={x.id} className="care-event"><small>{format(x.date)}</small> {x.label}</div>):empty}</section>
          <section>{title(names.observation)}{rows(all('observation').slice(0,1))}</section></>:achievements}
      </div></div>}
      {tab==='assessments'&&doctor&&<section>{children}</section>}
      {(tab==='publication'||doctor&&tab==='assessments')&&<section>{title(names.publication,doctor&&add('publication',t('اعتماد ونشر تقرير','Approve and share report')))}{rows(all('publication'))}</section>}
      {tab==='activity'&&tasks(false)}
      {tab==='appointment'&&visits(false)}
      {tab==='plan'&&<>{plan}<section>{title(names.strength)}{rows(all('strength'))}</section><section>{title(names.priority)}{rows(all('priority'))}</section><section>{title(t('سجل الأهداف','Goal history'))}{rows(all('goal'))}</section></>}
      {tab==='notes'&&doctor&&<div className="care-grid"><section>{title(names.note,add('note'))}{privacy?<p>{t('الملاحظات مخفية في وضع الخصوصية','Notes hidden in privacy mode')}</p>:<><p>{child.notes}</p>{rows(all('note'))}</>}</section><section>{title(names.observation)}{rows(items.filter(x=>['priority','observation','strength'].includes(x.kind)))}</section></div>}
      {tab==='message'&&<section>{title(names.message,connected&&add('message',t('رسالة جديدة','New message')))}
        <small>{t('مراسلة داخل المنصة. اضغط تحديث لعرض الردود الجديدة.','In-app messages. Refresh to check for replies.')}</small>
        {rows(all('message'))}</section>}
      {printing&&<div className="care-output">
        <h2><BookOpen/> {names[tab]} · {format(now())}</h2>
        {tab==='report'&&<section>{title(t('الأولويات ونقاط القوة','Priorities and strengths'))}{rows([...all('priority').slice(0,1),...all('strength').slice(0,1)])}</section>}
        {passport}<div className="care-grid">{achievements}{plan}</div>
        {tab==='report'&&<section>{title(t('ملاحظات الأسرة الأخيرة','Recent family observations'))}{rows(all('observation').slice(0,5))}</section>}
      </div>}
    </>}
  </div>
}
