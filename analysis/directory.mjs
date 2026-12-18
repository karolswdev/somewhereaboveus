// Run from the repository root to regenerate the README images in Chrome.
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { mkdtempSync, writeFileSync, unlinkSync, rmdirSync, readFileSync, mkdirSync } from 'node:fs'
import { chromium } from 'playwright'
import { createServer } from 'vite'
const server = await createServer({
  server: { host: '127.0.0.1', port: 5597, hmr: false, watch: null, strictPort: true },
  logLevel: 'error',
})
let browser
try {
  await server.listen()
  browser = await chromium.launch({ channel: 'chrome' })
  const dir = 'docs/'
  mkdirSync(dir + 'atlas', { recursive: true })
  const p = await browser.newPage({ viewport: { width: 1680, height: 710 } })
  await p.goto(server.resolvedUrls.local[0] + 'analysis/check.html')
  await p.waitForFunction(() => window.shot !== undefined)
  if (process.argv.includes('--ride')) await captureRide(p)
  else await captureDirectory(p, dir)
} finally {
  await browser?.close()
  await server.close()
}

async function captureDirectory(p, dir) {
  await p.addStyleTag({
    content: `
@font-face{font-family:Italiana;src:url('/node_modules/@fontsource/italiana/files/italiana-latin-400-normal.woff2')}
@font-face{font-family:DM;src:url('/node_modules/@fontsource/dm-sans/files/dm-sans-latin-500-normal.woff2')}
body{background:#100915}
#title{position:fixed;inset:0;color:#fff4d8;text-shadow:0 2px 3vw #260524,0 1px 5px #1c0c2e88;display:grid;place-content:center;text-align:center;background:radial-gradient(ellipse at 50% 49%,#160b22ae,transparent 69%),linear-gradient(180deg,#10082335,transparent 75%,#14081c4d)}
#title h1{font:400 9.57vw/1.1 Italiana;letter-spacing:-.026em;word-spacing:.055em;padding-right:.05em}
#title p{filter:drop-shadow(0 1px 5px #160e1f);margin:1.42vw auto 1.2vw;font:400 1.53vw DM;letter-spacing:.41em;text-indent:.41em;text-transform:uppercase}
#title div{display:flex;align-items:center;justify-content:center;gap:1.3vw;margin:0 auto 1.36vw}
#title img{width:5.9vw;filter:drop-shadow(0 1px 8px #2c172d)}
#title div:before,#title div:after{content:'';width:7.8vw;height:1.2px;background:linear-gradient(to right,transparent,#ffedc8)}
#title div:after{transform:rotate(180deg)}
`,
  })
  await p.evaluate(async () => {
    document.body.insertAdjacentHTML(
      'beforeend',
      '<section id="title"><div><img src="/mark.svg"></div><h1>Somewhere Above</h1><p>An interactive dream</p></section>',
    )
    await document.fonts.ready
  })
  const frame = async ({ id, pos, look, fov, t = 6.5, name }) => {
    await p.evaluate(
      ({ id, pos, look, fov, t }) => {
        if (e.world?.id !== id) shot(id, t)
        const { world: w, camera: c } = e
        c.position.set(...(pos || w.start))
        c.lookAt(...(look || w.look))
        c.fov = fov || w.fov
        c.updateProjectionMatrix()
        e.draw(t, 0.016)
        e.draw(t, 0.016)
      },
      { id, pos, look, fov, t },
    )
    await p.screenshot({ path: dir + name + '.jpg', quality: name === 'title' ? 94 : 87 })
  }
  await frame({ id: 'mall', name: 'title', pos: [0, 1.67, 18.3], look: [0, 4.35, -2], fov: 57 })
  await p.setViewportSize({ width: 650, height: 810 })
  await p.addStyleTag({
    content: `
#title{padding:7.5vw 0 8.5vw;display:flex;flex-direction:column;justify-content:space-between;align-items:center;background:linear-gradient(180deg,#0d091ca1,transparent 25%,transparent 56%,#0f0617bf 90%,#10091de6)}
#title h1{font-size:12vw;line-height:1.02;letter-spacing:-.029em}
#title p{margin:0;font:400 3.75vw DM;letter-spacing:.28em}
#title p:before,#title p:after{content:'';display:inline-block;vertical-align:middle;width:11vw;height:.3vw;background:linear-gradient(90deg,transparent,#ffefcc);margin:0 3vw}
#title p:after{transform:rotate(180deg)}
#title:before{content:'';position:absolute;inset:2.5vw;border:1.5px solid #ffebc35c}
`,
  })
  await p.evaluate(() => e.resize())
  // The print titles are deliberately short. Each deep link keeps the scene ID.
  const { zones } = JSON.parse(readFileSync('specs/world_architecture.json'))
  const labels = {
    emerge: 'Emergence',
    sanctum: 'Sanctum',
    arcade: 'The Arcade',
    lobby: 'Rotunda',
    procession: 'Procession',
    curtain: 'Star Drapes',
    ritual: 'Anointing',
    valley: 'The Valley',
    reservoir: 'Cascades',
    bubbles: 'Bubbles',
    spores: 'Spore City',
    pyramids: 'Pyramids',
    forest: 'The Grove',
    temple: 'Chromatic',
    canal: 'The Canal',
    villa: 'Moonrise',
    cloud: 'Cloud City',
    spires: 'The Spires',
    masks: 'The Masks',
    apex: 'Cloud Gate',
    terrace: 'The Terrace',
    disc: 'World Disc',
    maze: 'Cypress Maze',
  }
  const camera = {
    emerge: [[0, 1.6, 11.15], [0, 2.4, -5], 69],
    organ: [[0, 1.5, 14.7], [0, 6.65, 0], 64],
    apex: [[0, 1.68, -12.1], [0, 5.75, -29.5], 56, 8.35],
    spires: [[0.25, 41.9, 16.3], [0, 40, -9], 62, 5],
    masks: [[-13.49, 2.23, -4.03], [-15.46, 2.574, -3.94], 60],
  }
  for (const [i, { id, title }] of zones.entries()) {
    const num = String(i + 1).padStart(2, '0')
    if (id === 'maze') {
      await p.setViewportSize({ width: 1680, height: 560 })
      await p.evaluate(() => e.resize())
      await p.addStyleTag({
        content: `
   #title{padding:3vw 0}
   #title h1{font-size:6.4vw}
   #title p{font-size:1.55vw}
   #title p:before,#title p:after{width:7vw;height:1px;margin:0 1vw}
   #title:before{inset:.86vw}`,
      })
    }
    await p.evaluate(
      ([num, title]) => {
        document.querySelector('#title').innerHTML = '<p>Atlas ' + num + '</p><h1>' + title + '</h1>'
      },
      [num, labels[id] || title],
    )
    const [pos, look, fov, t] = camera[id] || []
    await frame({ id, pos, look, fov, t, name: 'atlas/' + id })
  }
}

// Simulate at 60 Hz and sample every third frame. Reduce the tape noise
// for the animated WebP so the encoder can reuse detail across frames.
async function captureRide(p) {
  await p.setViewportSize({ width: 816, height: 336 })
  await p.evaluate(() => e.resize())
  const dir = mkdtempSync(join(tmpdir(), 'skymall-'))
  const files = []
  try {
    await p.evaluate(() => {
      shot('spires', 1)
      const { world: w, camera: c, deck: d } = e
      c.position.set(0, 41.67, 16.63)
      c.lookAt(...w.look)
      d.film.u.grain.value = 0.12
      d.film.u.lines.value = 0.25
      w.rides.chute.start()
    })
    for (let i = 0; i < 18 * 20; i++) {
      const data = await p.evaluate((i) => {
        for (let j = 0; j < 3; j++) {
          e.zoom(1 / 60, false)
          e.walk(1 / 60, 0, 0, false)
        }
        e.draw(4.5 + i / 20, 0.05)
        return e.renderer.domElement.toDataURL('image/png').split(',')[1]
      }, i)
      const file = join(dir, i + '.png')
      writeFileSync(file, Buffer.from(data, 'base64'))
      files.push(file)
    }

    execFileSync('img2webp', [
      '-loop',
      '0',
      '-lossy',
      '-q',
      '62',
      '-m',
      '3',
      '-d',
      '50',
      ...files,
      '-o',
      'docs/vertigo.webp',
    ])
    execFileSync('cwebp', ['-quiet', '-q', '87', files[125], '-o', 'docs/crest.webp'])
  } finally {
    for (const file of files) unlinkSync(file)
    rmdirSync(dir)
  }
}
