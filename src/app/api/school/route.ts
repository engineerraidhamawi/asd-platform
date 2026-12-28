import {NextRequest,NextResponse} from 'next/server'
import {db} from '@/lib/db'
import {randomUUID,randomBytes,createCipheriv,createDecipheriv} from 'node:crypto'
import {Prisma} from '@prisma/client'
import bcrypt from 'bcryptjs'

function key(){
 const hex=process.env.SCHOOL_DATA_KEY||''
 if(!/^[a-f0-9]{64}$/i.test(hex))throw Error('Missing school key')
 return Buffer.from(hex,'hex')
}
function seal(value:unknown,aad:string){
 const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key(),iv)
 cipher.setAAD(Buffer.from(aad))
 return Buffer.concat([iv,cipher.update(JSON.stringify(value)),cipher.final(),cipher.getAuthTag()]).toString('base64')
}
function open(value:unknown,aad:string){
 const b=Buffer.from(String(value),'base64'),cipher=createDecipheriv('aes-256-gcm',key(),b.subarray(0,12))
 cipher.setAAD(Buffer.from(aad))
 cipher.setAuthTag(b.subarray(-16))
 return JSON.parse(Buffer.concat([cipher.update(b.subarray(12,-16)),cipher.final()]).toString())
}
type Round={site:string,id:string,patientId:string,doctorId:string,parentId:string,teacherId:string,createdAt:Date,expiresAt:Date,state:string,permissions:{school:boolean,activities:boolean,at:string}|null,responses:Record<string,unknown>,name:string,age:number,teacher:string}
const fail=(status=400)=>NextResponse.json({error:'School workflow unavailable'},{status})
const clean=(v:unknown)=>typeof v==='string'?v.trim():''
const enabled=()=>process.env.SCHOOL_PILOT==='1'&&process.env.VERCEL_ENV!=='preview'
function actor(req:NextRequest){
 const role=req.headers.get('x-user-role')||'',uid=req.headers.get('x-user-id')||''
 return {role,uid,ok:enabled()&&uid&&['doctor','teacher','patient','admin','schoolAdmin'].includes(role)}
}
function scoped(role:string,uid:string){
 const owner=role==='doctor'?Prisma.sql`r."doctorId"=${uid}`:role==='patient'?Prisma.sql`r."parentId"=${uid}`:Prisma.sql`r."teacherId"=${uid} AND r.state='active' AND r.permissions->>'school'='true'`
 return Prisma.sql`SELECT r.*,p.name,p.age,z.name AS site,t.name AS teacher FROM "SchoolRound" r
 JOIN "Patient" p ON p.id=r."patientId" AND p."createdById"=r."doctorId" AND p."parentId"=r."parentId"
 JOIN "SchoolEnrollment" e ON e.child=p.id AND e.guardian=r."parentId" AND e.doctor=r."doctorId"
 JOIN "SchoolStaff" m ON m.teacher=r."teacherId" AND m.site=e.site
 JOIN "SchoolSite" z ON z.id=e.site
 JOIN "User" t ON t.id=r."teacherId" AND t.role='teacher'
 JOIN "User" d ON d.id=r."doctorId" AND d.role='doctor'
 JOIN "User" g ON g.id=r."parentId" AND g.role='patient'
 WHERE ${owner} AND r."expiresAt">CURRENT_TIMESTAMP AND r.version='school-v1'`
}
export async function GET(req:NextRequest){
 const {role,uid,ok}=actor(req)
 if(!ok)return fail(403)
 try{
 key()
 if(role==='admin'||role==='schoolAdmin'){
 const sites=await db.$queryRaw`SELECT z.id,z.name,
 (SELECT count(*)::int FROM "SchoolStaff" m WHERE m.site=z.id) AS teachers,
 (SELECT count(*)::int FROM "SchoolEnrollment" e WHERE e.site=z.id) AS enrolled,
 (SELECT count(*)::int FROM "SchoolRound" r JOIN "SchoolStaff" m ON m.teacher=r."teacherId" WHERE m.site=z.id AND r.state='active' AND r.permissions->>'school'='true' AND r."expiresAt">CURRENT_TIMESTAMP) AS active
 FROM "SchoolSite" z WHERE z.manager=${uid} OR ${role}='admin' ORDER BY z.name`
 await db.auditLog.create({data:{userId:uid,action:'SCHOOL_ROSTER_READ'}})
 return NextResponse.json({role,sites,patients:[],rounds:[]},{headers:{'Cache-Control':'private, no-store'}})
 }
 const patients=role==='doctor'?await db.patient.findMany({where:{createdById:uid,parentId:{not:null},age:{gte:5,lte:17}},select:{id:true,name:true,age:true,notes:true},orderBy:{name:'asc'}}):[]
 const list=await db.$queryRaw<Round[]>(Prisma.sql`${scoped(role,uid)} ORDER BY r."createdAt" DESC`)
 const rounds=list.map(r=>{
  const info={id:r.id,expiresAt:r.expiresAt,state:r.state}
  const a=r.state==='active'?r.responses:{}
  if(role==='teacher')return {...info,submitted:!!a.school}
  const visible=Object.fromEntries(Object.entries(a).filter(([k])=>role==='doctor'||k==='home'||k==='child').map(([k,x])=>[k,open(x,r.id+':'+k)]))
  return {...info,site:r.site,name:r.name,age:r.age,teacher:r.teacher,permissions:r.permissions,responses:visible}
 })
 await db.auditLog.create({data:{userId:uid,action:'SCHOOL_READ',details:String(rounds.length)}})
 return NextResponse.json({role,patients,rounds},{headers:{'Cache-Control':'private, no-store'}})
 }catch{return fail(503)}
}
export async function POST(req:NextRequest){
 const {role,uid,ok}=actor(req)
 if(!ok)return fail(403)
 const b=await req.json().catch(()=>null)
 if(!b||typeof b!=='object')return fail()
 const op=clean(b.op),id=clean(b.id)
 try{
 key()
 if(op==='enroll'&&role==='admin'){
 if(!id||!clean(b.site)||b.verified!==true)return fail()
 return await db.$transaction(async tx=>{
 const n=await tx.$executeRaw`INSERT INTO "SchoolEnrollment"(child,site,guardian,doctor)
 SELECT p.id,z.id,p."parentId",p."createdById" FROM "Patient" p JOIN "SchoolSite" z ON z.id=${clean(b.site)}
 WHERE p.id=${id} AND p.age BETWEEN 5 AND 17 AND p."parentId" IS NOT NULL AND p."createdById" IS NOT NULL
 AND EXISTS(SELECT 1 FROM "AuditLog" a WHERE a.action='CARE_LINK_VERIFIED' AND a.target=p.id AND a.details::jsonb->>'parentId'=p."parentId" AND a.details::jsonb->>'createdById'=p."createdById") ON CONFLICT DO NOTHING`
 if(!n)return fail(409)
 await tx.auditLog.create({data:{userId:uid,action:'SCHOOL_ENROLL_VERIFIED',target:id,details:clean(b.site)}})
 return NextResponse.json({ok:true},{status:201})
 })
 }
 if((op==='teacher'&&role==='schoolAdmin')||(op==='site'&&role==='admin')){
 const site=clean(b.site)
 if(op==='site'&&(!site||site.length>120))return fail()
 const [org]=await db.$queryRaw<{id:string}[]>`SELECT id FROM "SchoolSite" WHERE manager=${uid}`
 if(op==='teacher'&&!org)return fail(403)
 const email=clean(b.email).toLowerCase(),name=clean(b.name)
 if(!name||name.length>100||email.length>254||!/^\S+@\S+\.\S+$/.test(email)||typeof b.password!=='string'||b.password.length<12||Buffer.byteLength(b.password)>72)return fail()
 const password=await bcrypt.hash(b.password,12)
 await db.$transaction(async tx=>{
 const teacher=await tx.user.create({data:{name,email,password,role:op==='site'?'schoolAdmin':'teacher'}})
 if(op==='site')await tx.$executeRaw`INSERT INTO "SchoolSite"(id,name,manager) VALUES (${randomUUID()},${site},${teacher.id})`
 else await tx.$executeRaw`INSERT INTO "SchoolStaff"(teacher,site) VALUES (${teacher.id},${org.id})`
 await tx.auditLog.create({data:{userId:uid,action:op==='site'?'SCHOOL_SITE_CREATED':'SCHOOL_TEACHER_CREATED',target:teacher.id}})
 })
 return NextResponse.json({ok:true},{status:201})
 }
 if((op==='assign'&&role!=='doctor')||role==='admin'||role==='schoolAdmin'||!id||id.length>60)return fail(403)
 return await db.$transaction(async tx=>{
 const audit=(action:string,target:string)=>tx.auditLog.create({data:{userId:uid,action:'SCHOOL_'+action,target}})
 if(op==='assign'&&role==='doctor'){
 const [p]=await tx.$queryRaw<{parentId:string}[]>`SELECT p."parentId" FROM "Patient" p JOIN "User" g ON g.id=p."parentId" AND g.role='patient' WHERE p.id=${id} AND p."createdById"=${uid} AND p.age BETWEEN 5 AND 17 FOR UPDATE OF p`
 if(!p)return fail(404)
 const teacher=await tx.user.findFirst({where:{role:'teacher',email:clean(b.email).toLowerCase()},select:{id:true}})
 if(!teacher)return fail(404)
 const [match]=await tx.$queryRaw<unknown[]>`SELECT 1 FROM "SchoolEnrollment" e JOIN "SchoolStaff" m ON m.site=e.site WHERE e.child=${id} AND e.guardian=${p.parentId} AND e.doctor=${uid} AND m.teacher=${teacher.id}`
 if(!match)return fail(404)
 const existing=await tx.$queryRaw<unknown[]>`SELECT id FROM "SchoolRound" WHERE "patientId"=${id} AND "expiresAt">CURRENT_TIMESTAMP AND state IN ('pending','active')`
 if(existing.length)return fail(409)
 const key=randomUUID()
 await tx.$executeRaw`INSERT INTO "SchoolRound" (id,"patientId","doctorId","parentId","teacherId","expiresAt") VALUES (${key},${id},${uid},${p.parentId},${teacher.id},CURRENT_TIMESTAMP+interval '30 days')`
 await audit('REQUESTED',key)
 return NextResponse.json({ok:true},{status:201})
 }
 const [r]=await tx.$queryRaw<Round[]>(Prisma.sql`${scoped(role,uid)} AND r.id=${id} FOR UPDATE OF r,p`)
 if(!r)return fail(404)
 if(op==='consent'&&role==='patient'&&r.state==='pending'){
 if(b.confirmed!==true||typeof b.school!=='boolean'||typeof b.activities!=='boolean')return fail()
 const args=JSON.stringify({school:b.school,activities:b.activities,at:new Date().toISOString(),version:'school-v1'})
 await tx.$executeRaw`UPDATE "SchoolRound" SET state='active',permissions=${args}::jsonb WHERE id=${id}`
 }else if(op==='close'&&['patient','doctor'].includes(role)&&['pending','active'].includes(r.state)){
 await tx.$executeRaw`UPDATE "SchoolRound" SET state='closed',"closedAt"=CURRENT_TIMESTAMP WHERE id=${id}`
 }else{
 const {answers}=b
 const follow=/^clinic([1-9]|[12][0-9])$/.test(op)
 const permitted=(op==='home'&&role==='patient')||(op==='school'&&role==='teacher'&&r.permissions?.school)||(op==='child'&&role==='patient'&&r.permissions?.activities&&b.assent===true)||((op==='clinic'||follow)&&role==='doctor')
 if(!permitted||r.state!=='active')return fail(403)
 if(follow&&Number(op.slice(6))!==Object.keys(r.responses).filter(k=>k.startsWith('clinic')).length)return fail(409)
 if(r.responses[op])return fail(409)
 if(!Array.isArray(answers)||answers.length!==(op==='child'?3:4)||!answers.every(x=>Number.isInteger(x)&&x>=0&&x<=(op==='child'?3:6)))return fail()
 const c=b.context
 if(op==='child'&&(!c||!Array.isArray(c.seconds)||c.seconds.length!==3||!c.seconds.every((x:number)=>Number.isInteger(x)&&x>=0&&x<=3600)||typeof c.simple!=='boolean'||!Number.isInteger(c.focus)||c.focus<0||c.focus>3))return fail()
 const payload=JSON.stringify({[op]:seal({answers,at:new Date().toISOString(),...(op==='child'?{assent:true,context:{seconds:c.seconds,simple:c.simple,focus:c.focus}}:{})},id+':'+op)})
 await tx.$executeRaw`UPDATE "SchoolRound" SET responses=responses||${payload}::jsonb WHERE id=${id}`
 }
 await audit(op.toUpperCase(),id)
 return NextResponse.json({ok:true})
 })
 }catch(e){return fail(e instanceof Prisma.PrismaClientKnownRequestError&&e.code==='P2002'?409:503)}
}