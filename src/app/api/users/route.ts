import {NextRequest,NextResponse} from 'next/server'
import {db} from '@/lib/db'
const fields={id:true,name:true,email:true,role:true,createdAt:true}
const fail=(status=403)=>NextResponse.json({error:'Account operation unavailable'},{status})
const admin=(r:NextRequest)=>r.headers.get('x-user-role')==='admin'&&r.headers.get('x-user-id')
export async function GET(req:NextRequest){
 if(!admin(req))return fail()
 return NextResponse.json(await db.user.findMany({select:fields,orderBy:{createdAt:'desc'}}),{headers:{'Cache-Control':'private, no-store'}})
}
export async function PATCH(req:NextRequest){
 const actor=admin(req)
 if(!actor)return fail()
 const b=await req.json().catch(()=>null)
 if(!b||typeof b.id!=='string'||b.id===actor||Object.keys(b).some(k=>!['id','name','suspended'].includes(k)))return fail()
 const rename=typeof b.name==='string'&&b.name.trim().length>0&&b.name.length<=100
 if(Number(!!rename)+Number(typeof b.suspended==='boolean')!==1)return fail(400)
 return db.$transaction(async tx=>{
 const u=await tx.user.findUnique({where:{id:b.id},select:fields})
 if(!u)return fail(404)
 const base=u.role.replace(/^suspended:/,'')
 if(!['admin','doctor','monitor','student','school','patient'].includes(base))return fail()
 const role=b.suspended?'suspended:'+base:base
 const result=await tx.user.updateMany({where:{id:u.id,role:u.role},data:rename?{name:b.name.trim()}:{role}})
 if(!result.count)return fail(409)
 if(!rename)await tx.loginSession.deleteMany({where:{userId:u.id}})
 await tx.auditLog.create({data:{userId:actor,target:u.id,action:rename?'ACCOUNT_RENAMED':b.suspended?'ACCOUNT_SUSPENDED':'ACCOUNT_RESTORED'}})
 return NextResponse.json({ok:true})
 })
}
