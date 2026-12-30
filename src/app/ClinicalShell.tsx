'use client'
import {useEffect,useState,type ReactNode} from 'react'
import {Brain,LayoutDashboard,Users,ClipboardList,FileText,CalendarDays,Settings,Search,LogOut,Globe,Menu,X,UserPlus,Plus,Activity,Clock3,ChevronLeft,ChevronRight,Bell,Eye,EyeOff,Moon,Sun,PanelRight,Rows3} from 'lucide-react'
import {useAppStore,type ViewType} from '@/store/useAppStore'
import {useLanguage} from '@/hooks/useLanguage'
import Remote from '@/components/asd/Remote'
import {ResultsView} from '@/components/asd/ResultsView'
import './clinical.css'

type Row={id:string,patientId:string,status:string,updatedAt:string,resumable:boolean,reviewed:boolean}
type Stats={patientCount:number,sessionCount:number,completedSessions:number}
type Match={id:string,name:string,age:number,gender:string}
const code=(id:string)=>'ASD-'+id.slice(-8).toUpperCase()
async function read(url:string,signal?:AbortSignal){
  const response=await fetch('/api/'+url,{cache:'no-store',signal})
  if(response.status===401) location.reload()
  if(!response.ok)throw Error()
  return response.json()
}

export function ClinicalShell({children,logout}:{children:ReactNode,logout:()=>void}){
  const {currentView:view,privacy,comfortable,darkMode,toggleDarkMode,navigate,user,setSelectedPatientId,startSession}=useAppStore()
  const {lang,dir,toggleLang}=useLanguage()
  const ar=lang==='ar'
  const tr=(a:string,b:string)=>ar?a:b
  const [menu,setMenu]=useState(false)
  const [collapsed,collapse]=useState(false)
  const [filter,filterBy]=useState('all')
  const [selected,select]=useState('')
  const [query,setQuery]=useState('')
  const [matches,setMatches]=useState<Match[]|null>(null)
  const [lookupError,setLookupError]=useState(false)
  const [stats,setStats]=useState<Stats>()
  const [rows,setRows]=useState<Row[]>([])
  const [page,setPage]=useState(0)
  const [more,setMore]=useState(false)
  const [error,setError]=useState(false)
  const [loading,setLoading]=useState(true)
  const [refresh,reload]=useState(0)
  const [report,setReport]=useState<{row:Row,answers:Record<string,number>}>()
  const [busy,setBusy]=useState(false)
  const active=rows.find(x=>x.id===selected)??rows[0]
  const sessionCode=(r:Row)=>'S-'+r.id.slice(-6).toUpperCase()
  const home=view==='dashboard'
  const mode=home?'queue':view==='clinical-history'?'history':view==='clinical-reports'?'reports':view==='clinical-queue'?'open':''
  const nav:[ViewType,typeof Brain,string][]=[
    ['dashboard',LayoutDashboard,tr('لوحة الأخصائي','Specialist dashboard')],
    ['patients',Users,tr('المرضى','Patients')],
    ['clinical-queue',ClipboardList,tr('التقييمات','Assessments')],
    ['clinical-reports',FileText,tr('التقارير','Reports')],
    ['training',Brain,tr('الإشراف على الطلاب','Student supervision')],
    ['clinical-history',CalendarDays,tr('سجل الجلسات','Session history')]
  ]
  const go=(v:ViewType)=>{
    filterBy("all");select("");setMenu(false);setQuery('');setPage(0);setReport(undefined);setRows([]);setError(false);setLoading(true);reload(n=>n+1);navigate(v)
  }
  const patient=(id:string)=>{setSelectedPatientId(id);go('patient-detail')}
  useEffect(()=>{
    const ctrl=new AbortController()
    setMatches(null);setLookupError(false)
    if(!query.trim())return
    const timer=setTimeout(()=>read('patients?q='+encodeURIComponent(query.trim()),ctrl.signal)
      .then(data=>{if(!ctrl.signal.aborted)setMatches(data.slice(0,6))})
      .catch(()=>{if(!ctrl.signal.aborted)setLookupError(true)}),250)
    return ()=>{clearTimeout(timer);ctrl.abort()}
  },[query])
  useEffect(()=>{
    if(!mode)return
    const ctrl=new AbortController()
    setLoading(true);setError(false)
    Promise.all([read('sessions?mode='+mode+'&filter='+filter+'&page='+page,ctrl.signal),home?read('stats',ctrl.signal):null])
      .then(([data,totals])=>{
        if(ctrl.signal.aborted)return
        setRows(data.rows);setMore(data.more);if(totals)setStats(totals)
      }).catch(()=>{if(!ctrl.signal.aborted)setError(true)})
      .finally(()=>{if(!ctrl.signal.aborted)setLoading(false)})
    return ()=>ctrl.abort()
  },[mode,page,home,refresh,filter])
  async function open(row:Row){
    if(busy)return
    setBusy(true)
    try{
      if(mode==='reports'){
        const data=await read('assessments?sessionId='+row.id)
        if(useAppStore.getState().currentView!==view)return
        const saved=data.map((x:{rawData:string})=>JSON.parse(x.rawData)).find((x:any)=>x?.summary?.version==='intake-v1')
        if(!saved?.answers)throw Error()
        setReport({row,answers:saved.answers})
      }else if(row.status==='pending'||row.resumable){
        const p:Match=await read('patients/'+row.patientId)
        if(useAppStore.getState().currentView!==view)return
        startSession(row.id,p.id,p.name,p.age,p.gender)
        if(row.resumable)navigate('assess-questionnaire')
      }else patient(row.patientId)
    }catch{alert(tr('تعذر فتح الجلسة','Unable to open session'))}
    finally{setBusy(false)}
  }
  const total=stats?.sessionCount??0,done=stats?.completedSessions??0,left=total-done
  const percent=total?Math.round(100*done/total):0
  const tiles:[typeof Brain,string,number][]=[
    [Users,tr('إجمالي المرضى','Patients'),stats?.patientCount??0],
    [ClipboardList,tr('إجمالي التقييمات','Assessments'),total],
    [Activity,tr('مكتملة','Completed'),done],
    [Clock3,tr('غير مكتملة','Incomplete'),left]
  ]
  const Arrow=ar?ChevronLeft:ChevronRight
  const title=nav.find(([key])=>key===view)?.[2]
  const date=(value:Date)=>value.toLocaleDateString(ar?'ar-EG-u-nu-latn':'en-GB',{day:'numeric',month:'long',year:'numeric'})
  const settings=tr('إعدادات الحساب','Account settings')
  const queue=tr('تقييمات تحتاج إلى متابعة','Assessments needing follow-up')
  return <div className={"clinic "+(comfortable?"roomy ":"")+(collapsed?"narrow":"")} dir={dir} onKeyDown={e=>{if(e.key==='Escape'){setQuery('');setMenu(false)}}}>
    {menu&&<button className="c-shade" aria-label="Close" onClick={()=>setMenu(false)}/>}
    <aside className={menu?'c-menu visible':'c-menu'}>
      <div className="c-brand"><img width="138" height="47" src="/tayfa-reverse.svg" alt="طيفا TAYFA"/></div>
      {nav.map(([key,Icon,label])=><button data-nav={key} key={key} title={label} aria-label={label} className={view===key||(key==='patients'&&['choose-patient','register-patient','patient-detail'].includes(view))?'active':''} onClick={()=>go(key)}><Icon/>{label}</button>)}
      <button aria-label={settings} title={settings} className="c-settings" onClick={()=>go('profile')}><Settings/>{settings}</button>
    </aside>
    <div className="c-area">
      <header className="c-head">
        <button aria-label="Menu" className="c-toggle" onClick={()=>setMenu(!menu)}><Menu/></button>
        <button className="c-collapse" title={tr('طي القائمة','Toggle navigation')} onClick={()=>collapse(!collapsed)}><PanelRight/></button>
        {['patients','choose-patient','register-patient'].includes(view)?<div style={{marginInlineEnd:'auto'}}/>:<div className="c-search" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setQuery('')}}>
          <Search size={19}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={tr('البحث عن مريض','Search patients')} aria-label={tr('البحث عن مريض','Search patients')}/>
          {query&&<button onClick={()=>setQuery('')} aria-label="Clear"><X size={16}/></button>}
          {query.trim()&&<div className="c-matches">{lookupError?tr('تعذر البحث','Search failed'):!matches?'…':!matches.length?tr('لا توجد نتائج','No matches'):matches.map(p=><button key={p.id} onClick={()=>patient(p.id)}>{!privacy&&p.name} <bdi>{code(p.id)}</bdi></button>)}</div>}
        </div>}
        <button title={tr('إخفاء أسماء المرضى','Mask patient names')} aria-pressed={privacy} onClick={()=>{setQuery('');useAppStore.setState({privacy:!privacy})}}>{privacy?<EyeOff/>:<Eye/>}</button>
        <button title={tr('تبديل كثافة العرض','Toggle compact spacing')} aria-pressed={comfortable} onClick={()=>useAppStore.setState({comfortable:!comfortable})}><Rows3/></button>
        <button title={tr('المظهر','Theme')} onClick={toggleDarkMode}>{darkMode?<Sun/>:<Moon/>}</button>
        <button className="c-bell" aria-label={queue} title={queue} onClick={()=>go('clinical-queue')}><Bell/>{home&&left>0&&<i/>}</button>
        <button onClick={toggleLang}><Globe size={17}/>{ar?'EN':'عربي'}</button>
        <button onClick={()=>go('profile')} aria-label={settings}><span className="c-name">{user?.name}</span><b className="c-avatar">{user?.name.trim().split(/\s+/).slice(-2).map(n=>n[0]).join('').toUpperCase()}</b></button>
        <button title={tr('تسجيل الخروج','Sign out')} aria-label={tr('تسجيل الخروج','Sign out')} onClick={logout}><LogOut size={19}/></button>
      </header>
      <main data-view={view} key={view+String(privacy)+String(useAppStore.getState().selectedPatientId)} className="c-main">
        {mode==='reports'&&<Remote role="doctor" ar={ar} mask={privacy}/>}
        {!mode?<>{view==='choose-patient'&&<h2 className="mb-5">{tr('اختر مريضاً لبدء تقييم جديد','Select a patient to start an assessment')}</h2>}{children}</>:<>
          <div className="c-title"><div><h1>{title}</h1><p>{date(new Date())}</p></div>
            <div className="c-actions"><button onClick={()=>go('choose-patient')}><Plus/>{tr('تقييم جديد','New assessment')}</button><button onClick={()=>go('register-patient')}><UserPlus/>{tr('إضافة مريض','Add patient')}</button></div>
          </div>
          {home&&<Remote role="doctor" board ar={ar} mask={privacy}/>}
          {error?<button className="c-panel" onClick={()=>reload(n=>n+1)}>{tr('تعذر تحميل البيانات. إعادة المحاولة','Could not load data. Retry')}</button>:loading?<p role="status">{tr('جارٍ التحميل…','Loading…')}</p>:report?<><button className="mb-4" onClick={()=>setReport(undefined)}>{tr('العودة إلى التقارير','Back to reports')} · <bdi>{code(report.row.patientId)}</bdi> · {date(new Date(report.row.updatedAt))}</button><ResultsView answers={report.answers}/>
          {!report.row.reviewed&&<button className="c-primary" disabled={busy} onClick={async()=>{
            setBusy(true)
            try{
              const res=await fetch('/api/sessions',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({sessionId:report.row.id})})
              if(!res.ok)throw Error()
              setReport(undefined);setPage(0);reload(v=>v+1)
            }catch{alert(tr('تعذر تسجيل المراجعة','Could not save review'))}finally{setBusy(false)}
          }}>{tr('تأكيد مراجعة الإجابات','Mark responses reviewed')}</button>}</>:<>
            {home&&<div className="c-tiles">{tiles.map(([Icon,label,value])=><div className="c-panel c-tile" key={label}><span><Icon size={26}/></span><div>{label}<strong>{value}</strong></div></div>)}<div className="c-panel c-tile"><div>{tr('الإكمال','Completion')}<strong dir="ltr">{total?percent+'%':'—'}</strong><progress max="100" value={percent}/></div></div></div>}
            <div className={home?'c-grid':''}>
              <section className="c-panel">
                <div className="c-sub"><h2>{home||mode==='open'?tr('قائمة المتابعة','Follow-up'):mode==='reports'?tr('ملخصات الإجابات','Response summaries'):title}</h2>
                  {mode!=='history'&&<div className="c-filter">{(mode==='reports'?
                    [['all',tr('مكتملة','Completed')],['review',tr('بانتظار المراجعة','Awaiting review')]]:
                    [['all',tr('الكل','All')+(home?' '+left:'')],['pending',tr('بانتظار الموافقة','Awaiting consent')],['incomplete',tr('غير مكتملة','In progress')]]
                  ).map(([key,label])=><button key={key} aria-pressed={key===filter} onClick={()=>{filterBy(key);setPage(0);select('')}}>{label}</button>)}</div>}
                </div>
                {!rows.length?<p className="py-8 text-center">{tr('لا توجد سجلات مطابقة','No matching records')}</p>:
                <div className="c-scroll"><table><thead><tr><th>{tr('رقم الملف','Patient ID')}</th><th>{tr('الجلسة','Session')}</th><th>{tr('الحالة','Status')}</th><th>{tr('آخر تحديث','Updated')}</th><th>{tr('الإجراء','Action')}</th></tr></thead>
                  <tbody>{rows.map(r=>{
                    const pending=r.status==='pending',complete=r.status==='completed'
                    const chosen=active?.id===r.id&&home
                    return <tr key={r.id} className={chosen?'chosen':''} onClick={()=>{if(home)select(r.id)}}>
                      <td><button onClick={e=>{e.stopPropagation();patient(r.patientId)}}><bdi>{code(r.patientId)}</bdi></button></td>
                      <td><bdi>{sessionCode(r)}</bdi></td>
                      <td><span className={pending?'c-pill gold':complete?'c-pill green':'c-pill'}>{pending?tr('بانتظار الموافقة','Awaiting consent'):complete?mode==='reports'?(r.reviewed?tr('تمت المراجعة','Reviewed'):tr('بانتظار المراجعة','Awaiting review')):tr('مكتمل','Complete'):tr('غير مكتمل','Incomplete')}</span></td>
                      <td>{date(new Date(r.updatedAt))}</td><td><button className="c-row" disabled={busy} aria-label={sessionCode(r)} onClick={()=>{if(!home){void open(r);return}select(r.id);if(window.innerWidth<=1150)document.querySelector('.c-detail')?.scrollIntoView({block:'nearest'})}}>{home?tr('تحديد','Select'):pending?tr('مراجعة','Review'):r.resumable?tr('متابعة','Continue'):mode==='reports'?tr('عرض','View'):tr('الملف','Record')}<Arrow size={15}/></button></td></tr>
                  })}</tbody></table></div>}
                {(page>0||more)&&<div className="c-pages"><button disabled={!page} onClick={()=>setPage(page-1)}>{tr('السابق','Previous')}</button>{page+1}<button disabled={!more} onClick={()=>setPage(page+1)}>{tr('التالي','Next')}</button></div>}
              </section>
              {home&&<section className="c-panel c-detail"><h2>{tr('ملخص الملف','Record summary')}</h2>
                {active?<><button className="c-link" onClick={()=>patient(active.patientId)}><bdi>{code(active.patientId)}</bdi></button>
                <dl><dt>{tr('الجلسة','Session')}</dt><dd><bdi>{sessionCode(active)}</bdi></dd>
                <dt>{tr('آخر تحديث','Updated')}</dt><dd>{date(new Date(active.updatedAt))}</dd></dl>
                <h3>{tr('مسار التقييم','Assessment pathway')}</h3>
                <ol>{[tr('إنشاء الجلسة','Session created'),tr('موافقة ولي الأمر','Guardian consent'),tr('الاستبيان','Questionnaire'),tr('مراجعة الإجابات','Response review')].map((label,i)=><li key={label} className={i===0||i===1&&active.resumable?'done':''}>{label}</li>)}</ol>
                <button disabled={busy} className="c-primary" onClick={()=>open(active)}>{active.status==='pending'?tr('مراجعة الموافقة','Review consent'):active.resumable?tr('متابعة الاستبيان','Continue questionnaire'):tr('عرض الملف','Open record')}</button></>:<p>{tr('لا توجد جلسة محددة','No session selected')}</p>}
              </section>}
            </div>
          </>}
        </>}
      </main>
    </div>
  </div>
}
