import {useState} from 'react'
import {Bell,CheckCheck,Mail,MessageCircle} from 'lucide-react'
import type {Row,Channel,Notice} from '@/lib/remote'
import './communications.css'
const channels={portal:['البوابة فقط','Portal only'],email:['البريد الإلكتروني','Email'],whatsapp:['واتساب','WhatsApp']}
const events={published:['نشر التقرير','Published'],opened:['فتح التقرير','Opened'],acknowledged:['تأكيد الاستلام','Acknowledged'],withdrawn:['سحب التقرير','Withdrawn'],preference:['تحديث التفضيل','Preference updated']}
const stamp=(value:string,i:number)=>new Date(value).toLocaleString(i?'en-GB':'ar-SA-u-ca-gregory',{timeZone:'Asia/Riyadh',dateStyle:'medium',timeStyle:'short'})
function notices(r:Row){
 const s=r.state,now=Date.now(),day=86400000
 if(!s.consent||s.closed)return []
 const items:{kind:string,label:string[],when:string}[]=[]
 if(s.release)items.push(s.ack?{kind:'done',label:events.acknowledged,when:s.ack}:
  {kind:'waiting',label:now-Date.parse(s.release.date)>=2*day?['تذكير بالاستلام مستحق','Acknowledgment reminder due']:s.opened?['فُتح بانتظار التأكيد','Opened · awaiting acknowledgment']:['بانتظار فتح التقرير','Awaiting report opening'],when:s.opened||s.release.date})
 for(const date of r.appointments??[])if(Date.parse(date)>now&&Date.parse(date)<=now+day)items.push({kind:'visit',label:['موعد خلال ٢٤ ساعة','Appointment within 24 hours'],when:date})
 if(!s.patient.submitted&&now-Date.parse(s.consent)>=2*day)items.push({kind:'form',label:['استبيان غير مكتمل','Questionnaire pending'],when:s.consent})
 return items
}
type Action=(a:Record<string,unknown>)=>void
export function Center({rows,i,mask,pick}:{rows:Row[],i:number,mask:boolean,pick:(id:string)=>void}){
 const t=(a:string,b:string)=>i?b:a
 const [tab,filter]=useState('waiting')
 const items=rows.flatMap(r=>notices(r).map(n=>({...n,r}))).sort((a,b)=>a.when.localeCompare(b.when))
 const tabs=[['waiting',t('بانتظار الاستلام','Pending receipt')],['visit',t('المواعيد','Appointments')],['form',t('الاستبيانات','Forms')],['done',t('تم الاستلام','Acknowledged')]]
 const shown=items.filter(x=>x.kind===tab)
 return <details className="tycomm" data-testid="communication-center">
 <summary><Bell size={17}/> {t('مركز التواصل','Communication Center')} · {items.filter(x=>x.kind!=='done').length} {t('تنبيهات نشطة','active alerts')}</summary>
 <div className="commtabs">{tabs.map(([id,label])=><button key={id} aria-pressed={tab===id} onClick={()=>filter(id)}>{label} ({items.filter(n=>n.kind===id).length})</button>)}</div>
 <small>{t('توقيت الرياض · التنبيهات داخل البوابة فقط','Riyadh time · Portal notifications only')}</small>
 <div className="commqueue">{shown.map(({r,label,when},j)=><button key={j} onClick={()=>pick(r.id)}>
 <strong>{mask?'#'+r.id.slice(-6):r.label}</strong><span>{label[i]}</span><small>{stamp(when,i)}</small><b>{t('فتح الملف','Open record')}</b></button>)}</div>
 {!shown.length&&<p>{t('لا توجد تنبيهات في هذه الفئة','No alerts in this category')}</p>}
 <details><summary><MessageCircle size={16}/> <Mail size={16}/> {t('معاينة رسائل واتساب والبريد','WhatsApp and email previews')}</summary>
 <p>{t('طيفا · لديك تحديث جديد. سجّل الدخول إلى بوابة الأسرة للاطلاع عليه.','Tayfa · An update is available. Sign in to your family portal to view it.')}</p>
 <bdi>https://asd.hamawi.org/</bdi><small>{t('معاينة فقط. لم يتم إرسال أي رسالة.','Preview only. No message sent.')}</small></details>
 </details>
}
export function Receipt({row,i,send}:{row:Row,i:number,send?:Action}){
 const s=row.state,t=(a:string,b:string)=>i?b:a
 const [choice,select]=useState<Channel>(s.channel??'portal')
 const channel=s.channel??'portal'
 if(!s.consent||s.closed)return null
 if(!send)return <details className="tycomm" data-testid="comm-history"><summary><Bell size={16}/> {t('سجل التواصل','Communication history')} · {s.release?events[s.ack?'acknowledged':s.opened?'opened':'published'][i]:channels[channel][i]}</summary>
 <small>{t('التفضيل','Preference')} · {channels[channel][i]} · {t('الإرسال الخارجي معطّل','External sending disabled')}</small>
 {[...(s.history??[])].reverse().map((n:Notice,j)=><p key={j}>{events[n.kind][i]} {n.channel&&channels[n.channel][i]} · {stamp(n.at,i)}</p>)}</details>
 return <section className="tycomm" data-testid="guardian-inbox">
 <strong><Bell size={16}/> {t('تنبيهات الأسرة','Family notifications')}</strong>
 {notices(row).filter(n=>n.kind!=='done').map((n,j)=><p key={j}>{n.label[i]} · {stamp(n.when,i)} ({t('الرياض','Riyadh')})</p>)}
 {s.release&&(s.ack?<p role="status"><CheckCheck size={18}/>{t('تم تأكيد الاستلام','Receipt confirmed')} · {stamp(s.ack,i)}</p>:<button data-testid="receipt-action" onClick={()=>send({op:s.opened?'acknowledge':'opened',releaseDate:s.release?.date})}>{s.opened?t('أؤكد استلام التقرير','Acknowledge receipt'):t('فتح تقرير الأسرة','Open family report')}</button>)}
 <details><summary>{t('تفضيل التنبيهات لهذا التقييم','Notification preference for this assessment')} · {channels[channel][i]}</summary>
 <form onSubmit={e=>{e.preventDefault();send({op:'preference',channel:choice,optIn:new FormData(e.currentTarget).has('optIn')})}}>
 <select aria-label={t('القناة','Channel')} value={choice} onChange={e=>select(e.target.value as Channel)}>{(Object.keys(channels) as Channel[]).map(c=><option key={c} value={c}>{channels[c][i]}</option>)}</select>
 <small>{t('الإرسال الخارجي غير مفعّل. اختر البوابة فقط لإلغاء الاشتراك.','External sending is off. Choose portal only to opt out.')}</small>
 {choice!=='portal'&&<label key={choice}><input required name="optIn" type="checkbox"/> {t('أوافق على استقبال إشعارات عامة عبر ','I agree to receive generic notifications via ')}{channels[choice][i]}</label>}
 <button disabled={choice===channel}>{t('حفظ التفضيل','Save preference')}</button>
 </form></details></section>
}