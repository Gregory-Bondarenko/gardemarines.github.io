const { chromium } = require('playwright')
const assert = require('node:assert/strict')

async function check(browser, path, width, reducedMotion, animated) {
  const mobile = width === 390
  const page = await browser.newPage({
    viewport: { width, height: mobile ? 844 : 900 },
    isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 3 : 1, reducedMotion
  })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.addInitScript(() => {
    window.framesDrawn = 0
    const proto = WebGL2RenderingContext.prototype
    const draw = proto.drawElements
    proto.drawElements = function (...args) {
      if (this.canvas.classList.contains('ocean')) window.framesDrawn++
      return draw.apply(this, args)
    }
  })
  await page.goto(new URL(path, process.env.BASE_URL || 'http://127.0.0.1:8817/').href)
  if (animated) await page.waitForFunction(() => window.framesDrawn > 2, null, {timeout: 15000})
  await page.waitForTimeout(1200)
  const metrics = () => page.evaluate(() => {
    const resources = performance.getEntriesByType('resource')
    return {
      t: performance.now(), frames: window.framesDrawn,
      bytes: resources.reduce((sum, r) => sum + r.encodedBodySize,
        performance.getEntriesByType('navigation')[0].encodedBodySize),
      scene: resources.filter(r => /\/(scene.js|sky.webp|aurora-layer.svg|sea.css)$/.test(r.name)).length
    }
  })
  const a = await metrics()
  assert.equal(a.scene, animated ? 4 : 0)
  if (!animated) assert.equal(a.frames, 0)
  await page.waitForTimeout(animated ? 5400 : 500)
  const b = await metrics()
  console.log(path, width, reducedMotion, b.bytes, 'bytes', ((b.frames-a.frames)*1000/(b.t-a.t)).toFixed(1), 'ocean FPS')
  if (animated) {
    assert.ok(b.frames > a.frames)
    await page.evaluate(() => scrollTo({top: document.body.scrollHeight, behavior:'instant'}))
    await page.waitForTimeout(800)
    const paused = await metrics()
    await page.waitForTimeout(1100)
    assert.equal((await metrics()).frames, paused.frames)
    await page.evaluate(() => scrollTo({top:0, behavior:'instant'}))
    await page.waitForFunction(n => window.framesDrawn > n, paused.frames)
  }
  assert.deepEqual(errors, [])
  await page.close()
}

async function main() {
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge' })
  try {
    for (const path of ['/', '/en/']) {
      await check(browser, path, 1440, 'no-preference', true)
      await check(browser, path, 390, 'no-preference', false)
      await check(browser, path, 1440, 'reduce', false)
    }
  } finally {
    await browser.close()
  }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
