import {accountOnlyRoute} from '@/lib/intake'
import {NextRequest,NextResponse} from 'next/server'
import {db} from '@/lib/db'
import {cookie,digest} from '@/lib/session'

export async function middleware(req:NextRequest) {
  const path = req.nextUrl.pathname
  const deny = (status=403) => NextResponse.json({error:'Access unavailable'}, {status})
  if (path === '/asd-platform.zip' || path.startsWith('/api/seed') || path.startsWith('/api/export')) return deny(404)
  // Preview and production inherit the same DB setting. Keep preview offline.
  if (process.env.VERCEL_ENV === 'preview') return deny(503)
  if (req.method !== 'GET' && req.headers.get('origin') !== req.nextUrl.protocol+'//'+req.headers.get('host')) return deny()
  const headers = new Headers(req.headers)
  headers.delete('x-user-id')
  headers.delete('x-user-role')
  if (!['/api/auth/login','/api/auth/logout'].includes(path)) {
    const token = req.cookies.get(cookie)?.value
    if (!token) return deny(401)
    const session = await db.loginSession.findUnique({
      where:{digest:digest(token)},select:{expiresAt:true,user:{select:{id:true,role:true}}}
    })
    if (!session || session.expiresAt <= new Date()) return deny(401)
    const {id,role} = session.user
    if(role==='admin'&&!accountOnlyRoute(req.method,path))return deny()
    if(role==='school'&&!['/api/remote','/api/auth/me'].includes(path))return deny()
    if(role==='student'&&!['/api/remote','/api/training','/api/auth/me','/api/users/profile'].includes(path))return deny()
    if(role==='patient'){
      const readChild=req.method==='GET' && (path==='/api/patients'||/^\/api\/patients\/[a-z0-9]+$/.test(path))
      if(!readChild && !['/api/auth/me','/api/users/profile','/api/care','/api/remote'].includes(path))return deny()
    }
    if(path==='/api/patients'&&req.method==='DELETE')return deny()
    if (role==='monitor' && !['/api/auth/me','/api/stats','/api/users/profile'].includes(path)) return deny()
    if (!['admin','doctor','patient','monitor','student','school'].includes(role)) return deny()
    const shared = ['/api/remote','/api/training','/api/care','/api/auth/me','/api/users/profile','/api/stats','/api/patients','/api/sessions','/api/assessments','/api/results','/api/questions']
    if (role !== 'admin' && !shared.includes(path) && !/^\/api\/patients\/[a-z0-9]+$/.test(path)) return deny()
    headers.set('x-user-id', id)
    headers.set('x-user-role', role)
  }
  const response = NextResponse.next({request:{headers}})
  response.headers.set('Cache-Control','private, no-store')
  return response
}
export const config = {matcher:['/api/:path*','/asd-platform.zip'],runtime:'nodejs'}
