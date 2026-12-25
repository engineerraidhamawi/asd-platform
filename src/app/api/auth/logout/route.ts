import {NextRequest, NextResponse} from 'next/server'
import {cookie,digest} from '@/lib/session'
import {db} from '@/lib/db'
export async function POST(req:NextRequest) {
  await db.loginSession.deleteMany({where:{digest:digest(req.cookies.get(cookie)?.value ?? '')}})
  const res = NextResponse.json({ok:true})
  res.cookies.delete(cookie)
  return res
}
