import { chromium, firefox, webkit } from 'playwright-core'
import assert from 'node:assert/strict'
const base = process.env.BASE_URL || 'http://127.0.0.1:5173'
const name = process.env.BROWSER || 'chrome'
const browser = await (name === 'webkit'
  ? webkit.launch()
  : name === 'firefox'
    ? firefox.launch()
    : chromium.launch({ channel: name }))
console.log(name, browser.version())
const errors = []
const shots = process.env.UI_SHOTS
const routes = [
  'dashboard',
  'agents',
  'workbench',
  'inspector',
  'traces',
  'diagnosis',
  'repairs',
  'monitoring',
  'docs',
  'settings',
]
try {
  for (const [width, height] of [
    [1524, 718],
    [375, 812],
    [320, 640],
    [768, 1024],
    [1081, 660],
    [1366, 768],
    [1920, 1080],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      deviceScaleFactor: shots ? 0.35 : 1,
      reducedMotion: 'reduce',
    })
    page.setDefaultTimeout(15000)
    page.on('pageerror', (e) => errors.push(e.message))
    const check = async (name) => {
      await page.evaluate(() => document.fonts.ready)
      const issues = await page.evaluate(() => {
        const findings = []
        if (document.documentElement.scrollWidth > innerWidth) findings.push('horizontal overflow')
        const side = document.querySelector('.pmSide')
        const rows = document.querySelectorAll('.inspectDetails dl div')
        if (
          rows.length &&
          rows[1].getBoundingClientRect().top + 0.1 < rows[0].getBoundingClientRect().bottom
        )
          findings.push('inspector rows overlap')
        if (side && side.scrollHeight > side.clientHeight + 1)
          findings.push('sidebar overflow ' + (side.scrollHeight - side.clientHeight))
        const nav = document.querySelector('.pmTop')
        if (nav) {
          const gap =
            document.querySelector('.pmKicker').getBoundingClientRect().top -
            nav.getBoundingClientRect().bottom
          if (gap > 105) findings.push('hero top gap ' + Math.round(gap))
          for (const el of document.querySelectorAll(
            '.pmTop > *, .pmHero h1, .pmButtons a, .pmBelt button, .pmSection h2',
          )) {
            if (
              el.getBoundingClientRect().right > innerWidth ||
              el.scrollWidth > el.clientWidth + 2
            )
              findings.push(el.className + ' clipped ' + el.textContent.slice(0, 22))
          }
        }
        return findings
      })
      if (issues.length) errors.push([width, name, ...issues])
      if (shots && [1524, 375].includes(width))
        await page.screenshot({
          path: `test-results/${shots}/${width}-${name}.png`,
          fullPage: true,
          animations: 'disabled',
        })
    }
    const modal = async (name, selector) => {
      await page.locator(selector).first().click()
      const dialog = page.getByRole('dialog')
      await dialog.waitFor()
      if (
        await dialog.evaluate(
          (el) =>
            el.scrollWidth > el.clientWidth + 1 || el.getBoundingClientRect().right > innerWidth,
        )
      ) {
        errors.push([width, name, 'dialog overflow'])
      }
      await check(name)
      await dialog.getByRole('button', { name: 'Close', exact: true }).click()
    }
    await page.goto(base)
    await page.locator('.pmHero').waitFor()
    await check('home')
    if (width <= 800) {
      await page.locator('.pmMenu').click()
      await page.locator('.pmLinks').waitFor()
      await page.keyboard.press('Escape')
      await page.locator('.pmLinks').waitFor({ state: 'hidden' })
    }
    await page.keyboard.press('PageDown')
    await page.waitForFunction(() => scrollY > 0)
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.getByRole('link', { name: 'Open dashboard' }).click()
    for (const r of routes) {
      await page.goto(base + '/#/' + r)
      await page.locator(`.pmSide a[href="#/${r}"][aria-current]`).waitFor({ state: 'attached' })
      await check(r)
      assert(await page.getByRole('link', { name: 'Home', exact: true }).isVisible())
      if (r === 'dashboard' && width <= 1080) {
        await page.locator('.pmHamburger').click()
        await page.locator('.pmSide').waitFor()
        await check('menu')
        await page.keyboard.press('Escape')
        await page.locator('.pmSide').waitFor({ state: 'hidden' })
      }
      if ([375, 1524].includes(width)) {
        if (r === 'agents') await modal('register', '.pageHeading button.pmAction')
        if (r === 'workbench') await modal('receipt', '.pageHeading button.secondary')
        if (r === 'settings') await modal('guide', '.pmToolbar [aria-label="Guide"]')
      }
    }
    await page.locator('.pmHomeLink').click()
    await page.locator('.pmHero').waitFor()
    await page.locator('.pmButtons a[href="/?demo"]').click()
    await page.locator('.exitDemo').waitFor()
    await check('playground')
    if ([375, 1524].includes(width)) {
      for (const tab of ['Run history', 'Inspector', 'Workbench']) {
        await page.getByRole('button', { name: tab, exact: true }).first().click()
        await check('demo-' + tab)
      }
      await modal('scenarios', '.pageHeading .controls button.secondary')
      await modal('demo-settings', '.tools [aria-label="Settings"]')
    }
    await page.locator('.wordmark').click()
    await page.locator('.pmHero').waitFor()
    await page.close()
  }
  assert.deepEqual(errors, [])
  console.log('Homepage, workspace and Playground layout passed at seven viewport sizes.')
} finally {
  await browser.close()
}
