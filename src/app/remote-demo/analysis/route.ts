import {sampleFacts,validPlans} from '@/lib/fictionalSession'
export const dynamic='force-static'

// Build-only fixed example. No request parameters, database, session or user content.
export async function GET(){
 const fallback=(reason:string)=>{
  console.info('Tayfa example fallback',reason)
  return Response.json({source:'local'})
 }
 if(process.env.VERCEL_ENV!=='preview'||process.env.NODE_ENV!=='production')return fallback('offline')
 const token=process.env.VERCEL_OIDC_TOKEN||process.env.AI_GATEWAY_API_KEY
 if(!token)return fallback('unconfigured')
 try{
  const result=await fetch('https://ai-gateway.vercel.sh/v1/chat/completions',{
   method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
   signal:AbortSignal.timeout(24000),
   body:JSON.stringify({model:'nvidia/nemotron-3.5-lightning-free',temperature:0,max_tokens:1750,
    messages:[{role:'user',content:'For each fictional practice row choose one follow-up procedure. 0 repeat in the same conditions, 1 check instruction clarity, 2 document timing and type of help (only allowed if help is not none). Prefer procedure 2 for hints, 1 for repeated selections or misses without help, 0 for unaided matches. Do not infer ability or diagnose. Output JSON only with plans, an array of nine integers in original order. '+JSON.stringify(sampleFacts)}],
    response_format:{type:'json_schema',json_schema:{name:'practice',strict:true,schema:{type:'object',properties:{plans:{type:'array',items:{type:'integer',enum:[0,1,2]}}},required:['plans'],additionalProperties:false}}}
   })
  })
  if(!result.ok)return fallback('gateway '+result.status)
  const data=await result.json()
  const plans=JSON.parse(data.choices[0].message.content).plans
  if(!validPlans(plans))return fallback('invalid plan')
  console.info('Tayfa server model passed validation')
  return Response.json({source:'gateway',plans})
 }catch{return fallback('timeout or invalid response')}
}
