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
  for(const role of ['doctor','patient','monitor','admin','student']){
    const email=role+'@example.invalid'
    const user=await db.user.create({data:{name:role,role,email,password:hash}})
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
  await request('training',admin.cookie,{learnerId:student.id,tutorId:doctor.id})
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
  const record=await (await request('patients',admin.cookie,{name:'Synthetic',age:6},'POST',201)).json()
  await db.patient.update({where:{id:record.id},data:{parentId:patient.id}})
  await request('sessions',patient.cookie,{patientId:record.id},'POST',403)
  await request('patients?id='+record.id,patient.cookie,{},'PUT',403)
  await request('assessments',patient.cookie,undefined,'GET',403)
    await request('patients/'+record.id,doctor.cookie,undefined,'GET',404)
  await request('patients/'+record.id,patient.cookie)
  const session=await (await request('sessions',admin.cookie,{patientId:record.id},'POST',201)).json()
  assert.equal(session.consentedAt,null)
  const sessionId=session.id
  const rawData=Object.fromEntries(STEPS.flatMap(s=>s.questions.map((_,i)=>[s.key+'_'+i,s.scaleValues[0]])))
  const data={sessionId,type:'questionnaire',rawData}
  await request('assessments',admin.cookie,data,'POST',409)
  await request('sessions',admin.cookie,{sessionId,agreed:[true]},'PATCH',400)
  await request('sessions',admin.cookie,{sessionId,agreed:Array(5).fill(true)},'PATCH')
  await request('assessments',admin.cookie,{...data,rawData:{}},'POST',422)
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
  const saves=await Promise.all([1,2].map(()=>request('assessments',admin.cookie,data,'POST',0)))
  assert.deepEqual(saves.map(r=>r.status).sort(),[201,409])
  const path='assessments?sessionId='+sessionId
  assert.equal((await (await request(path,doctor.cookie)).json()).length,0)
  assert.equal((await (await request(path,admin.cookie)).json()).length,1)
  assert.equal(await db.result.count(),0)
  const care='care?patientId='+record.id
  const link={patientId:record.id,doctorId:doctor.id,parentId:patient.id,verified:true}
  await request(care,doctor.cookie,undefined,'GET',404)
  await request('care',doctor.cookie,link,'PATCH',403)
  await request('care',admin.cookie,{...link,verified:false},'PATCH',400)
  await request('care',admin.cookie,link,'PATCH')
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
  await request('patients?id='+record.id,admin.cookie,undefined,'DELETE',409)
  console.log('Care permissions and shared record passed')
  if(process.env.SCHOOL_PILOT==='1'){
    const email='school@example.com'
    const read=async c=>(await (await request('school',c)).json()).rounds
    const post=(c,b,status=200)=>request('school',c,b,'POST',status)
    const manager=async name=>{
      const login=name+'@example.invalid'
      await post(admin.cookie,{op:'site',name,email:login,password,site:name},201)
      return (await request('auth/login','',{email:login,password})).headers.get('set-cookie').split(';')[0]
    }
    const a=await manager('alfa'),b=await manager('beta')
    const roster=async c=>(await (await request('school',c)).json()).sites
    assert.equal((await roster(a)).length,1)
    const site=(await roster(a))[0].id
    const enrollment={op:'enroll',id:record.id,site,verified:true}
    await post(a,enrollment,403)
    await post(admin.cookie,{...enrollment,verified:false},400)
    await post(admin.cookie,enrollment,201)
    await post(admin.cookie,{...enrollment,site:(await roster(b))[0].id},409)
    assert.equal((await roster(b))[0].enrolled,0)
    await request('patients',a,undefined,'GET',403)
    await post(a,{op:'teacher',name:'Dana',email,password},201)
    await post(b,{op:'teacher',name:'Other',email:'other@example.com',password},201)
    await post(doctor.cookie,{op:'assign',id:record.id,email:'other@example.com'},404)
    const tk=(await request('auth/login','',{email,password})).headers.get('set-cookie').split(';')[0]
    for(const c of [monitor.cookie,student.cookie])await request('school',c,undefined,'GET',403)
    await request('patients',tk,undefined,'GET',403)
    const assign={op:'assign',id:record.id,email}
    await post(patient.cookie,assign,403)
    await post(doctor.cookie,assign,201)
    await post(doctor.cookie,assign,409)
    const [{id}]=await read(patient.cookie)
    assert.equal((await read(tk)).length,0)
    const answers=[1,0,2,4]
    await post(tk,{op:'school',id,answers},404)
    await post(patient.cookie,{op:'consent',id,confirmed:true,activities:true,school:true})
    assert.deepEqual(Object.keys((await read(tk))[0]).sort(),['expiresAt','id','state','submitted'])
    await post(tk,{op:'school',id,answers})
    await post(tk,{op:'school',id,answers},409)
    await post(patient.cookie,{op:'clinic',id,answers},403)
    await post(patient.cookie,{op:'home',id,answers})
    await post(patient.cookie,{op:'child',id,answers:[0,2,3]},403)
    await post(patient.cookie,{op:'child',id,answers:[0,2,3],assent:true},400)
    await post(patient.cookie,{op:'child',id,answers:[0,2,3],assent:true,context:{seconds:[1,2,0],simple:true,focus:0}})
    assert.deepEqual((await read(doctor.cookie))[0].responses.child.context.seconds,[1,2,0])
    await post(doctor.cookie,{op:'clinic',id,answers})
    assert.equal((await read(patient.cookie))[0].responses.school,undefined)
    assert.equal(Object.keys((await read(doctor.cookie))[0].responses).length,4)
    await post(patient.cookie,{op:'clinic1',id,answers},403)
    await post(doctor.cookie,{op:'clinic2',id,answers},409)
    await post(doctor.cookie,{op:'clinic1',id,answers:[0,1,3,2]})
    await post(doctor.cookie,{op:'clinic1',id,answers},409)
    const history=(await read(doctor.cookie))[0].responses
    assert.deepEqual(history.clinic.answers,answers)
    assert.deepEqual(history.clinic1.answers,[0,1,3,2])
    assert.equal((await read(patient.cookie))[0].responses.clinic1,undefined)
    console.log('Clinical follow-up history and access passed')
    assert.equal((await roster(a))[0].active,1)
    assert.equal((await roster(b))[0].active,0)
    const [backup]=await db.$queryRaw`SELECT responses FROM "SchoolRound" WHERE id=${id}`
    assert.equal(typeof backup.responses.school,'string')
    assert.ok(!JSON.stringify(backup).includes('answers'))
    const archive=JSON.stringify(backup.responses)
    await db.$transaction(async tx=>{
      await tx.$executeRaw`UPDATE "SchoolRound" SET responses='{}'::jsonb WHERE id=${id}`
      await tx.$executeRaw`UPDATE "SchoolRound" SET responses=${archive}::jsonb WHERE id=${id}`
    })
    assert.deepEqual((await read(doctor.cookie))[0].responses.school.answers,answers)
    console.log('School isolation and encrypted response round trip passed')
    await post(patient.cookie,{op:'close',id})
    assert.equal((await roster(a))[0].active,0)
    assert.equal((await read(tk)).length,0)
    await post(tk,{op:'school',id,answers},404)
    await post(doctor.cookie,assign,201)
    const next=(await read(patient.cookie))[0].id
    await post(patient.cookie,{op:'consent',id:next,confirmed:true,activities:false,school:false})
    assert.equal((await read(tk)).length,0)
    await post(patient.cookie,{op:'child',id:next,answers:[0,1,2],assent:true},403)
    await db.$executeRaw`UPDATE "SchoolRound" SET "expiresAt"=CURRENT_TIMESTAMP WHERE id=${next}`
    await post(patient.cookie,{op:'home',id:next,answers},404)
    console.log('School scope, consent, comparison, withdrawal and expiry passed')
  }
  if(process.env.INTAKE_DEV)await (await import('./layout.mjs')).verifyLayout(origin,accounts)
  await request('auth/logout',patient.cookie,{})
  await request('auth/me',patient.cookie,undefined,'GET',401)
  console.log('Synthetic integration passed')
} finally {
  app.kill()
  await db.$disconnect()
}
