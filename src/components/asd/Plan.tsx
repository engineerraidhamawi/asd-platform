import {type SharedGoal,domains,riyadhDay,type State} from '@/lib/remote'
import './plan.css'

type Props={s:State,i:number,send?:(a:Record<string,unknown>)=>void}
export default function Plan({s,i,send}:Props){
 const t=(a:string,b:string)=>i?b:a
 const goals=s.goals??[]
 const today=riyadhDay(new Date().toISOString())
 const weekly=(n:number)=>t(n+' مرات أسبوعياً',n+' times per week')
 if(!send){
  const list:(SharedGoal|{exercise:number,weekly:number,title?:never})[]=s.sharedGoals??s.schedule??[]
  if(!list.length)return null
  return <section className="typlan" data-testid="shared-plan"><h3>{t('خطة الأسبوع','Weekly plan')}</h3>
   {list.map(g=><div className="goalbox" key={g.exercise}><strong>{domains[g.exercise][i]} · {weekly(g.weekly)}</strong>
   {g.title!==undefined&&<><p dir="auto">{g.title}</p><small>{t('الهدف','Target')} <bdi>{g.target}/{g.trials}</bdi> · {t('المراجعة','Review')} <bdi>{g.due}</bdi></small></>}</div>)}</section>
 }
 const active=goals.filter(g=>!g.closed)
 return <section className="typlan" data-testid="specialist-plan">
 <h3>{t('خطة التدخل النمائي الفردية','Individual developmental intervention plan')}</h3>
 <div className="goalstats"><span>{t('أهداف نشطة','Active')} <b>{active.length}</b></span><span>{t('حان موعد المراجعة','Due for review')} <b>{active.filter(g=>g.due<=today).length}</b></span><span>{t('مشتركة','Shared')} <b>{active.filter(g=>g.shared).length}</b></span></div>
 <details key={goals.length}><summary>{t('إضافة هدف قابل للقياس','Add measurable goal')}</summary>
 <form data-testid="add-goal" onSubmit={e=>{
  e.preventDefault()
  const f=new FormData(e.currentTarget)
  const num=(k:string)=>Number(f.get(k))
  send({op:'goal',title:f.get('title'),due:f.get('due'),exercise:num('exercise'),weekly:num('weekly'),trials:num('trials'),baseline:num('baseline'),target:num('target')})
 }}>
 <label>{t('السلوك المتوقع وشروط النجاح','Observable goal and success criteria')}<input name="title" required maxLength={240} placeholder={t('مثال: يطلب الماء بالبطاقة دون تلميح','Example: Request water with a card without prompting')}/></label>
 <div className="goalgrid"><label>{t('التمرين','Exercise')}<select name="exercise">{domains.map((d,k)=><option key={k} value={k}>{d[i]}</option>)}</select></label>
 <label>{t('مرات أسبوعياً','Times per week')}<input type="number" name="weekly" required min={1} max={7}/></label>
 <label>{t('عدد الفرص في كل قياس','Opportunities per check')}<input type="number" name="trials" min={1} max={100} required/></label>
 <label>{t('نجاحات البداية','Baseline successes')}<input type="number" name="baseline" required min={0} max={99}/></label>
 <label>{t('النجاحات المستهدفة','Target successes')}<input type="number" name="target" required min={1} max={100}/></label>
 <label>{t('موعد المراجعة','Review date')}<input type="date" name="due" required min={today}/></label></div>
 <small>{t('يجب أن يتجاوز الهدف خط البداية وألا يتجاوز عدد الفرص.','Target must exceed baseline and stay within the opportunity count.')}</small>
 <button>{t('حفظ هدف خاص','Save private goal')}</button></form></details>
 {goals.map((g,index)=>{
 const current=g.reviews.at(-1)?.value??g.baseline
 return <div key={index} className="goalbox" data-testid="goal-card">
 <strong dir="auto">{g.title}</strong>
 <p>{domains[g.exercise][i]} · {weekly(g.weekly)} · {g.closed?t('مغلق','Closed'):g.shared?t('مشترك','Shared'):t('خاص','Private')}</p>
 {!g.closed&&<b style={{color:g.due<=today?'#993e11':'#16635e'}}>{t('المراجعة','Review')} <bdi>{g.due}</bdi></b>}
 <div className="goalgrid">{[g.baseline,current,g.target].map((x,k)=><div key={k}>{[t('البداية','Baseline'),t('الحالي','Current'),t('الهدف','Target')][k]} <bdi>{x}/{g.trials}</bdi><progress aria-label={String(x)+' / '+g.trials} max={g.trials} value={x}/></div>)}</div>
 {g.reviews.length>0&&<details><summary>{t('سجل المتابعة الخاص','Private review history')} ({g.reviews.length})</summary>
 {g.reviews.map((r,j)=><p key={j}><bdi>{riyadhDay(r.at)} · {r.value}/{g.trials}</bdi> — {r.note}</p>)}</details>}
 {!g.closed&&<>
 <details key={g.reviews.length}><summary>{t('تسجيل متابعة','Record follow-up')}</summary>
 <form data-testid="followup" onSubmit={e=>{
  e.preventDefault()
  const f=new FormData(e.currentTarget)
  send({op:'followup',index,value:Number(f.get('value')),note:f.get('note'),due:f.get('due'),finish:f.has('finish')})
 }}>
 <label>{t('عدد النجاحات','Successes')} / {g.trials}<input name="value" type="number" min={0} max={g.trials} required/></label>
 <label>{t('ملاحظة الأخصائي الخاصة','Private specialist note')}<textarea name="note" maxLength={1000} required/></label>
 <label>{t('المراجعة التالية إن استمر الهدف','Next review if continuing')}<input name="due" type="date" min={today} required/></label>
 <label><input type="checkbox" name="finish" onChange={e=>{const el=e.currentTarget.form!.elements.namedItem('due') as HTMLInputElement;el.disabled=e.currentTarget.checked}}/>{t('إغلاق الهدف','Close goal')}</label>
 {g.shared&&<small>{t('يوقف الحفظ مشاركة الهدف لحين إعادة اعتماده.','Saving pauses sharing until you approve this goal again.')}</small>}
 <button>{t('حفظ المتابعة','Save follow-up')}</button></form></details>
 {g.shared?<button onClick={()=>send({op:'hideGoal',index})}>{t('إيقاف مشاركة الهدف','Stop sharing goal')}</button>:!s.release?<small>{t('انشر تقرير الأسرة أولاً لمشاركة الهدف.','Publish a family summary before sharing this goal.')}</small>:active.some(x=>x.shared&&x.exercise===g.exercise)?<small>{t('هذا التمرين مشترك ضمن هدف آخر.','Another shared goal uses this exercise.')}</small>:
 <form data-testid="share-goal" onSubmit={e=>{e.preventDefault();send({op:'shareGoal',index,confirmed:true})}}>
 <label><input type="checkbox" required/>{t('أوافق على مشاركة الهدف والموعد مع الأسرة. يرى الطالب المرتبط التمرين وتكراره فقط.','Share goal, target and review date with family. The linked student sees only the exercise and frequency.')}</label>
 <button>{t('اعتماد ومشاركة الهدف','Approve and share goal')}</button></form>}
 </>}
 </div>})}
 </section>
}