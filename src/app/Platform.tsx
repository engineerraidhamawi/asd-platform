"use client";

import Remote from '@/components/asd/Remote'
import {Training} from '@/components/asd/Training'
import {ClinicalShell} from './ClinicalShell'
import dynamic from "next/dynamic";
import { useEffect, useState, useRef } from "react";
import { apiFetch } from "@/lib/api";
import { useAppStore } from "@/store/useAppStore";
import { useLanguage } from "@/hooks/useLanguage";
const LoginView = dynamic(() => import("@/components/asd/LoginView").then(m=>m.LoginView));
const DashboardView = dynamic(() => import("@/components/asd/DashboardView").then(m=>m.DashboardView));
const PatientListView = dynamic(() => import("@/components/asd/PatientListView").then(m=>m.PatientListView));
const PatientDetailView = dynamic(() => import("@/components/asd/PatientDetailView").then(m=>m.PatientDetailView));
const AdminUsersView = dynamic(() => import("@/components/asd/AdminUsersView").then(m=>m.AdminUsersView));
const AdminQuestionsView = dynamic(() => import("@/components/asd/AdminQuestionsView").then(m=>m.AdminQuestionsView));
const AuditLogView = dynamic(() => import("@/components/asd/AuditLogView").then(m=>m.AuditLogView));
const MonitorDataView = dynamic(() => import("@/components/asd/MonitorDataView").then(m=>m.MonitorDataView));
const QuestionnaireView = dynamic(() => import("@/components/asd/QuestionnaireView").then(m=>m.QuestionnaireView));
const ResultsView = dynamic(() => import("@/components/asd/ResultsView").then(m=>m.ResultsView));
const ConsentView = dynamic(() => import("@/components/asd/ConsentView").then(m=>m.ConsentView));
const HistoryView = dynamic(() => import("@/components/asd/HistoryView").then(m=>m.HistoryView));
import { Sidebar, MobileNav } from "@/components/asd/Sidebar";
import { Brain, Globe, LogOut, Shield, Menu, X, User as UserIcon } from "lucide-react";
import { Moon, Sun } from 'lucide-react';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function PlatformPage() {
  const { privacy,comfortable,currentView, patientName, navigate, user, setUser, darkMode, toggleDarkMode } = useAppStore();
  const { lang, t, dir, toggleLang } = useLanguage();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [ready, setReady] = useState(false);
  const initialized = useRef(false);
  useEffect(()=>{document.documentElement.lang=lang;document.documentElement.dir=dir},[lang,dir])

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    fetch('/api/auth/me',{cache:'no-store'})
      .then(r=>r.ok?r.json():null)
      .then(data=>{if(data?.user) setUser(data.user)})
      .catch(()=>setUser(null))
      .finally(()=>setReady(true))
  }, [setUser]);

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <img className="tayfa-badge" width="40" src="/tayfa-symbol.svg" alt="طيفا"/>
          <p className="text-gray-500 text-sm">{t("loading")}</p>
        </div>
      </div>
    );
  }

  const handleLogout = async () => {
    try {
      if (!(await fetch('/api/auth/logout',{method:'POST'})).ok) throw Error()
    } catch {
      alert(lang==='ar'?'تعذر تسجيل الخروج. أعد المحاولة.':'Logout failed. Please retry.')
      return
    }
    useAppStore.getState().reset()
    setUser(null);
    localStorage.removeItem("userId");
    localStorage.removeItem("userRole");
    navigate("login");
  };

  const isAuthView = ["login"].includes(currentView);
  if (isAuthView) {
    return <LoginView />;
  }

  if(user?.role==='school')return <main dir={dir} className="p-4 mx-auto max-w-4xl"><div className="flex justify-between mb-4"><img src="/tayfa-logo.svg" alt="Tayfa" width="100"/><button onClick={toggleLang}>{lang==='ar'?'English':'عربي'}</button><button onClick={handleLogout}>{lang==='ar'?'خروج':'Sign out'}</button></div><Remote role="school" ar={lang==='ar'}/></main>
  if(user?.role==='admin')return <main data-view="admin-users" dir={dir} className="min-h-screen bg-slate-50 text-slate-900 p-4"><div className="mx-auto max-w-5xl"><header className="flex items-center gap-4 rounded-xl bg-slate-900 text-white p-4 mb-4"><b className="flex-1"><img style={{display:'inline-block',width:92,marginInlineEnd:12}} src="/tayfa-reverse.svg" alt="طيفا TAYFA"/> {lang==='ar'?'إدارة الحسابات':'Account management'}</b><button onClick={toggleLang}>{lang==='ar'?'EN':'عربي'}</button><button onClick={handleLogout}>{lang==='ar'?'خروج':'Sign out'}</button></header><AdminUsersView/></div></main>
  const isAssessmentFlow = ["consent", "assess-facial", "assess-questionnaire", "analyzing", "results"].includes(currentView);

  const renderMainView = () => {
    if(user?.role==='student'&&currentView!=='profile'||currentView==='training'&&['admin','doctor'].includes(user?.role||''))return <Training/>
    if(user?.role==='patient'&&currentView!=='profile')return currentView==='patient-detail'?<PatientDetailView/>:<FamilyHome key={currentView}/>
    switch (currentView) {
      case "dashboard": return user?.role==='patient'?<FamilyHome/>:<DashboardView />;
      case "patients": return <PatientListView />;
      case "patient-detail": return <PatientDetailView />;
      case "new-assessment": return <NewAssessmentView />;
      case "admin-users": return null;
      case "admin-questions": return <AdminQuestionsView />;
      case "audit-log": return <AuditLogView />;
      case "monitor-data": return <MonitorDataView />;
      case "my-assessments": return <PatientListView />;
      case "consent": return <ConsentView />;
      case "assess-facial": return <ConsentView />;
      case "assess-questionnaire": return <QuestionnaireView key={useAppStore.getState().sessionId} />;
      case "analyzing": return <ResultsView />;
      case "results": return <ResultsView />;
      case "history": return <HistoryView />;
      case "profile": return <ProfileView />;
      default: return <DashboardView />;
    }
  };

  if (user?.role==='doctor' && !isAssessmentFlow) {
    return <ClinicalShell logout={handleLogout}>
      {currentView==='register-patient'||currentView==='choose-patient'?<PatientListView key={currentView}/>:renderMainView()}
    </ClinicalShell>
  }

  return (
    <div className={"general min-h-screen flex flex-col bg-transparent "+(comfortable?"roomy":"")} dir={dir}>
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className={`${isAssessmentFlow ? "max-w-3xl" : "max-w-full"} mx-auto px-4 h-14 flex items-center justify-between`}>
          <div className="flex items-center gap-3">
            {!isAssessmentFlow && (
              <button className="md:hidden text-gray-500" onClick={() => setMobileMenu(!mobileMenu)}>
                {mobileMenu ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            )}
            <button onClick={() => navigate(user ? "dashboard" : "login")} className="flex items-center gap-2 hover:opacity-80 transition-opacity">
              <img className="tayfa-badge" width="40" src="/tayfa-symbol.svg" alt="طيفا"/>
              {!isAssessmentFlow && <span className="font-bold text-gray-900 text-sm hidden sm:inline">{t("platformTitle")}</span>}
            </button>

            {isAssessmentFlow && !privacy && patientName && (
              <div className="flex items-center gap-2 text-sm">
                <span className="text-gray-400">.</span>
                <span className="font-medium text-gray-700">{patientName}</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            {!isAssessmentFlow&&<button className="text-xs" onClick={()=>useAppStore.setState({comfortable:!comfortable})}>{comfortable?(lang==='ar'?'مدمج':'Compact'):(lang==='ar'?'مريح':'Roomy')}</button>}
            <button
              onClick={toggleDarkMode}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="Dark mode"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <Button variant="ghost" size="sm" onClick={toggleLang} className="text-xs gap-1 text-gray-500">
              <Globe className="w-3 h-3" />
              {lang === "ar" ? "EN" : "\u0639\u0631\u0628\u064a"}
            </Button>
            {user && (
              <>
                <Badge variant="outline" className="text-xs gap-1 hidden sm:flex">
                  
                  {t(user.role as any)}
                </Badge>
                <button onClick={() => navigate("profile")} className="text-xs text-gray-500 hidden sm:inline hover:text-emerald-600 transition-colors">{user.name}</button>
                <Button variant="ghost" size="sm" onClick={handleLogout} className="text-xs gap-1 text-gray-500">
                  <LogOut className="w-3 h-3" />
                  <span className="hidden sm:inline">{t("logout")}</span>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {!isAssessmentFlow && (
          <Sidebar collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} />
        )}
        <main data-view={currentView} className="flex-1 overflow-y-auto p-4 md:p-6 pb-20 md:pb-6">
          {(user?.role==='patient'||user?.role==='student')&&currentView!=='profile'&&<Remote role={user.role} ar={lang==='ar'}/>}
          {renderMainView()}
        </main>
      </div>

      {!isAssessmentFlow && (
        <footer className="mt-auto border-t border-gray-200 py-3 px-4 hidden md:block">
          <div className="flex items-center justify-between text-xs text-gray-400">
            <span>{t("platformTitle")} / {new Date().getFullYear()}</span>
            <span>{t("disclaimer")}</span>
          </div>
        </footer>
      )}

      {user && !isAssessmentFlow && <MobileNav />}
    </div>
  );
}

function FamilyHome(){
  const {setSelectedPatientId,navigate,currentView,privacy}=useAppStore()
  const ar=useLanguage().lang==='ar'
  const [children,list]=useState<{id:string,name:string,age:number}[]>([])
  const [status,set]=useState('loading')
  useEffect(()=>{
    const c=new AbortController()
    async function read(){
      const rows:{id:string,name:string,age:number}[]=[]
      for(let page=0;;page++){
        const r=await apiFetch('/api/patients?page='+page,{signal:c.signal})
        if(!r.ok)throw Error()
        rows.push(...await r.json())
        if(r.headers.get('x-more')!=='true')break
      }
      if(c.signal.aborted)return
      if(rows.length===1&&currentView==='dashboard'){
        setSelectedPatientId(rows[0].id)
        navigate('patient-detail')
      }else{list(rows);set('ready')}
    }
    read().catch(()=>{if(!c.signal.aborted)set('error')})
    return ()=>c.abort()
  },[currentView,navigate,setSelectedPatientId])
  return <section className="max-w-3xl mx-auto space-y-2">
    <h1 className="text-xl font-bold">{ar?'أطفالي':'My children'}</h1>
    {status==='loading'?'…':status==='error'?(ar?'تعذر التحميل':'Unable to load'):!children.length?(ar?'تواصل مع العيادة لربط ملف طفلك':'Contact your clinic to link a child.'):children.map((child,i)=>
    <button key={child.id} className="family-child flex items-center justify-between w-full rounded-lg border bg-white dark:bg-slate-900 px-4 py-3" onClick={()=>{setSelectedPatientId(child.id);navigate('patient-detail')}}>
      <strong>{privacy?'#'+(i+1):child.name}</strong><span className="text-teal-700">{ar?'فتح ملف الطفل':'Open child profile'}</span></button>)}
  </section>
}
function NewAssessmentView() {
  const { user, startSession, navigate } = useAppStore();
  const { lang, t, dir } = useLanguage();
  const [name, setName] = useState("");
  const [age, setAge] = useState("5");
  const [gender, setGender] = useState("male");
  const [notes, setNotes] = useState("");
  const [creating, setCreating] = useState(false);

  const handleCreate = async () => {
    if (!name.trim()) return;
    setCreating(true);
    try {
      const res = await apiFetch("/api/patients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, age, gender, notes, createdById: user?.id }),
      });
      if (!res.ok) throw Error();
      const patient = await res.json();
      const sessRes = await apiFetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patientId: patient.id, userId: user?.id }),
      });
      if (!sessRes.ok) throw Error();
      const session = await sessRes.json();
      startSession(session.id, patient.id, patient.name, parseInt(age), gender);
    } catch {alert(lang==="ar"?"تعذر بدء الجلسة":"Could not start session")}
    setCreating(false);
  };

  return (
    <div className="max-w-lg mx-auto space-y-6" dir={dir}>
      <div>
        <h1 className="text-xl font-bold text-gray-900">{t("startNew")}</h1>
        <p className="text-sm text-gray-500 mt-1">{t("platformSubtitle")}</p>
      </div>
      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <div className="space-y-1">
          <label className="text-sm font-medium text-gray-700">{t("patientName")} *</label>
          <input value={name} onChange={e => setName(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-700">{t("patientAge")} *</label>
            <input type="number" value={age} onChange={e => setAge(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" min="1" max="18" />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-700">{t("patientGender")}</label>
            <select value={gender} onChange={e => setGender(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500">
              <option value="male">{t("male")}</option>
              <option value="female">{t("female")}</option>
            </select>
          </div>
        </div>
        <div className="space-y-1">
          <label className="text-sm font-medium text-gray-700">{t("notes")}</label>
          <input value={notes} onChange={e => setNotes(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" placeholder={lang === "ar" ? "\u0645\u0644\u0627\u062d\u0638\u0627\u062a \u0627\u062e\u062a\u064a\u0627\u0631\u064a\u0629" : "Optional notes"} />
        </div>
        <div className="flex gap-2">
          <Button onClick={handleCreate} disabled={!name.trim() || creating} className="flex-1 bg-emerald-600 hover:bg-emerald-700">
            {creating ? t("loading") : t("createPatient")}
          </Button>
          <Button variant="outline" onClick={() => navigate("dashboard")}>{t("cancel")}</Button>
        </div>
      </div>
    </div>
  );
}

function ProfileView() {
  const { user, setUser, navigate } = useAppStore();
  const { lang, t, dir } = useLanguage();
  const [name, setName] = useState(user?.name || "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = async () => {
    if (!name.trim() || !user) return;
    setSaving(true);
    try {
      const res = await apiFetch("/api/users/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (res.ok) {
        setUser({ ...user, name: name.trim() });
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      }
    } catch {}
    setSaving(false);
  };

  return (
    <div className="max-w-lg mx-auto space-y-6" dir={dir}>
      <div>
        <h1 className="text-xl font-bold text-gray-900">{lang === "ar" ? "\u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u0634\u062e\u0635\u064a" : "Profile"}</h1>
        <p className="text-sm text-gray-500 mt-1">{lang === "ar" ? "\u0625\u062f\u0627\u0631\u0629 \u0645\u0639\u0644\u0648\u0645\u0627\u062a \u062d\u0633\u0627\u0628\u0643" : "Manage your account information"}</p>
      </div>

      <Card>
        <CardContent className="p-6 space-y-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
              <UserIcon className="w-8 h-8 text-white" />
            </div>
            <div>
              <p className="text-lg font-bold text-gray-900">{user?.name}</p>
              <p className="text-sm text-gray-500">{user?.email}</p>
            </div>
          </div>

          <div className="border-t border-gray-100 pt-4 space-y-4">
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700">{t("name")}</label>
              <input
                value={name}
                onChange={e => setName(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700">{t("email")}</label>
              <input value={user?.email || ""} disabled className="w-full h-10 px-3 rounded-lg border border-gray-200 bg-gray-50 text-sm text-gray-500" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-700">{t("role")}</label>
                <input value={t(user?.role as any) || user?.role || ""} disabled className="w-full h-10 px-3 rounded-lg border border-gray-200 bg-gray-50 text-sm text-gray-500" />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-700">{lang === "ar" ? "\u062a\u0627\u0631\u064a\u062e \u0627\u0644\u0625\u0646\u0634\u0627\u0621" : "Member Since"}</label>
                <input
                  value={user?.createdAt ? new Date(user.createdAt).toLocaleDateString(lang === "ar" ? "ar-SA" : "en-US") : ""}
                  disabled
                  className="w-full h-10 px-3 rounded-lg border border-gray-200 bg-gray-50 text-sm text-gray-500"
                />
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            <Button onClick={handleSave} disabled={!name.trim() || saving || name === user?.name} className="bg-emerald-600 hover:bg-emerald-700">
              {saving ? t("loading") : saved ? (lang === "ar" ? "\u062a\u0645 \u0627\u0644\u062d\u0641\u0638 \u2713" : "Saved \u2713") : t("saveChanges")}
            </Button>
            <Button variant="outline" onClick={() => navigate("dashboard")}>{t("cancel")}</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

