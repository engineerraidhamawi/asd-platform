import {notFound} from 'next/navigation'
import School from './School'
export default function Page(){
 const demo=process.env.VERCEL_ENV==='preview'
 if(!demo&&process.env.SCHOOL_PILOT!=='1')notFound()
 return <School demo={demo}/>
}