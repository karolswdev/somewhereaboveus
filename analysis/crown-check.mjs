// Short interaction and continuity check. Run from the repository root with Chrome installed.
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const { zones } = JSON.parse(readFileSync('specs/world_architecture.json'))
const server = await createServer({
  server: { host: '127.0.0.1', port: 5678, hmr: false, watch: null },
  logLevel: 'error',
})
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
const p = await browser.newPage({ viewport: { width: 832, height: 468 } })
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
p.on('response', (r) => {
  if (r.status() >= 400) errors.push(r.url())
})
p.on('requestfailed', (r) => errors.push(r.url()))
try {
  await p.goto(server.resolvedUrls.local[0] + '?audit')
  await p.waitForSelector('#enter:enabled')
  assert.equal(await p.locator('[data-stock][aria-pressed=true]').getAttribute('data-stock'), 'Worn VHS')
  assert.equal(await p.evaluate(() => audit.engine.world.arrival.value), 0)
  await p.click('#enter')
  await p.waitForFunction(
    () => audit.engine.world.arrival.value > 0.12 && audit.audio.ctx?.state === 'running',
  )
  const wide = await p.evaluate(() => audit.engine.camera.fov)
  await p.keyboard.down('w')
  await p.waitForFunction(() => !audit.engine.settling)
  await p.keyboard.up('w')
  await p.waitForFunction(() => audit.engine.world.arrival.value === 1)
  assert(wide > (await p.evaluate(() => audit.engine.camera.fov)))
  await p.evaluate(async () => {
    const { ctx, master } = audit.audio
    // Listen on an unamplified branch. Count only complete silent render quanta.
    const src = `class Meter extends AudioWorkletProcessor{
      process(inputs){
        const a=inputs[0][0]
        if(a)this.port.postMessage([a.some(v=>!Number.isFinite(v)),a.every(v=>v===0)])
        return true
      }
    }registerProcessor("meter",Meter)`
    const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }))
    await ctx.audioWorklet.addModule(url)
    URL.revokeObjectURL(url)
    const meter = (window.meter = new AudioWorkletNode(ctx, 'meter'))
    window.blocks = { count: 0, silent: 0, invalid: 0 }
    meter.port.onmessage = ({ data: [invalid, silent] }) => {
      blocks.count++
      blocks.silent += Number(silent)
      blocks.invalid += Number(invalid)
    }
    master.connect(meter)
    meter.connect(ctx.destination)
    const { world: w, camera: c } = audit.engine
    c.position.set(13.16, 1.67, -24)
    window.rider = w.scene.getObjectByName('Ascending').position.z
  })
  await p.waitForFunction(
    () => audit.engine.world.scene.getObjectByName('Cabinet pyramids').userData.near > 0.53,
  )
  assert(await p.evaluate(() => rider > audit.engine.world.scene.getObjectByName('Ascending').position.z))
  await p.evaluate(() => audit.engine.camera.position.set(3.1, 1.67, 8))
  await p.keyboard.press('e')
  await p.waitForFunction(
    () => audit.engine.world.witness.value > 0.61 && audit.engine.world.resonance.start > 0,
  )
  console.log('Worn VHS, arrival, interruption, rider, glass and disc OK')
  let flumes = 0
  for (const { id, prev, next } of zones.slice(1).concat(zones[0])) {
    const result = await p.evaluate(
      ({ id, prev, next }) => {
        audit.load(id)
        const e = audit.engine,
          w = e.world,
          r = w.rides,
          c = e.camera
        const check = (v, desc) => {
          if (!v) throw Error(id + ' ' + desc)
        }
        for (const to of [prev, next])
          check(
            w.gates.some((g) => g.target === to),
            'missing ' + to,
          )
        w.resonance.send()
        if (id === 'ritual') {
          check(!w.blocked(0, 1.67, 2.86) && w.blocked(0, 1.67, 2.24), 'basin access')
          c.position.set(0, 1.67, 2.86)
          w.resonance.send()
        }
        if (w.organ) for (const key of [0, 2, 4, 7]) w.organ.note(key)
        // Step ride physics directly without waiting out an entire circuit.
        const ride = () => {
          let frames = 0
          do {
            r.advance(1 / 30, e.velocity)
            check(c.position.toArray().every(Number.isFinite), 'invalid trajectory')
          } while (r.active && ++frames < 1100)
          check(!r.active && frames > 20, 'ride did not finish')
        }
        for (const f of r.flumes) {
          c.position.copy(f.mouth)
          c.position.y += 1.67
          ride()
        }
        if (id === 'park') {
          c.position.set(-11, 3, 3)
          r.toggleCoaster()
          ride()
        }
        if (id === 'spires') {
          r.chute.start()
          ride()
          check(r.chute.padDistance < 5, 'lift')
        }
        if (id === 'mall') {
          for (let i = 0; i < 50; i++) {
            c.position.set(-3.1, 1.67, 8)
            w.update(1 + i / 24, 1 / 24)
          }
          check(w.witness.value > 0.48, 'resting disc')
          check(w.scene.getObjectByName('Cabinet pyramids').userData.remembered, 'memory')
          c.position.set(6.37, 1.67, -14)
          for (let i = 0; i < 505; i++) e.walk(1 / 30, 0, 0, false)
          check(c.position.y > 6.7, 'escalator')
        }
        return r.flumes.length
      },
      { id, prev, next },
    )
    flumes += result
    await p.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
    )
  }
  assert.equal(flumes, 4)
  const blocks = await p.evaluate(() => window.blocks)
  console.log(
    '34 scenes, ring routes, score, organ, four flumes, coaster, chute, escalator and return',
    blocks,
  )
  assert(blocks.count > 0 && !blocks.silent && !blocks.invalid)
  assert.deepEqual(errors, [])
} finally {
  if (errors.length) console.error(errors.slice(0, 5))
  await browser.close()
  await server.close()
}
