import Platform from './Platform'
import School from './school/School'
export default function Page() {
  return process.env.VERCEL_ENV === 'preview' ? <School demo/> : <Platform school={process.env.SCHOOL_PILOT==='1'}/>
}
