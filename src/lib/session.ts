import {createHash, randomBytes} from 'node:crypto'
import {db} from '@/lib/db'
import type {NextResponse} from 'next/server'

export const cookie = 'asd_session'
export const digest = (value: string) => createHash('sha256').update(value).digest('hex')
export async function issue(response: NextResponse, userId: string) {
  const token = randomBytes(32).toString('hex')
  const expires = new Date(Date.now()+3600000)
  await db.loginSession.create({data:{userId,digest:digest(token),expiresAt:expires}})
  response.cookies.set(cookie, token, {httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict',path:'/',expires})
  return response
}
