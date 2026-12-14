import {chromium} from '@playwright/test'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
const browser=await chromium.launch({channel:'chrome'})
try{
const p=await browser.newPage({viewport:{width:1360,height:768}})
const errors=[],widths=[]
p.on('pageerror',e=>errors.push(e.message))
const click=n=>p.getByRole('button',{name:n,exact:true}).first().click()
await p.goto(process.env.AION_URL||'http://127.0.0.1:8000')
await p.locator('.planet').first().waitFor()
await click('Settings')
for(const i of [0,2,1]){
await p.locator('.settings select').first().selectOption(String(i))
await p.waitForTimeout(1200)
await p.locator('.planet').first().waitFor()
assert.equal(await p.locator('.planet').count(),9)
widths.push(await p.locator('canvas').evaluate(c=>c.width))
}
await click('Settings')
await click('Earth')
await p.locator('aside h2').waitFor()
await click('Close')
await p.context().setOffline(true)
await click('Genesis')
await p.getByLabel('Initial speed').fill('23')
await p.getByText('Elliptical orbit',{exact:true}).waitFor()
await click('Observatory')
await p.locator('.planet').first().waitFor()
await p.context().setOffline(false)
assert.deepEqual(errors,[])
writeFileSync('../.check/audit/quality.json',JSON.stringify({widths,errors,offlineReturn:true}))
console.log({widths,errors})
}finally{await browser.close()}
