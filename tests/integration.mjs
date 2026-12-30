import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {setTimeout as pause} from 'node:timers/promises'
import {PrismaClient} from '@prisma/client'
import bcrypt from 'bcryptjs'
import {STEPS} from '../src/lib/questions.ts'
import {randomUUID} from 'node:crypto'
assert.equal(new URL(process.env.DATABASE_URL).hostname,'127.0.0.1')
assert.equal(new URL(process.env.DATABASE_URL).pathname,'/intake_test')
const db = new PrismaClient()
const origin='http://127.0.0.1:3321'
const app=spawn(process.execPath,['node_modules/next/dist/bin/next',process.env.INTAKE_DEV?'dev':'start','-H','127.0.0.1','-p','3321'],{stdio:'inherit'})
const password=randomUUID()
async function request(path,cookie='',body,method=body?'POST':'GET',status=200){
  const r=await fetch(origin+'/api/'+path,{method,headers:{origin,cookie,'content-type':'application/json'},body:JSON.stringify(body)})
  if(status)assert.equal(r.status,status,path+' returned '+r.status)
  return r
}
try {
  for(let n=0;n<60;n++){
    if(await fetch(origin).catch(()=>null))break
    await pause(500)
  }
  const hash=await bcrypt.hash(password,10)
  const accounts={}
  for(const role of ['doctor','patient','monitor','admin','student','school']){
    const email=(role==='doctor'?'sam':role)+'@example.invalid'
    const user=await db.user.create({data:{name:role==='doctor'?'Sam':role,role,email,password:hash}})
    const r=await request('auth/login','',{email,password})
    const cookie=r.headers.get('set-cookie').split(';')[0]
    const me=(await (await request('auth/me',cookie)).json()).user
    assert.equal(me.id,user.id)
    assert.ok(!('password' in me))
    accounts[role]={cookie,id:user.id}
  }
  const {doctor,patient,monitor,admin}=accounts
  const student=accounts.student
  for(const route of ['patients','sessions','results','users','care','stats','assessments','questions'])await request(route,student.cookie,undefined,'GET',403)
  await request('training',patient.cookie,undefined,'GET',403)
  await request('training',admin.cookie,{learnerId:student.id,tutorId:doctor.id},'POST',403)
  await db.trainingTask.createMany({data:[0,1,2].map(lesson=>({learnerId:student.id,tutorId:doctor.id,lesson}))})
  const email='fixture@example.invalid'
  const extra=(await (await request('auth/register',admin.cookie,{name:'Fixture',role:'doctor',email,password},'POST',201)).json()).user
  const other=(await request('auth/login','',{email,password})).headers.get('set-cookie').split(';')[0]
  for(const route of ['patients','sessions?mode=reports','results','assessments','care','training','stats','questions','audit-logs','school'])await request(route,admin.cookie,undefined,'GET',403)
  for(const actor of [patient,doctor,student,monitor]){
    await request('users',actor.cookie,{id:extra.id,suspended:true},'PATCH',403)
    await request('auth/register',actor.cookie,{},'POST',403)
  }
  for(const patch of [{id:admin.id,role:'doctor'},{id:extra.id,password},{id:extra.id,email:'changed@example.invalid'}])await request('users',admin.cookie,patch,'PATCH',403)
  await request('users',admin.cookie,{id:extra.id,name:'Renamed'},'PATCH')
  assert.ok((await (await request('users',admin.cookie)).json()).every(u=>!('_count'in u)&&!('password'in u)))
  const assigned=await (await request('training',student.cookie)).json()
  assert.equal(assigned.tasks.length,3)
  assert.equal(assigned.people.length,0)
  const id=assigned.tasks[0].id
  await request('training',student.cookie,{id,feedback:'invalid'},'POST',400)
  await request('training',doctor.cookie,{id,feedback:'Check the source'})
  assert.equal((await (await request('training',student.cookie,{id,answers:[0,0]})).json()).score,50)
  await request('training',student.cookie,{id,answers:[1,0]})
  await request('training',student.cookie,{id,answers:[1,0]},'POST',403)
  await request('users',doctor.cookie,undefined,'GET',403)
  await request('users',admin.cookie)
  await request('patients',monitor.cookie,undefined,'GET',403)
  await request('stats',monitor.cookie)
  await request('stats',doctor.cookie)
  await db.patient.createMany({data:Array.from({length:26},(_,i)=>({name:'Synthetic '+i,createdById:doctor.id,age:5}))})
  const first=await request('patients',doctor.cookie)
  assert.equal(first.headers.get('x-more'),'true')
  assert.equal((await first.json()).length,25)
  assert.equal((await (await request('patients?page=1',doctor.cookie)).json()).length,1)
  await request('patients',patient.cookie,{name:'Denied',age:6},'POST',403)
  const record=await (await request('patients',other,{name:'Synthetic',age:6},'POST',201)).json()
  await db.patient.update({where:{id:record.id},data:{parentId:patient.id}})
  await request('sessions',patient.cookie,{patientId:record.id},'POST',403)
  await request('patients?id='+record.id,patient.cookie,{},'PUT',403)
  await request('assessments',patient.cookie,undefined,'GET',403)
    await request('patients/'+record.id,doctor.cookie,undefined,'GET',404)
  await request('patients/'+record.id,patient.cookie)
  const session=await (await request('sessions',other,{patientId:record.id},'POST',201)).json()
  assert.equal(session.consentedAt,null)
  const sessionId=session.id
  const rawData=Object.fromEntries(STEPS.flatMap(s=>s.questions.map((_,i)=>[s.key+'_'+i,s.scaleValues[0]])))
  const data={sessionId,type:'questionnaire',rawData}
  await request('assessments',other,data,'POST',409)
  await request('sessions',other,{sessionId,agreed:[true]},'PATCH',400)
  await request('sessions',other,{sessionId,agreed:Array(5).fill(true)},'PATCH')
  await request('assessments',other,{...data,rawData:{}},'POST',422)
  await request('sessions',monitor.cookie,undefined,'GET',403)
  assert.equal((await (await request('sessions',doctor.cookie)).json()).rows.length,0)
  const own=(await (await request('patients',doctor.cookie)).json())[0]
  const sid=(await (await request('sessions',doctor.cookie,{patientId:own.id},'POST',201)).json()).id
  const list=async mode=>(await (await request('sessions?mode='+mode,doctor.cookie)).json()).rows
  assert.equal((await list('queue'))[0].status,'pending')
  await request('sessions',doctor.cookie,{sessionId:sid,autosave:true,agreed:Array(5).fill(true)},'PATCH')
  assert.equal((await list('open'))[0].resumable,true)
  const draft={sessionId:sid,answers:{mchat_0:1},revision:0}
  await request('assessments',doctor.cookie,draft,'PATCH')
  await request('assessments',doctor.cookie,draft,'PATCH',409)
  await request('assessments',patient.cookie,draft,'PATCH',403)
  await request('assessments',doctor.cookie,{...draft,answers:{bad:3}},'PATCH',422)
  const restored=await (await request('assessments?draft=1&sessionId='+sid,doctor.cookie)).json()
  assert.deepEqual(restored.answers,draft.answers)
  await request('assessments',doctor.cookie,{...data,sessionId:sid,revision:0},'POST',409)
  await request('assessments',doctor.cookie,{...data,sessionId:sid,revision:1},'POST',201)
  assert.equal(await db.assessment.count({where:{type:'draft'}}),0)
  assert.equal((await list('reports&filter=review')).length,1)
  await request('sessions',doctor.cookie,{sessionId:sid},'PUT')
  assert.equal((await list('reports&filter=review')).length,0)
  assert.equal((await list('queue')).length,0)
  assert.equal((await list('reports'))[0].id,sid)
  assert.equal((await list('history')).length,1)
  const saves=await Promise.all([1,2].map(()=>request('assessments',other,data,'POST',0)))
  assert.deepEqual(saves.map(r=>r.status).sort(),[201,409])
  const path='assessments?sessionId='+sessionId
  assert.equal((await (await request(path,doctor.cookie)).json()).length,0)
  assert.equal((await (await request(path,other)).json()).length,1)
  assert.equal(await db.result.count(),0)
  const care='care?patientId='+record.id
  const link={patientId:record.id,doctorId:doctor.id,parentId:patient.id,verified:true}
  await request(care,doctor.cookie,undefined,'GET',404)
  await request('care',doctor.cookie,link,'PATCH',403)
  await request('care',admin.cookie,{...link,verified:false},'PATCH',403)
  await request('care',admin.cookie,link,'PATCH',403)
  await request('patients/'+record.id,admin.cookie,undefined,'GET',403)
  await request('patients?id='+record.id,admin.cookie,{name:'Denied'},'PUT',403)
  await request('assessments',admin.cookie,data,'POST',403)
  await request('users?id='+extra.id,admin.cookie,undefined,'DELETE',403)
  await request('users',admin.cookie,{id:extra.id,suspended:true},'PATCH')
  await request('auth/me',other,undefined,'GET',401)
  await request('auth/login','',{email,password},'POST',401)
  await request('users',admin.cookie,{id:extra.id,suspended:false},'PATCH')
  await request('auth/login','',{email,password})
  assert.equal(await db.assessment.count({where:{sessionId}}),1)
  assert.equal((await db.patient.findUniqueOrThrow({where:{id:record.id}})).name,'Synthetic')
  console.log('Account-only administration and clinical isolation passed')
  await db.patient.update({where:{id:record.id},data:{createdById:doctor.id}})
  await request(care,monitor.cookie,undefined,'GET',403)
  await request(care,admin.cookie,undefined,'GET',403)
  const add=(actor,kind,body,fields={},status=201)=>request('care',actor.cookie,{patientId:record.id,kind,body,...fields},'POST',status)
  const day=new Date().toISOString().slice(0,10)
  await add(patient,'publication','Denied',{},403)
  await add(doctor,'publication','Approved summary')
  await add(doctor,'note','PRIVATE')
  await add(patient,'note','invalid',{},403)
  await add(patient,'observation','Playing',{category:'play'})
  await add(doctor,'skill','',{category:'motor',level:'assisted',day})
  await add(doctor,'goal','Practice',{level:'practice'})
  await add(doctor,'appointment','Review',{day,level:'11:30'})
  await add(doctor,'achievement','New skill',{day})
  const task=await (await add(doctor,'activity','Read',{day,level:'10'})).json()
  await add(patient,'done','',{ref:task.id})
  await add(patient,'message','Family question')
  await add(doctor,'message','Response')
  const family=await (await request(care,patient.cookie)).json()
  assert.ok(!JSON.stringify(family).includes('PRIVATE'))
  assert.ok(family.entries.some(e=>e.kind==='skill'))
  const clinician=await (await request(care,doctor.cookie)).json()
  assert.ok(clinician.entries.some(e=>e.kind==='note'))
  assert.ok(clinician.entries.some(e=>e.kind==='done'))
  await request('care?patientId='+own.id,patient.cookie,undefined,'GET',404)
  await request('patients?id='+record.id,doctor.cookie,undefined,'DELETE',403)
  await request('patients?id='+record.id,admin.cookie,undefined,'DELETE',403)
  console.log('Care permissions and shared record passed')
  {
    const teacher=accounts.school
    const listRemote=async c=>(await request('remote',c)).json()
    const assign={op:'assign',patientId:record.id,verified:true,guardian:'patient@example.invalid',school:'school@example.invalid',student:'student@example.invalid'}
    for(const c of [admin,monitor])await request('remote',c.cookie,undefined,'GET',403)
    await request('patients',teacher.cookie,undefined,'GET',403)
    await request('remote',student.cookie,assign,'POST',403)
    await request('remote',doctor.cookie,{...assign,guardian:'school@example.invalid'},'POST',422)
    const {id:rid}=await (await request('remote',doctor.cookie,assign)).json()
    let rev=0
    const act=(c,op,extra={},status=200)=>request('remote',c.cookie,{id:rid,revision:status===200?rev++:rev,op,...extra},'POST',status)
    assert.equal((await listRemote(teacher.cookie)).length,0)
    await act(student,'supervise',{agree:true},422)
    await act(patient,'consent',{agree:true})
    await act(doctor,'review',{notes:'test',plan:'test'},422)
    await act(student,'answer',{index:0,value:'🍎'},422)
    await act(student,'supervise',{agree:true,band:'invalid'},422)
    await act(student,'supervise',{agree:true,band:'4-6'})
    const checkpoint={index:0,value:'🍎',seconds:4,attempts:1,help:'hint',quiet:true}
    await act(patient,'checkpoint',checkpoint,422)
    await act(student,'checkpoint',{...checkpoint,index:1},422)
    await act(student,'checkpoint',checkpoint)
    const resumed=(await listRemote(student.cookie))[0].state.student
    assert.equal(resumed.pending.value,'🍎')
    assert.ok(resumed.quiet&&resumed.band==='4-6'&&resumed.answers.length===0)
    for(const c of [patient,teacher,doctor])assert.equal((await listRemote(c.cookie))[0].state.student?.pending,undefined)
    console.log('Student checkpoint, pacing and draft isolation passed')
    await request('remote',patient.cookie,{id:rid,op:'answer',revision:0,index:0,value:'stale'},'POST',409)
    for(const [person,n] of [[patient,6],[teacher,4],[student,12]]){
      for(let index=0;index<n;index++)await act(person,'answer',{index,value:person===student?'skip':person===teacher?'class':'home',seconds:3,attempts:0,help:'none'})
      await act(person,'submit')
      await act(person,'back',{},422)
    }
    const schoolView=(await listRemote(teacher.cookie))[0].state
    assert.deepEqual(schoolView.patient.answers,[])
    assert.equal(schoolView.student,undefined)
    assert.equal((await listRemote(doctor.cookie))[0].state.student.answers.length,12)
    const verify=(who,code,status)=>request('remote',who.cookie,{op:'verify',code},'POST',status)
    const release={summary:'Family only',activities:[0,3],confirmed:true}
    const observation={mode:2,activity:3,seconds:31,note:'Specialist-only observation'}
    assert.equal((await listRemote(doctor.cookie))[0].profileKey,record.id)
    for(const who of [teacher,patient,student]){
      await act(who,'evidence',observation,422)
      assert.equal((await listRemote(who.cookie))[0].profileKey,undefined)
    }
    await act(doctor,'evidence',{...observation,seconds:-1},422)
    await act(doctor,'evidence',observation)
    assert.equal((await listRemote(doctor.cookie))[0].state.evidence[0].note,observation.note)
    for(const who of [teacher,patient,student])assert.equal((await listRemote(who.cookie))[0].state.evidence,undefined)
    console.log('Specialist profile keys and private evidence access passed')
    const goalData={title:'Request water',exercise:4,weekly:3,trials:5,baseline:1,target:4,due:'2099-01-02'}
    await act(doctor,'goal',goalData,422)
    await act(doctor,'publish',release,422)
    await act(doctor,'draft',{notes:'Draft only',plan:'hidden'})
    assert.equal((await listRemote(doctor.cookie))[0].state.draft.notes,'Draft only')
    for(const c of [patient,teacher,student]){
      assert.equal((await listRemote(c.cookie))[0].state.draft,undefined)
      await act(c,'draft',{notes:'replace',plan:'replace'},422)
    }
    await act(doctor,'review',{notes:'private',plan:'support'})
    await act(doctor,'review',{notes:'replace',plan:'replace'},422)
    assert.equal((await listRemote(patient.cookie))[0].state.report,undefined)
    assert.equal((await listRemote(doctor.cookie))[0].state.report.notes,'private')
    const clinicalCode=(await listRemote(doctor.cookie))[0].state.editions[0].id
    assert.equal((await (await verify(doctor,clinicalCode,200)).json()).edition.body,'private')
    for(const who of [patient,student,teacher,admin])await verify(who,clinicalCode,403)
    for(const c of [patient,teacher,student])await act(c,'publish',release,422)
    await act(doctor,'publish',{...release,confirmed:false},422)
    await act(doctor,'publish',{...release,activities:[12]},422)
    await act(doctor,'publish',release)
    await act(doctor,'publish',release,422)
    const family=(await listRemote(patient.cookie))[0].state
    assert.equal(family.release.summary,release.summary)
    const receipt={releaseDate:family.release.date}
    for(const c of [teacher,student,doctor]){
      await act(c,'opened',receipt,422)
      await act(c,'preference',{channel:'email',optIn:true},422)
    }
    await act(patient,'preference',{channel:'whatsapp'},422)
    await act(patient,'preference',{channel:'whatsapp',optIn:true})
    await act(patient,'preference',{channel:'portal'})
    await act(patient,'acknowledge',receipt,422)
    await act(patient,'opened',{releaseDate:'wrong'},422)
    await act(patient,'opened',receipt)
    await act(patient,'acknowledge',receipt)
    await act(patient,'acknowledge',receipt,422)
    const familyCode=(await listRemote(patient.cookie))[0].state.familyEdition
    const familyCopy=(await (await verify(patient,familyCode,200)).json()).edition
    assert.equal(familyCopy.body,release.summary)
    assert.ok(!JSON.stringify(familyCopy).includes(observation.note))
    assert.equal(familyCopy.plan,undefined)
    for(const who of [teacher,student])await verify(who,familyCode,403)
    const logState=(await listRemote(doctor.cookie))[0].state
    assert.ok(logState.ack&&logState.opened)
    assert.equal(logState.history.at(-1).kind,'acknowledged')
    for(const c of [student,teacher]){
      const other=(await listRemote(c.cookie))[0].state
      assert.ok(!other.history&&!other.channel&&!other.ack&&!other.opened)
    }
    assert.equal(family.report,undefined)
    assert.deepEqual(family.student.answers,[])
    const pupil=(await listRemote(student.cookie))[0].state
    assert.deepEqual(pupil.practice,[0,3])
    assert.deepEqual(pupil.student.answers,[])
    for(const view of [pupil,(await listRemote(teacher.cookie))[0].state]){
      assert.equal(view.release,undefined)
      assert.equal(view.report,undefined)
    }
    const approveGoal={index:0,confirmed:true}
    const checkGoal={index:0,note:'private observation',value:3,due:'2099-01-03'}
    for(const user of [student,patient,teacher])await act(user,'goal',goalData,422)
    for(const bad of [{target:6},{baseline:4},{weekly:0},{due:'2099-02-31'},{exercise:12}])await act(doctor,'goal',{...goalData,...bad},422)
    await act(doctor,'goal',goalData)
    assert.equal((await listRemote(patient.cookie))[0].state.goals,undefined)
    await act(doctor,'shareGoal',{index:0},422)
    await act(patient,'shareGoal',approveGoal,422)
    await act(doctor,'shareGoal',approveGoal)
    await verify(patient,familyCode,403)
    await act(doctor,'issueClinical',{confirmed:true})
    await verify(doctor,clinicalCode,403)
    const homePlan=(await listRemote(patient.cookie))[0].state.sharedGoals[0]
    assert.equal(homePlan.title,goalData.title)
    assert.equal(homePlan.baseline,undefined)
    const schoolPlan=(await listRemote(teacher.cookie))[0].state
    assert.ok(!schoolPlan.sharedGoals&&!schoolPlan.goals&&!schoolPlan.schedule)
    const practicePlan=(await listRemote(student.cookie))[0].state
    assert.deepEqual(practicePlan.schedule,[{exercise:4,weekly:3}])
    assert.deepEqual(practicePlan.practice,[0,3,4])
    assert.ok(!practicePlan.goals&&!practicePlan.sharedGoals)
    await act(student,'followup',checkGoal,422)
    await act(doctor,'followup',{...checkGoal,value:6},422)
    await act(doctor,'followup',checkGoal)
    assert.equal((await listRemote(patient.cookie))[0].state.sharedGoals,undefined)
    await act(doctor,'shareGoal',approveGoal)
    assert.ok(!JSON.stringify(await listRemote(patient.cookie)).includes(checkGoal.note))
    await act(patient,'unpublish',{},422)
    const finalCode=(await listRemote(patient.cookie))[0].state.familyEdition
    const sharedEdition=(await (await verify(patient,finalCode,200)).json()).edition
    assert.equal(sharedEdition.goals[0].values,undefined)
    assert.equal(sharedEdition.goals[0].baseline,undefined)
    await act(doctor,'unpublish')
    await verify(patient,finalCode,403)
    console.log('Report versions, verification and audience isolation passed')
    await act(patient,'acknowledge',receipt,422)
    assert.ok(!(await listRemote(patient.cookie))[0].state.ack)
    console.log('Communication preferences, recipient checks, receipts and withdrawal passed')
    assert.equal((await listRemote(student.cookie))[0].state.practice,undefined)
    assert.equal((await listRemote(patient.cookie))[0].state.release,undefined)
    assert.equal((await listRemote(doctor.cookie))[0].state.report.notes,'private')
    console.log('Private drafts, separate release, practice and revocation passed')
    await act(doctor,'shareGoal',approveGoal,422)
    await act(doctor,'followup',{...checkGoal,finish:true})
    await act(doctor,'followup',checkGoal,422)
    const finished=(await listRemote(doctor.cookie))[0].state.goals[0]
    assert.ok(finished.closed&&!finished.shared&&finished.reviews.length===2)
    console.log('Intervention goals, family boundaries and review history passed')
    const second=await (await request('remote',doctor.cookie,assign)).json()
    await request('remote',patient.cookie,{id:second.id,revision:0,op:'close'})
    await request('remote',patient.cookie,{id:second.id,revision:1,op:'consent',agree:true},'POST',422)
    console.log('Remote review isolation, consent, submission, review and withdrawal passed')
  }
  if(process.env.INTAKE_DEV)await (await import('./layout.mjs')).verifyLayout(origin,accounts)
  await request('auth/logout',patient.cookie,{})
  await request('auth/me',patient.cookie,undefined,'GET',401)
  console.log('Synthetic integration passed')
} finally {
  app.kill()
  await db.$disconnect()
}
