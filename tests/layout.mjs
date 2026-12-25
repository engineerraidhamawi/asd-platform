import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
export async function verifyLayout(origin,accounts){
  assert.equal(origin,'http://127.0.0.1:3321')
  const resolve=createRequire(process.env.HOME+'/layout.cjs').resolve
  // Use the bundled Amazon Linux 2023 shared libraries in the isolated build container.
  process.env.AWS_EXECUTION_ENV='AWS_Lambda_nodejs20.x'
  const chromium=(await import(pathToFileURL(resolve('@sparticuz/chromium')))).default
  const driver=(await import(pathToFileURL(resolve('playwright-core')))).default
  const browser=await driver.chromium.launch({args:chromium.args.filter(a=>a!=='--disable-web-security'),executablePath:await chromium.executablePath(),headless:true})
  try {
    const page=await browser.newPage({viewport:{width:1152,height:660}})
    page.setDefaultTimeout(14000)
    page.on('response',r=>{if(r.request().method()==='POST')console.log('LAYOUT POST',new URL(r.url()).pathname,r.status())})
    page.on('pageerror',err=>console.log('layout browser error',err.message.slice(0,130)))
    const measure=async label=>{
      await page.evaluate(()=>document.fonts.ready)
      await page.waitForTimeout(350)
      const data=await page.evaluate(()=>{
        const all=sel=>Array.from(document.querySelectorAll(sel))
        const rows=all('.patient-entry')
        return [innerWidth,document.documentElement.scrollWidth,Math.round(rows[0]?.getBoundingClientRect().height||0),rows.filter(el=>el.getBoundingClientRect().bottom<=innerHeight).length, Math.round(all('[data-slot=card]')[0]?.getBoundingClientRect().height||0)]
      })
      console.log('LAYOUT',label,data.join(','))
      if(label.startsWith('patients-')&&data[0]>900){assert.ok(data[2]>0&&data[2]<=54);assert.ok(data[3]>=6)}
    }
    async function enter(role){
      await page.context().clearCookies()
      if(role){
        const [name,value]=accounts[role].cookie.split('=')
        await page.context().addCookies([{name,value,url:origin}])
      }
      await page.goto(origin)
      await page.locator(role?'main[data-view]':'.login-clinic form').first().waitFor()
    }
    async function view(v){
      console.log('Opening layout',v)
      await page.locator('[data-nav="'+v+'"]:visible').first().click()
      await page.locator('main[data-view="'+v+'"]').waitFor()
      await page.waitForTimeout(500)
      await measure(v)
    }
    await enter(null);await measure('login')
    await enter('patient');await page.locator('.patient-entry').first().waitFor();await measure('parent')
    await enter('admin');await page.locator('main table').first().waitFor();await measure('admin-users')
    await view('admin-questions');await view('audit-log')
    await enter('monitor');await measure('monitor-dashboard');await view('monitor-data')
    await enter('doctor')
    await page.locator('.c-tiles').waitFor()
    await measure('dashboard')
    await page.locator('.c-settings').click()
    await page.locator('main[data-view="profile"] input').first().waitFor()
    await measure('profile')
    await view('clinical-queue')
    await view('clinical-reports')
    await page.locator('.c-row').first().click()
    await page.locator('main details').first().waitFor()
    await measure('review-results')
    await view('clinical-history')
    await page.locator('.c-actions button').last().click()
    await page.locator('.directory [data-slot=card] input').first().waitFor()
    await measure('register')
    await view('dashboard')
    await page.locator('.c-actions button').first().click()
    await page.locator('.patient-entry').first().waitFor()
    await measure('choose-patient')
    await view('patients')
    await page.locator('.patient-entry').first().waitFor()
    for(const [width,height] of [[1152,660],[1366,768],[390,844],[1152,660]]){
      await page.setViewportSize({width,height})
      await measure('patients-ar')
    }
    await page.locator('.c-head button').filter({hasText:'EN'}).first().click()
    await page.locator('.patient-entry').first().waitFor()
    await measure('patients-en')
    await page.locator('.patient-id button').first().click()
    await page.locator('main[data-view="patient-detail"] h1').waitFor()
    await measure('record')
    await page.locator('main button.bg-teal-700').first().click()
    await page.waitForTimeout(1400)
    console.log('LAYOUT transition',await page.locator('main').first().getAttribute('data-view'),(await page.locator('main').first().innerText()).slice(0,110))
    await page.locator('main[data-view="consent"] [data-slot=card]').first().waitFor()
    await measure('consent')
    for(const b of await page.locator('main [data-slot=card] button').all())await b.click()
    await page.locator('main .ui-action').first().click()
    await page.locator('main[data-view="assess-questionnaire"] [data-slot=card]').first().waitFor()
    await measure('questionnaire')
  } finally {await browser.close()}
}