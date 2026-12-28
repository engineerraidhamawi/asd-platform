'use client';

import { useState, useEffect, useRef } from 'react';
import { useAppStore, type UserInfo } from '@/store/useAppStore';
import { useLanguage } from '@/hooks/useLanguage';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { LogIn, Moon, Sun } from 'lucide-react';
import { useNotifStore } from '@/store/useNotifStore';

export function LoginView({preview=false}:{preview?:boolean}={}) {
  const { navigate, setUser, darkMode, toggleDarkMode } = useAppStore();
  const { lang, t, dir, toggleLang } = useLanguage();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if(preview)return;
    setError('');

    if (!email.trim()) {
      setError(t('emailRequired'));
      return;
    }
    if (!password) {
      setError(t('passwordRequired'));
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(t('loginError'));
        setLoading(false);
        return;
      }

      const user: UserInfo = data.user;

      setUser(user);
      useNotifStore.getState().add('success', 'تم تسجيل الدخول بنجاح', 'Logged in successfully');
    } catch {
      setError(t('loginError'));
      setLoading(false);
    }
  };

  return (
    <div className='login-clinic min-h-screen flex items-center justify-center p-4 relative overflow-hidden bg-[#F0F7FF] dark:bg-slate-950' dir={dir}>
      <button type="button" onClick={toggleLang} className="tayfa-lang">{lang==='ar'?'English':'العربية'}</button>
      {/* Dark mode toggle */}
      <button
        onClick={toggleDarkMode}
        className='absolute top-5 right-5 z-20 w-10 h-10 rounded-xl bg-white/70 dark:bg-slate-800/70 backdrop-blur-md border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 shadow-sm transition-all duration-300'
        title={lang === 'ar' ? 'الوضع الداكن' : 'Dark mode'}
      >
        {darkMode ? <Sun className='w-[18px] h-[18px]' /> : <Moon className='w-[18px] h-[18px]' />}
      </button>

      <div className="tayfa-access">
        <div className="tayfa-identity">
          <img src="/tayfa-logo.svg" alt="طيفا TAYFA" width="270" height="92"/>
          <p>{lang==='ar'?'التقييم النمائي والكشف المبكر':'Developmental assessment and early screening'}</p>
          <div className="tayfa-promise">{lang==='ar'?'نفهم الاختلاف… ونُمكّن الإمكانات':'Understanding differences. Empowering potential.'}</div>
        </div>
        <Card className="tayfa-form">
          <CardContent>
            <h1>{t('welcomeBack')}</h1>
            <p>{preview?(lang==='ar'?'معاينة التصميم · تسجيل الدخول معطّل':'Design preview · Sign-in disabled'):t('loginDesc')}</p>
            <form onSubmit={handleLogin} className='space-y-5'>
              <div className='space-y-2'>
                <Label htmlFor='login-email' className='text-slate-600 text-sm font-medium'>{t('email')}</Label>
                <Input
                  id='login-email'
                  type='email' disabled={preview}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder='specialist@example.com'
                  className='h-12 rounded-xl border-slate-200 bg-white/70 focus:ring-sky-400/50 focus:border-sky-400 text-sm'
                  dir='ltr'
                />
              </div>

              <div className='space-y-2'>
                <Label htmlFor='login-password' className='text-slate-600 text-sm font-medium'>{t('password')}</Label>
                <Input
                  id='login-password' disabled={preview}
                  type='password'
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder='••••••••'
                  className='h-12 rounded-xl border-slate-200 bg-white/70 focus:ring-sky-400/50 focus:border-sky-400 text-sm'
                  dir='ltr'
                />
              </div>

              {error && (
                <div className='flex items-center gap-2 text-sm text-red-600 bg-red-50/80 border border-red-200/60 rounded-xl p-3.5'>
                  <div className='w-1.5 h-1.5 rounded-full bg-red-500 flex-shrink-0' />
                  {error}
                </div>
              )}

              <Button
                type='submit'
                disabled={loading||preview}
                className='w-full h-10 bg-teal-700 hover:bg-teal-800 shadow-lg shadow-sky-500/25 rounded-xl text-sm font-medium transition-all'
              >
                {loading ? (
                  <div className='w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin' />
                ) : (
                  <LogIn className='w-4 h-4' />
                )}
                {t('loginButton')}
              </Button>
            </form>
            <a className="block text-center text-sm font-semibold mt-4 text-teal-800 underline" href="/school-demo/activities" target="_blank" rel="noopener noreferrer">{lang==='ar'?'تجربة المدرسة والأسرة · حالة افتراضية':'School & family tour · Fictional case'} ↗</a>
          </CardContent>
        </Card>

      </div>
    </div>
  );
}