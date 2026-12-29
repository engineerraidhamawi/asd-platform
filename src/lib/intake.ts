export function scope(role: string, id: string) {
  if (!id) throw new Error('Missing identity')
  if (role === 'doctor') return {createdById: id}
  if (role === 'patient') return {parentId: id}
  throw new Error('Unknown role')
}

export function summarize(input: unknown) {
  if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).length !== 40) return null
  const answers = input as Record<string, number>
  const sections: {part:string,count:number,frequencies:Record<number,number>}[] = []
  for (const [part, count, min, max] of [['mchat',20,0,2],['srs',10,1,5],['rbsr',10,0,3]] as const) {
    const frequencies: Record<number, number> = {}
    for (let i=0; i<count; i++) {
      const value = answers[part+'_'+i]
      if (!Number.isInteger(value) || value < min || value > max) return null
      frequencies[value] = (frequencies[value] ?? 0) + 1
    }
    sections.push({part, count, frequencies})
  }
  return {version:'intake-v1', sections}
}

export function consentAccepted(values: unknown) {
  return Array.isArray(values) && values.length === 5 && values.every(v => v === true)
}

export function accountOnlyRoute(method:string,path:string){
  return ['GET /api/auth/me','GET /api/users','PATCH /api/users','PATCH /api/users/profile','POST /api/auth/register'].includes(method+' '+path)
}
export function specialistOwner(role:string|null,userId:string|null){
  return role==='doctor' && !!userId?.trim() ? userId : null
}
