import { chromium } from 'playwright'
import { createServer } from 'vite'
import { readFileSync, mkdirSync } from 'node:fs'
const ids = JSON.parse(readFileSync('specs/world_architecture.json'))
  .zones.map((z) => z.id)
  .filter((id) => !['emerge', 'sanctum', 'spires', 'masks', 'apex', 'terrace', 'disc', 'maze'].includes(id))
const output = 'analysis/qa/crown/' + (process.argv[2] || 'after')
mkdirSync(output, { recursive: true })
const server = await createServer({
  root: process.env.CROWN_ROOT || process.cwd(),
  server: { host: '127.0.0.1', port: 5676, hmr: false, watch: null },
  logLevel: 'error',
})
await server.listen()
const b = await chromium.launch({ channel: 'chrome' })
const p = await b.newPage({ viewport: { width: 1280, height: 720 } })
const fail = (m) => {
  console.error(m)
  process.exitCode = 1
}
p.on('pageerror', fail)
p.on('console', (m) => {
  if (m.type() === 'error') fail(m.text())
})
p.on('response', (r) => {
  if (r.status() >= 400) fail(r.url())
})
try {
  await p.goto(server.resolvedUrls.local[0] + 'analysis/check.html')
  await p.waitForFunction(() => window.shot !== undefined)
  for (const id of process.argv.length > 3 ? process.argv.slice(3) : ids) {
    const views = id === 'mall' ? ['mall', 'vitrine', 'mezzanine', 'harmonic'] : [id]
    for (const view of views) {
      await p.evaluate(
        ({ view, id }) => {
          if (view === id) shot(id, 5)
          const { camera: c, world: w } = e
          if (view === 'vitrine') {
            c.position.set(11.51, 1.78, -11.47)
            c.lookAt(15.15, 2.02, -12)
          }
          if (view === 'mezzanine') {
            c.position.set(11, 6.87, 14.2)
            c.lookAt(-4, 5, -4)
          }
          if (view === 'harmonic') {
            c.position.set(3.1, 1.67, 8)
            w.resonance.send()
            for (let i = 0; i < 100; i++) w.update(5 + i * 0.025, 0.025)
            c.position.set(-2.31, 2.17, 17.69)
            c.lookAt(2.4, 4.34, 4.41)
          }
          const t = view === 'harmonic' ? 7.5 : 5
          e.draw(t, 0.02)
          e.draw(t, 0.02)
        },
        { view, id },
      )
      await p.screenshot({ path: output + '/' + view + '.jpg', quality: 96 })
      if (
        ['ritual', 'spores', 'bubbles', 'gorge', 'desert', 'temple'].includes(view) &&
        output.endsWith('/after')
      ) {
        await p.evaluate((id) => {
          const { world: w } = e
          w.resonance.send()
          e.draw(id === 'ritual' ? 6.63 : 6.14, 0.02)
        }, id)
        await p.screenshot({ path: output + '/' + view + '-echo.jpg', quality: 96 })
      }
      console.log(view)
    }
  }
  if (output.endsWith('/after') && (process.argv.length < 4 || process.argv.includes('mall'))) {
    await p.evaluate(() => shot('mall', 4))
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const z = [-24, -18, -12, -6][i]
        await p.evaluate(
          ({ s, z }) => {
            const c = e.camera,
              w = e.world
            c.position.set(12.16 * s, 1.87, z + 0.23)
            c.lookAt(15.1 * s, 2.14, z)
            for (let j = 0; j < 21; j++) w.update(4 + j / 20, 0.05)
            e.draw(5, 0.01)
          },
          { s, z },
        )
        await p.screenshot({ path: output + '/case' + (s === 1 ? i : i + 4) + '.jpg' })
      }
  }
} finally {
  await b.close()
  await server.close()
}
