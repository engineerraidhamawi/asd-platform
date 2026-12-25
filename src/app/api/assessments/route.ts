import {NextRequest,NextResponse} from 'next/server'
import {db} from '@/lib/db'
import {scope} from '@/lib/intake'

function access(req:NextRequest) {
  const userId = req.headers.get('x-user-id') ?? ''
  const role = req.headers.get('x-user-role') ?? ''
  return {userId,role,patient:scope(role,userId)}
}
import {summarize} from '@/lib/intake'

export async function POST(req:NextRequest) {
  const {userId,patient} = access(req)
  const {sessionId,type,rawData} = await req.json()
  const summary = summarize(rawData)
  if (typeof sessionId !== 'string' || type !== 'questionnaire' || !summary)
    return NextResponse.json({error:'Invalid questionnaire'}, {status:422})
  const saved = await db.$transaction(async tx=>{
    const consent = await tx.auditLog.findFirst({where:{userId,target:sessionId,action:'CONSENT_INTAKE_V1'},select:{id:true}})
    if (!consent) return false
    const changed = await tx.session.updateMany({
      where:{id:sessionId,patient,status:'assessing',consentedAt:{not:null}},
      data:{status:'completed',completedAt:new Date()}
    })
    if (!changed.count) return false
    await tx.assessment.create({data:{sessionId,type:'questionnaire',rawData:JSON.stringify({answers:rawData,summary}),completed:true}})
    await tx.auditLog.create({data:{userId,target:sessionId,action:'INTAKE_SAVED'}})
    return true
  })
  return saved ? NextResponse.json(summary,{status:201}) : NextResponse.json({error:'Session unavailable'},{status:409})
}

export async function GET(req:NextRequest) {
  const sessionId = req.nextUrl.searchParams.get('sessionId')
  if (!sessionId) return NextResponse.json([])
  return NextResponse.json(await db.assessment.findMany({
    where:{sessionId,session:{patient:access(req).patient},type:'questionnaire'},
    select:{id:true,createdAt:true,completed:true,rawData:true}
  }))
}
