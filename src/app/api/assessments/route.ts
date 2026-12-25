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
  const {sessionId,type,rawData,revision} = await req.json()
  const summary = summarize(rawData)
  if (typeof sessionId !== 'string' || type !== 'questionnaire' || !summary)
    return NextResponse.json({error:'Invalid questionnaire'}, {status:422})
  const saved = await db.$transaction(async tx=>{
    const consent = await tx.auditLog.findFirst({where:{userId,target:sessionId,action:{in:['CONSENT_INTAKE_V1','CONSENT_DRAFT_V1']}},select:{id:true}})
    if (!consent) return false
    const changed = await tx.session.updateMany({
      where:{id:sessionId,patient,status:'assessing',consentedAt:{not:null}},
      data:{status:'completed',completedAt:new Date()}
    })
    if (!changed.count) return false
    const draft=await tx.assessment.findUnique({where:{id:'draft-'+sessionId}})
    if(draft && JSON.parse(draft.rawData).revision!==revision)throw new Error('stale draft')
    if(draft)await tx.assessment.delete({where:{id:draft.id}})
    await tx.assessment.create({data:{sessionId,type:'questionnaire',rawData:JSON.stringify({answers:rawData,summary}),completed:true}})
    await tx.auditLog.create({data:{userId,target:sessionId,action:'INTAKE_SAVED'}})
    return true
  }).catch(e=>{if(e.message==='stale draft')return false;throw e})
  return saved ? NextResponse.json(summary,{status:201}) : NextResponse.json({error:'Session unavailable'},{status:409})
}

export async function GET(req:NextRequest) {
  const sessionId = req.nextUrl.searchParams.get('sessionId')
  if (!sessionId) return NextResponse.json([])
  if(req.nextUrl.searchParams.has('draft')){
    const {patient,userId}=access(req)
    const session=await db.session.findFirst({where:{id:sessionId,patient,status:'assessing'},select:{id:true}})
    if(!session)return NextResponse.json({}, {status:404})
    const consent=await db.auditLog.findFirst({where:{userId,target:sessionId,action:{in:['CONSENT_DRAFT_V1','CONSENT_INTAKE_V1']}}})
    if(!consent)return NextResponse.json({}, {status:403})
    const draft=await db.assessment.findUnique({where:{id:'draft-'+sessionId}})
    return NextResponse.json({enabled:consent.action==='CONSENT_DRAFT_V1',...(draft?JSON.parse(draft.rawData):{revision:0,answers:{}})})
  }
  return NextResponse.json(await db.assessment.findMany({
    where:{sessionId,session:{patient:access(req).patient},type:'questionnaire'},
    select:{id:true,createdAt:true,completed:true,rawData:true}
  }))
}

import {STEPS} from '@/lib/questions'
export async function PATCH(req:NextRequest){
  const {patient,userId}=access(req)
  const {sessionId,answers,revision}=await req.json()
  const choices=new Map<string,number[]>(STEPS.flatMap(s=>s.questions.map((_,i)=>[s.key+'_'+i,s.scaleValues] as const)))
  if(typeof sessionId!=='string'||!Number.isSafeInteger(revision)||!answers||typeof answers!=='object'||Array.isArray(answers)||
    Object.entries(answers).some(([k,v])=>!choices.get(k)?.includes(v as number)))
    return NextResponse.json({},{status:422})
  const saved=await db.$transaction(async tx=>{
    if(!await tx.auditLog.findFirst({where:{target:sessionId,userId,action:'CONSENT_DRAFT_V1'}}))return false
    const locked=await tx.session.updateMany({where:{id:sessionId,patient,status:'assessing',consentedAt:{not:null}},data:{updatedAt:new Date()}})
    if(!locked.count)return false
    const id='draft-'+sessionId
    const prev=await tx.assessment.findUnique({where:{id}})
    if((prev?JSON.parse(prev.rawData).revision:0)!==revision)return false
    const rawData=JSON.stringify({answers,revision:revision+1})
    await tx.assessment.upsert({where:{id},create:{id,sessionId,type:'draft',completed:false,rawData},update:{rawData}})
    return true
  })
  return saved?NextResponse.json({revision:revision+1}):NextResponse.json({},{status:409})
}
