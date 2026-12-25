'use client'
import {useAppStore} from '@/store/useAppStore'
import {useLanguage} from '@/hooks/useLanguage'
import {ConsentView} from '@/components/asd/ConsentView'
import {QuestionnaireView} from '@/components/asd/QuestionnaireView'
import {ResultsView} from '@/components/asd/ResultsView'
export default function Demo(){
  const {currentView,startSession,questionnaireStep} = useAppStore()
  const {lang,dir,toggleLang} = useLanguage()
  return <main dir={dir} className="mx-auto max-w-3xl space-y-6 p-6">
    <header className="flex items-center justify-between rounded-xl bg-sky-50 p-4 text-sky-900">
      <span>{lang==='ar'?'تجربة ببيانات افتراضية فقط. لا يتم الحفظ.':'Synthetic demo only. Nothing is saved.'}</span>
      <button onClick={toggleLang}>{lang==='ar'?'English':'العربية'}</button>
    </header>
    {currentView==='consent'?<ConsentView demo/>:currentView==='assess-questionnaire'?<QuestionnaireView demo key={questionnaireStep}/>:currentView==='results'?<ResultsView demo/>:
      <button className="rounded-xl bg-teal-700 px-6 py-3 text-white" onClick={()=>startSession('demo','demo','Demo',5,'male')}>{lang==='ar'?'ابدأ التجربة':'Start walkthrough'}</button>}
  </main>
}
