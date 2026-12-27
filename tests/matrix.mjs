// CI-compatible published link comparison. Two versioned configurations on each side.
// Route only public JSON requests to local fixtures. No outside site or provider is contacted.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const base=process.env.BASE_URL||'http://127.0.0.1:5173'
assert.match(base,/^http:\/\/(127\.0\.0\.1|localhost):\d+$/)
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
try{
 for(const requested of ['v1','v2']) for(const published of ['v1','v2']){
  const page=await browser.newPage()
  page.setDefaultTimeout(20000)
  const caller='https://studio.example'
  const peer='https://catalog.example'
  const reader='catalog_'+published
  const db={
    [caller+'/agent-manifest.json']:{networks:[{name:'editor',front_man:'lead',hocon:'editor.json'}],allowed_peers:[peer]},
    [caller+'/editor.json']:{tools:[{name:'lead',tools:['lookup']}]},
    [caller+'/links.json']:{networks:{editor:{lookup:peer+'/catalog_'+requested}}},
    [peer+'/agent-manifest.json']:{networks:[{name:reader,front_man:'search',hocon:'index.json'}]},
    [peer+'/index.json']:{tools:[{name:'search'}]},
  }
  let reads=0
  await page.route('**/*',route=>{
   const req=route.request()
   if(req.method()!=='GET')return route.abort()
   if(new URL(req.url()).origin===base)return route.continue()
   if(!Object.hasOwn(db,req.url()))return route.abort()
   reads++
   return route.fulfill({json:db[req.url()],headers:{'Access-Control-Allow-Origin':'*'}})
  })
  const click=name=>page.getByRole('button',{name,exact:true}).first().click()
  await page.goto(base+'/#/workbench')
  await page.getByLabel('Caller network URL').fill(caller+'/editor')
  await page.getByLabel('Peer network URL').fill(peer+'/'+reader)
  await click('Test connection')
  assert.equal(reads,0)
  await click('Allow and check')
  await page.locator('.results').waitFor()
  const verdict=await page.locator('.title .badge').innerText()
  assert.equal(verdict,requested===published?'Link matched':'Link mismatch')
  assert.equal(reads,5)
  if(requested!==published){
    await click('Review repair')
    await click('Review access')
    await click('Allow and check')
    await page.getByText('Preview matched',{exact:true}).first().waitFor()
    assert.equal(reads,10)
    assert.equal(db[caller+'/links.json'].networks.editor.lookup,peer+'/catalog_'+requested)
  }
  console.log(JSON.stringify({requested,published,verdict,reads,preview:requested!==published}))
  await page.close()
 }
}finally{await browser.close()}
