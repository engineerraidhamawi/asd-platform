import Platform from './Platform'
import {LoginView} from '@/components/asd/LoginView'
export default function Page() {
  return process.env.VERCEL_ENV === 'preview' ? <LoginView preview/> : <Platform/>
}
