import Platform from './Platform'
import Demo from './Demo'
export default function Page() {
  return process.env.VERCEL_ENV === 'preview' ? <Demo/> : <Platform/>
}
