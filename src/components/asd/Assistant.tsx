import {sampleFacts,validPlans} from '@/lib/fictionalSession'
import {useEffect,useRef,useState} from 'react'
import {domains,options,type Answer} from '@/lib/remote'

type Session={prompt:(text:string,options:object)=>Promise<string>,destroy:()=>void}
type Model={availability:(config:object)=>Promise<string>,create:(config:object)=>Promise<Session>}
type Props={answers:Answer[],prior:Answer[],targets:(string|null)[],i:number,insert:(notes:string,plan:string)=>void}

// Compare activity records within the fictional example only. No population norms.
function rank({answers,prior,targets}:Props){
 const rows=answers.flatMap((a,j)=>{
  const b=prior[j]
  if(!targets[j]||!options[j]?.includes(a.value)||!options[j].includes(b?.value)||
    typeof a.seconds!=='number'||typeof b?.seconds!=='number'||!a.attempts||!a.help)return []
  const seconds=a.seconds,previous=b.seconds,choices=a.attempts,help=a.help,match=targets[j]===a.value
  return [{j,seconds,previous,choices,help,match,features:[seconds-previous,choices,Number(help!=='none'),Number(!match)]}]
 })
 if(rows.length<4)return []
 const scales=rows[0].features.map((_,k)=>{
  const col=rows.map(r=>r.features[k])
  return Math.max(1,Math.max(...col)-Math.min(...col))
 })
 return rows.map(a=>{
  const distances=rows.filter(b=>a.j!==b.j).map(b=>Math.hypot(...a.features.map((v,k)=>(v-b.features[k])/scales[k]))).sort((a,b)=>a-b)
  return {...a,distance:(distances[0]+distances[1]+distances[2])/3}
 }).sort((a,b)=>b.distance-a.distance||a.j-b.j)
}

export default function Assistant(props:Props){
 const {i,insert}=props,t=(ar:string,en:string)=>i?en:ar
 const rows=rank(props)
 const [selected,select]=useState<number|null>(null)
 const [mode,set]=useState('idle')
 const [strategy,choose]=useState(0)
 const controller=useRef<AbortController|null>(null)
 useEffect(()=>()=>controller.current?.abort(),[])
 const row=rows.find(r=>r.j===selected)??rows[0]
 if(!row)return <p>{t('لا تتوفر أربعة أنشطة متقابلة.','Fewer than four comparable activities.')}</p>
 const name=domains[row.j][i]
 const aid=row.help==='hint'?t('تلميح','hint'):row.help==='assisted'?t('مساعدة','assisted'):t('دون مساعدة','unaided')
 const evidence=t('النشاط '+(row.j+1)+' · '+name+' — '+(row.match?'طابقت الإجابة الهدف':'لم تطابق الإجابة الهدف')+'، عدد الاختيارات '+row.choices+' ('+aid+'). الزمن السابق '+row.previous+' ث والحالي '+row.seconds+' ث.',
 'Activity '+(row.j+1)+' · '+name+' — '+(row.match?'target matched':'target missed')+'. Selections '+row.choices+' ('+aid+'). Previous time '+row.previous+' s, current '+row.seconds+' s.')
 const plans=[
  ['Repeat with the same instructions and document conditions','أعِد النشاط بالتعليمات نفسها وسجّل ظروف الجلسة.','Repeat with the same instructions and document the setting.'],
  ['Check clarity of instructions before repeating','تحقق من وضوح التعليمات قبل إعادة النشاط وسجّل عدد الاختيارات.','Check instruction clarity before repeating and record selection count.'],
  ['Document the exact cue and when it was given','سجّل نوع التلميح أو المساعدة وتوقيته عند إعادة النشاط.','Document the exact cue or help and its timing when repeating.']
 ].slice(0,row.help==='none'?2:3)
 const recommended=row.help!=='none'?2:row.choices>1||!row.match?1:0
 async function run(){
  const c=new AbortController()
  controller.current=c
  set('busy');select(row.j);choose(recommended)
  let session:Session|undefined
  const stop=setTimeout(()=>{if(!c.signal.aborted){c.abort();set('local')}},12000)
  try{
   try{
    const response=await fetch('/remote-demo/analysis',{credentials:'same-origin',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(3000)})
    const data=response.ok?await response.json():null
    if(c.signal.aborted)return
    const index=sampleFacts.findIndex(f=>f.j===row.j&&f.seconds===row.seconds&&f.previous===row.previous&&f.choices===row.choices&&f.help===row.help&&f.match===row.match)
    if(index>=0&&data?.source==='gateway'&&validPlans(data.plans)){
     choose(data.plans[index]);set('server');return
    }
   }catch{/* Offline or missing demo bundle. Keep the local path. */}
   if(c.signal.aborted)return
   const model=(window as Window & {LanguageModel?:Model}).LanguageModel
   const cfg={expectedInputs:[{type:'text',languages:['en']}],expectedOutputs:[{type:'text',languages:['en']}]}
   if(!model||await model.availability(cfg)!=='available'||c.signal.aborted)throw Error()
   session=await model.create({...cfg,signal:c.signal})
   if(c.signal.aborted)return
   const facts={activity:domains[row.j][1],matched:row.match,choices:row.choices,help:row.help,currentSeconds:row.seconds,priorSeconds:row.previous}
   const prompt='Choose one observation procedure for this fictional activity. Focus on the recorded assistance and number of selections. No clinical judgments. Return only the zero-based option index. '+JSON.stringify({facts,options:plans.map(p=>p[0])})
   const result=await session.prompt(prompt,{signal:c.signal,responseConstraint:{type:'integer',enum:plans.map((_,j)=>j)}})
   const id=JSON.parse(result)
   if(!Number.isInteger(id)||!plans[id])throw Error()
   if(!c.signal.aborted){choose(id);set('model')}
  }catch{if(!c.signal.aborted)set('local')}
  finally{clearTimeout(stop);session?.destroy()}
 }
 return <div className="tyassistant" data-testid="assistant">
 <div className="inshead"><b>{t('مساعد طيفا','Tayfa assistant')}</b><small>{t('مثال افتراضي فقط','Fictional example only')}</small></div>
 {mode==='idle'?<button type="button" onClick={run}>{t('تحليل الجلسة','Analyze session')}</button>:mode==='busy'?<p role="status">{t('جارٍ تحليل المثال…','Analyzing example…')}</p>:<>
 <small role="status" data-testid="method">{mode==='server'?t('اقتراح نموذج الخادم · مثال مُعد مسبقاً','Server model · Precomputed example'):mode==='manual'?t('اختيار يدوي','Manual selection'):mode==='model'?t('ترتيب محلي واقتراح من نموذج اللغة على الجهاز','Local ranking and on-device language model suggestion'):t('ترتيب محلي واقتراح بالقواعد دون نموذج لغوي','Local ranking and rule-based suggestion without a language model')}</small>
 <label>{t('الأنشطة مرتبة حسب اختلاف الاستجابة','Activities by response differences')}
 <select value={row.j} onChange={e=>{select(Number(e.target.value));choose(0);set('manual')}}>{rows.map(r=><option key={r.j} value={r.j}>{r.j+1} · {domains[r.j][i]}</option>)}</select></label>
 {mode==='manual'&&<button type="button" onClick={run}>{t('اقتراح متابعة','Suggest follow-up')}</button>}<p data-testid="evidence">{evidence}</p>
 <small>{t('نقارن كل نشاط بأقرب ثلاثة أنشطة حسب تغيّر الزمن وعدد الاختيارات والدعم والمطابقة. الترتيب للمراجعة فقط ولا يقيس النمو أو الشدة.','Each activity is compared with three nearest activities by timing change, selections, support and target match. Review order does not measure development or severity.')}</small>
 <p><b>{t('متابعة مقترحة','Suggested follow-up')}</b> · {plans[strategy][i+1]}</p>
 <button type="button" data-testid="accept-evidence" onClick={()=>insert(evidence,name+' — '+plans[strategy][i+1])}>{t('نقل للحقول الفارغة للمراجعة','Use in empty draft fields')}</button>
 <button type="button" className="tyquiet" onClick={()=>{select(null);set('idle')}}>{t('تجاهل','Dismiss')}</button>
 </>}
 </div>
}