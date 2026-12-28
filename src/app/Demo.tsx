'use client'
import {useAppStore} from '@/store/useAppStore'
import {useLanguage} from '@/hooks/useLanguage'
import {ConsentView} from '@/components/asd/ConsentView'
import {QuestionnaireView} from '@/components/asd/QuestionnaireView'
import {ResultsView} from '@/components/asd/ResultsView'
import {useState} from "react"
function Legacy(){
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

type Pair=[string,string]
const domains:Pair[]=[['Asking for help','طلب المساعدة'],['Joining a shared activity','المشاركة في نشاط مشترك'],['Moving between activities','الانتقال بين الأنشطة'],['Taking a break from noise','أخذ استراحة من الضوضاء']]
const levels:Pair[]=[['Independently','بشكل مستقل'],['With support','مع دعم'],['Not observed','لم تُتح فرصة للملاحظة']]
const supports:Pair[]=[['Picture cue','إشارة مصوّرة'],['Extra time','وقت إضافي'],['Quiet space','مكان هادئ'],['Adult example','مثال من شخص بالغ']]
const tasks:Pair[]=[['Choose a break','اختر استراحة'],['Build a pattern','أكمل النمط'],['Plan a garden','خطط لزراعة نبتة']]
const prompts:Pair[]=[['What would you like to do after playing?','ماذا تحب أن تفعل بعد اللعب؟'],['What shape would you put next?','أي شكل تضع بعد ذلك؟'],['What would you do first to grow a plant?','ماذا تفعل أولاً لزراعة نبتة؟']]
const choices:Pair[][]=[[['Read','القراءة'],['Rest','الراحة'],['Draw','الرسم']],[['Circle','دائرة'],['Square','مربع'],['Triangle','مثلث']],[['Pick fruit','أقطف الثمار'],['Plant a seed','أزرع بذرة'],['Water','أسقي النبتة']]]
const icons=[['📖','☁️','✏️'],['●','■','▲'],['🍎','🌱','💧']]
const blank=()=>[-1,-1,-1,-1]
export default function Demo({tour=false}:{tour?:boolean}={}){
 const [en,language]=useState(false),[page,go]=useState(0),[home,H]=useState(blank),[school,S]=useState(blank),[play,P]=useState(()=>[-1,-1,-1]),[step,G]=useState(0),[paused,pause]=useState(false),[allowed,allow]=useState(false),[plan,planSet]=useState(-1),[old,legacy]=useState(false)
 const t=(a:string,b:string)=>en?a:b, tr=(v:Pair)=>v[en?0:1]
 const tabs=[t('Overview','نظرة عامة'),t('Family','الأسرة'),t('Teacher','المعلم'),t('Child','الطفل'),t('Clinical review','المراجعة السريرية')]
 const count=(a:number[])=>a.filter(v=>v>=0).length
 const label=(x:number)=>x<0?t('No entry','لم يُسجّل'):x>2?tr(levels[1])+' · '+tr(supports[x-3]):tr(levels[x])
 const change=(a:number[],i:number,v:number)=>a.map((n,k)=>k===i?v:n)
 function reset(example=false){H(example?[0,0,4,2]:blank());S(example?[3,0,3,5]:blank());P([-1,-1,-1]);G(0);pause(false);allow(false);planSet(-1);go(example?4:0)}
 function move(n:number){go(n);pause(false)}
 const child=page===3&&step<3&&allowed
 const current=page===1?home:school
 if(old&&!tour)return <><button onClick={()=>legacy(false)} style={{padding:16}}>{t('Return to school preview','العودة إلى تجربة المدرسة')}</button><Legacy/></>
 return <main className="sc" dir={en?'ltr':'rtl'} lang={en?'en':'ar'}>
 <style>{css}</style>
 <header><div className="frame line"><strong><img className="tayfa-head" alt="طيفا TAYFA" src="/tayfa-reverse.svg" width="96"/> {t('School & family','المدرسة والأسرة')}</strong><div className="line"><button onClick={()=>language(!en)}>{en?'العربية':'English'}</button>{!child&&<button onClick={()=>reset()}>{t('Clear demo','مسح التجربة')}</button>}</div></div></header>
 <div className="frame">
 <div className="note">{t('Fictional case only · No data saved · Observation, not diagnosis','حالة افتراضية فقط · لا تُحفظ البيانات · للملاحظة دون تشخيص')}</div>
 {!child&&<nav>{tabs.map((v,i)=><button key={i} aria-pressed={page===i} onClick={()=>move(i)}>{v}</button>)}</nav>}
 {page===0&&<>
 <section className="hero"><div><small>{t('SCHOOL OBSERVATIONS    /    01','الملاحظات المدرسية    /    01')}</small><h1>{t('One child, different settings','طفل واحد في بيئات مختلفة')}</h1><p>{t('Explore what helps Noor participate at home and at school. Compare observations before planning support.','اكتشف ما يساعد نور على المشاركة في المنزل والمدرسة. قارن الملاحظات قبل التخطيط للدعم.')}</p>
 <button className="primary" onClick={()=>move(1)}>{t('Start with family','ابدأ مع الأسرة')}</button> <button onClick={()=>reset(true)}>{t('Load example comparison','تحميل مثال للمقارنة')}</button></div>
 <aside><b>{t('Noor (8 years)','نور (٨ سنوات)')}</b><p>{t('Enjoys drawing and growing plants. Uses speech and picture cards.','تحب الرسم وزراعة النباتات. تتواصل بالكلام والبطاقات المصوّرة.')}</p><small>{t('FICTIONAL PROFILE','ملف افتراضي')}</small></aside></section>
 <div className="cards">{[home,school,play].map((a,i)=><button key={i} className="card" onClick={()=>move(i+1)}><small>0{i+1}</small><h2>{tabs[i+1]}</h2><p>{[t('Home routines','الروتين المنزلي'),t('Classroom activities','الأنشطة الصفية'),t('Three guided activities','ثلاثة أنشطة بإشراف بالغ')][i]}</p><progress value={count(a)} max={a.length}/><bdi>{count(a)} / {a.length}</bdi> {t('recorded','مسجّلة')}</button>)}</div>
 <div className="line">{tour?<a href="/" className="underline">{t("Return to TAYFA","العودة إلى المنصة")}</a>:<button onClick={()=>legacy(true)}>{t('Previous intake preview','تجربة الاستبيان السابقة')}</button>}<button className="primary" onClick={()=>move(4)}>{tabs[4]}</button></div></>}
 {(page===1||page===2)&&<section><small>{t('NOOR  /  PAST TWO WEEKS','نور  /  الأسبوعان الماضيان')}</small><h1>{page===1?t('At home','في المنزل'):t('At school','في المدرسة')}</h1>
 <p>{t('Choose what you observed in this setting. For support, select what helped. Leave unknown items blank.','اختر ما لاحظته في هذه البيئة. عند الحاجة للدعم اختر ما ساعد. اترك ما لا تعرفه فارغاً.')}</p>
 {domains.map((d,i)=><div className="item" key={i}><div className="line"><b>{tr(d)}</b><div>{levels.map((l,k)=><button key={k} aria-pressed={current[i]===k||k===1&&current[i]>2} onClick={()=>{(page===1?H:S)(change(current,i,current[i]===k?-1:k));planSet(-1)}}>{tr(l)}</button>)}</div></div>
 {(current[i]===1||current[i]>2)&&<div>{supports.map((l,k)=><button key={k} aria-pressed={current[i]===k+3} onClick={()=>{(page===1?H:S)(change(current,i,k+3));planSet(-1)}}>{tr(l)}</button>)}</div>}</div>)}
 <div className="line"><span><bdi>{count(current)} / 4</bdi> {t('recorded','مسجّلة')}</span><button className="primary" onClick={()=>move(page+1)}>{t('Continue','متابعة')} · {tabs[page+1]}</button></div></section>}

 {page===3&&<section className="play">
 {step===3?<><h1>{t('Thank you, Noor','شكراً يا نور')}</h1><button onClick={()=>{G(0);P([-1,-1,-1]);allow(false)}}>{t('Try again','إعادة الأنشطة')}</button><button onClick={()=>move(4)}>{t('Return to adult','العودة إلى المشرف')}</button></>:!allowed?<><h1>{t('Before starting','قبل البدء')}</h1><p>{t('An adult guides this fictional session. Offer a choice to participate. Allow pointing or spoken answers and stop on request. There is no timer or score.','يشرف شخص بالغ على الجلسة الافتراضية. المشاركة اختيارية. يمكن الإجابة بالإشارة أو بالكلام والتوقف في أي وقت. لا يوجد توقيت أو درجات.')}</p><button className="primary" onClick={()=>allow(true)}>{t('Simulate permission and assent','محاكاة موافقة ولي الأمر والطفل')}</button><button onClick={()=>move(4)}>{t('Decline','عدم المشاركة')}</button></>:<>
 {paused?<><h1>{t('Take your time','خذ وقتك')}</h1><button onClick={()=>pause(false)}>{t('Resume','متابعة')}</button></>:<>
 <small>{tr(tasks[step])} · <bdi>{step+1} / 3</bdi></small><h1>{tr(prompts[step])}</h1>
 {step===1&&<div className="pattern" dir="ltr" aria-label={t('Circle, square, circle, square','دائرة، مربع، دائرة، مربع')}>●　■　●　■　?</div>}
 <div className="cards">{choices[step].map((c,i)=><button key={i} aria-pressed={play[step]===i} onClick={()=>P(change(play,step,i))}><span aria-hidden>{icons[step][i]}</span>{tr(c)}</button>)}</div>
 <button disabled={play[step]<0} className="primary" onClick={()=>G(step+1)}>{t('Next','التالي')}</button><button onClick={()=>{P(change(play,step,3));G(step+1)}}>{t('Skip','تخطّي')}</button><button onClick={()=>pause(true)}>{t('Pause','استراحة')}</button></>}
 <button onClick={()=>{allow(false);pause(false);G(3)}}>{t('Stop','توقف')}</button></>}
 </section>}
 {page===4&&<section><div className="line"><h1>{t('Noor · clinical review','نور · المراجعة السريرية')}</h1><button onClick={()=>go(0)}>{tabs[0]}</button></div>
 <p>{t('Differences are prompts for discussion. An unobserved activity cannot be compared.','الاختلافات نقاط للنقاش. لا تُقارن الأنشطة التي لم تتح فرصة ملاحظتها.')}</p>
 <div className="table"><table><thead><tr>{[t('Situation','الموقف'),tabs[1],tabs[2],t('Review','المتابعة')].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>
 {domains.map((d,i)=>{const a=home[i],b=school[i],missing=a<0||b<0||a===2||b===2;return <tr key={i}><th>{tr(d)}</th><td>{label(a)}</td><td>{label(b)}</td><td><span className={missing?'':a===b?'same':'diff'}>{missing?t('Insufficient detail','معلومات غير كافية'):a===b?t('Similar','متشابه'):t('Explore context','استوضح السياق')}</span></td></tr>})}
 </tbody></table></div>
 <h2>{t('Activity choices','اختيارات الأنشطة')}</h2>
 {tasks.map((x,i)=><div key={i} className="line"><span>{tr(x)}</span><b>{play[i]<0?t('No entry','لم يُسجّل'):play[i]===3?t('Skipped','تم التخطي'):tr(choices[i][play[i]])}</b></div>)}
 <h2>{t('Next discussion · draft','النقاش القادم · مسودة')}</h2>
 {[t('Ask for another example','طلب مثال إضافي'),t('Discuss supports with family','مناقشة الدعم مع الأسرة'),t('Arrange specialist observation','ترتيب جلسة ملاحظة مع الأخصائي')].map((x,i)=><button key={i} aria-pressed={plan===i} onClick={()=>planSet(i)}>{x}</button>)}
 <p aria-live="polite">{[t('Which routine, setting and supports were present?','ما الروتين والبيئة ووسائل الدعم المتاحة؟'),t('Which supports would Noor like to try in both settings?','ما وسائل الدعم التي تفضل نور تجربتها في البيئتين؟'),t('Agree who will observe, in which setting and when to review.','حدّدوا من سيُجري الملاحظة وفي أي بيئة ومتى ستتم المراجعة.')][plan]}</p>
 </section>}
 </div></main>
}
const css=`
.sc{min-height:100vh;background:#f1f6f8;color:#153044;font:15px/1.6 "IBM Plex Sans Arabic",Segoe UI,sans-serif;padding-bottom:36px}
.sc .frame{width:min(1060px,94%);margin:auto}.sc .line{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.sc header{background:#102e40;color:white;padding:10px 0}.sc header bdi{font:700 23px Segoe UI,sans-serif;color:#60ddca;letter-spacing:2px}.sc .note{color:#456471;padding:12px 0;font-size:13px}
.sc button{padding:8px 14px;border:1px solid #d5e2e7;border-radius:9px;background:white;color:#174557;cursor:pointer;font-weight:600;margin:3px;min-height:42px}
.sc button:hover{border-color:#15927f}.sc button:focus-visible{outline:3px solid #e59f36;outline-offset:2px}.sc button[aria-pressed=true],.sc .primary{background:#006d64;color:white;border-color:#006d64}.sc button:disabled{opacity:.4;cursor:default}
.sc nav{display:flex;flex-wrap:wrap;margin-bottom:14px}.sc nav button{flex:1;white-space:nowrap}.sc section,.sc .card{background:white;border:1px solid #dae6ea;border-radius:17px;padding:clamp(16px,3vw,32px);box-shadow:0 5px 24px #16384605}
.sc .hero{display:grid;grid-template-columns:1.8fr 1fr;gap:32px;align-items:center;background:linear-gradient(117deg,#fff 46%,#e0f3ef)}
.sc aside{background:#103d49;border-radius:15px;color:white;padding:22px}.sc aside p,.sc aside small{color:#c5e8e2}
.sc h1{font-size:clamp(22px,3vw,32px);font-weight:700;margin:5px 0}.sc h2{font-size:19px;font-weight:700;margin:17px 0 6px}.sc p{margin:2px 0 17px;color:#486373}.sc small{font-weight:700;color:#087267}
.sc .cards{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:16px 0}.sc .card{text-align:start;margin:0;font-weight:400;padding:20px}.sc .card h2{margin:3px 0}.sc progress{display:block;width:100%;height:9px;accent-color:#008377;margin:6px 0}
.sc .item{border-top:1px solid #e0e9ed;padding:13px 0}.sc .play{text-align:center;padding-block:48px}.sc .play .cards button{min-height:155px;font-size:20px}.sc .play span,.sc .pattern{display:block;font:44px/1.7 Arial;color:#08786f}
.sc .table{overflow:auto}.sc table{width:100%;text-align:start;font-size:14px}.sc td,.sc th{text-align:start;padding:12px 9px;border-bottom:1px solid #dce7eb}.sc thead{background:#edf4f6}.sc .same,.sc .diff{display:inline-block;padding:4px 9px;border-radius:7px;color:#00645c;background:#e0f6f0}.sc .diff{color:#845306;background:#fff2d7}
@media(max-width:660px){.sc .hero,.sc .cards{grid-template-columns:1fr;gap:10px}.sc button{padding:7px 9px}.sc .play .cards button{min-height:72px}.sc .play span{display:inline;margin:10px;font-size:32px}.sc .pattern{font-size:26px}.sc th,.sc td{padding:6px 3px;font-size:12px}.sc header strong{font-size:13px}.sc .play{padding-block:20px}}
`
