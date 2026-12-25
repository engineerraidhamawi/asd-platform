'use client';
import { apiFetch } from "@/lib/api";

import { useState,useEffect } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { useLanguage } from '@/hooks/useLanguage';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { ClipboardList, CheckCircle2, ChevronLeft, ChevronRight } from 'lucide-react';

import {STEPS} from '@/lib/questions'
import {summarize} from '@/lib/intake'

export function QuestionnaireView({demo=false}:{demo?:boolean}) {
  const { navigate, sessionId, questionnaireStep, questionnaireData, setQuestionnaireStep, setQuestionnaireData } = useAppStore();
  const { lang, t, dir } = useLanguage();
  const [currentQ, setCurrentQ] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const [failed,setFailed] = useState(false)
  const step = STEPS[questionnaireStep];
  const question = step.questions[currentQ];
  const totalQuestions = step.questions.length;

  const answerKey = `${step.key}_${currentQ}`;
  const selectedValue = questionnaireData[answerKey];

  const [phase,setPhase]=useState(demo?'manual':'loading')
  const [revision,setRevision]=useState(0)
  const ar=lang==='ar'
  useEffect(()=>{
    if(demo||!sessionId)return
    const ctrl=new AbortController()
    apiFetch('/api/assessments?draft=1&sessionId='+sessionId,{signal:ctrl.signal})
      .then(r=>r.ok?r.json():Promise.reject())
      .then(d=>{
        if(ctrl.signal.aborted)return
        if(!d.enabled){setPhase('manual');return}
        setRevision(d.revision)
        setQuestionnaireData(d.answers)
        let index=STEPS.findIndex(s=>s.questions.some((_,q)=>d.answers[s.key+'_'+q]===undefined))
        if(index<0)index=STEPS.length-1
        const section=STEPS[index]
        const next=section.questions.findIndex((_,q)=>d.answers[section.key+'_'+q]===undefined)
        setQuestionnaireStep(index)
        setCurrentQ(next<0?section.questions.length-1:next)
        setPhase('ready')
      }).catch(()=>{if(!ctrl.signal.aborted)setPhase('blocked')})
    return ()=>ctrl.abort()
  },[demo,sessionId,setQuestionnaireStep,setQuestionnaireData])
  async function save(answers:Record<string,number>){
    setPhase('saving')
    try{
      const res=await apiFetch('/api/assessments',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({sessionId,revision,answers})})
      if(res.status===409){setPhase('blocked');return}
      if(!res.ok)throw Error()
      setRevision((await res.json()).revision)
      setPhase('ready')
    }catch{setPhase('failed')}
  }
  const selectAnswer=(value:number)=>{
    if(submitting||phase==='saving'||phase==='failed')return
    const answers={...questionnaireData,[answerKey]:value}
    setQuestionnaireData(answers)
    if(phase==='ready')void save(answers)
  }
  if(phase==='loading')return <p role="status">{ar?'جارٍ استعادة الإجابات…':'Restoring answers…'}</p>
  if(phase==='blocked')return <button onClick={()=>navigate('dashboard')}>{ar?'تعذر المزامنة. عُد وافتح الجلسة من جديد.':'Could not sync. Return and reopen the session.'}</button>

  const goNext = () => {
    if (currentQ < totalQuestions - 1) {
      setCurrentQ(currentQ + 1);
    }
  };

  const goPrev = () => {
    if (currentQ > 0) {
      setCurrentQ(currentQ - 1);
    } else if (questionnaireStep > 0) {
      setCurrentQ(0); setQuestionnaireStep(questionnaireStep - 1);
    }
  };

  const goNextStep = () => {
    if (questionnaireStep < STEPS.length - 1) {
      setCurrentQ(0); setQuestionnaireStep(questionnaireStep + 1);
    }
  };

  const handleSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);

    setFailed(false)
    try {
      if (!summarize(questionnaireData)) throw Error()
      if (!demo) {
        const res = await apiFetch('/api/assessments', {
          method:'POST', headers:{'Content-Type':'application/json'},
          body:JSON.stringify({sessionId,revision,type:'questionnaire',rawData:questionnaireData})
        })
        if (!res.ok || (await res.json()).version !== 'intake-v1') throw Error()
      }
      navigate('results')
    } catch {
      setFailed(true)
      setSubmitting(false)
    }
  };

  // Calculate total progress across all steps
  let totalAnswered = 0;
  let totalAllQuestions = 0;
  for (let s = 0; s < STEPS.length; s++) {
    totalAllQuestions += STEPS[s].questions.length;
    for (let q = 0; q < STEPS[s].questions.length; q++) {
      if (questionnaireData[`${STEPS[s].key}_${q}`] !== undefined) {
        totalAnswered++;
      }
    }
  }
  const overallProgress = Math.round((totalAnswered / totalAllQuestions) * 100);

  // Check if current step is complete
  const isStepComplete = step.questions.every((_, i) => questionnaireData[`${step.key}_${i}`] !== undefined);

  const isLastStep = questionnaireStep === STEPS.length - 1;
  const isLastQuestion = currentQ === totalQuestions - 1;
  const canSubmit = (phase==="manual"||phase==="ready") && isLastStep && totalAnswered === totalAllQuestions;

  return (
    <div className='space-y-6 max-w-3xl mx-auto' dir={dir}>
      {!demo&&<div className="flex justify-between items-center text-sm" role="status">
        {phase==='failed'?<button onClick={()=>save(questionnaireData)}>{ar?'تعذر الحفظ. إعادة المحاولة':'Save failed. Retry'}</button>:
        phase==='saving'?(ar?'جارٍ الحفظ…':'Saving…'):phase==='manual'?(ar?'الحفظ عند الإرسال فقط':'Saved only on submission'):revision?(ar?'حُفظت المسودة':'Draft saved'):(ar?'الحفظ التلقائي مفعّل':'Autosave on')}
        {phase==='ready'&&<button disabled={submitting} onClick={()=>navigate('dashboard')}>{ar?'متابعة لاحقاً':'Continue later'}</button>}
      </div>}
      {failed && <p role="alert">{lang==='ar'?'تعذر تأكيد الحفظ. تحقق من الجلسة قبل المحاولة مجدداً.':'Save unconfirmed. Check the session before retrying.'}</p>}
      {/* Header */}
      <div className='flex items-center justify-between'>
        <div className='flex items-center gap-3'>
          <div className='w-10 h-10 rounded-lg bg-emerald-50 flex items-center justify-center'>
            <ClipboardList className='w-5 h-5 text-emerald-600' />
          </div>
          <div>
            <h1 className='text-lg font-bold text-gray-900'>{(lang==='ar'?'القسم ':'Section ')+(questionnaireStep+1)}</h1>
            <p className='text-xs text-gray-500'>
              {t('step')} {questionnaireStep + 1} {t('of')} 3 — {t('question')} {currentQ + 1} {t('of')} {totalQuestions}
            </p>
          </div>
        </div>
        <span className='text-xs text-gray-400 bg-gray-100 px-2.5 py-1 rounded-full'>
          {questionnaireStep + 1}/3
        </span>
      </div>

      {/* Overall progress */}
      <div className='space-y-1'>
        <div className='flex justify-between text-xs text-gray-500'>
          <span>{t('questionnaireProgress')}</span>
          <span>{overallProgress}%</span>
        </div>
        <Progress value={overallProgress} className='h-2 [&>div]:bg-emerald-500' />
      </div>

      {/* Step indicators */}
      <div className='flex gap-2'>
        {STEPS.map((s, i) => {
          const stepComplete = s.questions.every((_, qi) => questionnaireData[`${s.key}_${qi}`] !== undefined);
          return (
            <div
              key={s.key}
              className={`flex-1 h-1.5 rounded-full transition-colors ${
                i < questionnaireStep ? 'bg-emerald-500' :
                i === questionnaireStep ? 'bg-emerald-400' :
                stepComplete ? 'bg-emerald-300' : 'bg-gray-200'
              }`}
            />
          );
        })}
      </div>

      {/* Current Question */}
      <Card className='border-gray-200'>
        <CardContent className='p-6 space-y-6'>
          <div className='flex items-start gap-4'>
            <span className='text-lg font-bold text-emerald-600 mt-0.5'>{currentQ + 1}.</span>
            <p className='text-base text-gray-900 leading-relaxed font-medium flex-1'>{question[lang]}</p>
          </div>

          {/* Scale Options */}
          <div className='flex flex-wrap gap-3'>
            {step.scaleValues.map((value, i) => {
              const isSelected = selectedValue === value;
              return (
                <button
                  key={value}
                  disabled={phase==='saving'||phase==='failed'||submitting} onClick={() => selectAnswer(value)}
                  className={`flex-1 min-w-[80px] px-4 py-3 rounded-xl text-sm font-medium border-2 transition-all ${
                    isSelected
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-500/20'
                      : 'border-gray-200 text-gray-700 hover:border-emerald-300 hover:bg-emerald-50'
                  }`}
                >
                  {step.scaleLabels[i][lang]}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Navigation */}
      <div className='flex justify-between'>
        <Button
          variant='outline'
          onClick={goPrev}
          className='gap-2'
          disabled={questionnaireStep === 0 && currentQ === 0}
        >
          <ChevronLeft className={`w-4 h-4 ${dir === 'ltr' ? 'rotate-180' : ''}`} />
          {t('prev')}
        </Button>

        {isLastQuestion && !isLastStep && (
          <Button
            onClick={goNextStep}
            disabled={!isStepComplete}
            className='bg-emerald-600 hover:bg-emerald-700 gap-2'
          >
            {t('next')}
            <ChevronRight className={`w-4 h-4 ${dir === 'rtl' ? 'rotate-180' : ''}`} />
          </Button>
        )}

        {isLastQuestion && isLastStep && (
          <Button
            onClick={handleSubmit}
            disabled={!canSubmit || submitting}
            className='bg-emerald-600 hover:bg-emerald-700 gap-2 min-w-[200px]'
          >
            {submitting ? (
              <div className='w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin' />
            ) : (
              <CheckCircle2 className='w-4 h-4' />
            )}
            {submitting ? (lang==='ar'?'جارٍ الحفظ':'Saving…') : t('submit')}
          </Button>
        )}

        {!isLastQuestion && (
          <Button
            onClick={goNext}
            className='bg-emerald-600 hover:bg-emerald-700 gap-2'
          >
            {t('next')}
            <ChevronRight className={`w-4 h-4 ${dir === 'rtl' ? 'rotate-180' : ''}`} />
          </Button>
        )}
      </div>

      {/* Step title cards */}
      <div className='grid grid-cols-3 gap-2'>
        {STEPS.map((s, i) => {
          const isActive = i === questionnaireStep;
          const isComplete = s.questions.every((_, qi) => questionnaireData[`${s.key}_${qi}`] !== undefined);
          return (
            <button
              key={s.key}
              onClick={() => {
                if (isComplete || i < questionnaireStep) {
                  setCurrentQ(0);setQuestionnaireStep(i);
                }
              }}
              className={`p-3 rounded-xl border text-center transition-all ${
                isActive
                  ? 'bg-emerald-50 border-emerald-300'
                  : isComplete
                  ? 'bg-gray-50 border-emerald-200 hover:bg-emerald-50'
                  : 'bg-gray-50 border-gray-200 opacity-60'
              }`}
            >
              <p className={`text-xs font-medium ${isActive ? 'text-emerald-700' : 'text-gray-600'}`}>
                {(lang==='ar'?'القسم ':'Section ')+(i+1)}
              </p>
              <p className='text-[10px] text-gray-400 mt-1'>
                {isComplete
                  ? '✓'
                  : `${s.questions.filter((_, qi) => questionnaireData[`${s.key}_${qi}`] !== undefined).length}/${s.questions.length}`
                }
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}