import {sampleFacts,validPlans} from '@/lib/fictionalSession'
export const dynamic='force-static'

// Build-only fixed example. No request parameters, database, session or user content.
export async function GET(){
 // Fixed fixture cache from Vercel AI Gateway gen_01MB3D7S37Z0GD3G4HEANGCWTB. Invalidate if any fact changes.
 const cachedFacts=[{"j":0,"seconds":3,"previous":5,"choices":1,"help":"none","match":true},{"j":1,"seconds":4,"previous":6,"choices":1,"help":"none","match":true},{"j":2,"seconds":5,"previous":7,"choices":1,"help":"none","match":true},{"j":3,"seconds":6,"previous":8,"choices":2,"help":"hint","match":true},{"j":4,"seconds":7,"previous":9,"choices":1,"help":"none","match":true},{"j":5,"seconds":8,"previous":10,"choices":1,"help":"none","match":true},{"j":6,"seconds":9,"previous":11,"choices":1,"help":"none","match":true},{"j":7,"seconds":10,"previous":12,"choices":1,"help":"none","match":true},{"j":9,"seconds":12,"previous":14,"choices":1,"help":"none","match":true}]
 const cachedPlans=[0,0,0,2,0,0,0,0,0]
 const fallback=(reason:string)=>{
  console.info('Tayfa example fallback',reason)
  if(process.env.VERCEL_ENV==='preview'&&JSON.stringify(sampleFacts)===JSON.stringify(cachedFacts)&&validPlans(cachedPlans))
   return Response.json({source:'gateway',cached:true,plans:cachedPlans})
  return Response.json({source:'local'})
 }
 if(process.env.VERCEL_ENV!=='preview'||process.env.NODE_ENV!=='production')return fallback('offline')
 const token=process.env.VERCEL_OIDC_TOKEN||process.env.AI_GATEWAY_API_KEY
 if(!token)return fallback('unconfigured')
 try{
  const result=await fetch('https://ai-gateway.vercel.sh/v1/chat/completions',{
   method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
   signal:AbortSignal.timeout(48000),
   body:JSON.stringify({model:'nvidia/nemotron-3.5-lightning-free',temperature:0,max_tokens:3500,
    messages:[{role:'user',content:'For each fictional practice row choose one follow-up procedure. 0 repeat in the same conditions, 1 check instruction clarity, 2 document timing and type of help (only allowed if help is not none). Prefer procedure 2 for hints, 1 for repeated selections or misses without help, 0 for unaided matches. Do not infer ability or diagnose. Output JSON only with plans, an array of nine integers in original order. '+JSON.stringify(sampleFacts)}],
    response_format:{type:'json_schema',json_schema:{name:'practice',strict:true,schema:{type:'object',properties:{plans:{type:'array',items:{type:'integer',enum:[0,1,2]}}},required:['plans'],additionalProperties:false}}}
   })
  })
  if(!result.ok)return fallback('gateway '+result.status)
  const data=await result.json()
  const parsed=JSON.parse(data.choices[0].message.content)
  const plans=Array.isArray(parsed)?parsed:parsed.plans
  if(!validPlans(plans))return fallback('invalid plan')
  console.info('Tayfa server model passed validation')
  return Response.json({source:'gateway',plans})
 }catch{return fallback('timeout or invalid response')}
}
