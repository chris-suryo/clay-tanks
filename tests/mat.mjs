import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/chromium' })
const page = await b.newPage()
const img = await page.evaluate(() => {
  const a = document.createElement('canvas')
  a.width = 1920
  a.height = 1080
  const c = a.getContext('2d'),
    light = c.createRadialGradient(350, 250, 0, 890, 460, 1230)
  light.addColorStop(0, '#24634d')
  light.addColorStop(1, '#082f2c')
  c.fillStyle = light
  c.fillRect(0, 0, 1920, 1080)
  for (let i = 0; i < 36; i++) {
    c.fillStyle = '#acd6ad51'
    c.fillRect(22 + i * 62, 0, 2, 1080)
    c.fillRect(0, 13 + i * 62, 1920, 2)
  }
  function metal(w, h, palette) {
    const g = c.createLinearGradient(0, 0, 0, h)
    palette.forEach((s, i) => g.addColorStop(i / (palette.length - 1), s))
    c.fillStyle = g
    c.beginPath()
    c.roundRect(0, 0, w, h, Math.min(h / 2, 16))
    c.fill()
  }
  function shadow(y) {
    c.shadowOffsetY = y
    c.shadowColor = '#081413ad'
    c.shadowBlur = y
  }
  c.save()
  c.translate(-48, 822)
  c.rotate(0.33)
  shadow(13)
  metal(630, 147, ['#ffeed7', '#bdbaad', '#cac9bd', '#969188'])
  shadow(0)
  c.fillStyle = '#38332e'
  c.font = 'bold 24px sans-serif'
  for (let i = 1; i < 63; i++) {
    c.fillRect(i * 10, 0, 2, i % 10 === 0 ? 45 : i % 5 === 0 ? 33 : 21)
    if (i % 10 === 0) c.fillText(i / 10, i * 10 - 7, 75)
  }
  c.restore()
  c.save()
  c.translate(1330, 1000)
  c.rotate(-0.27)
  c.beginPath()
  c.moveTo(192, 8)
  c.bezierCurveTo(-54, -115, -54, 121, 192, 30)
  c.lineWidth = 11
  c.strokeStyle = '#bd9369'
  shadow(10)
  c.stroke()
  c.translate(168, -5)
  metal(100, 50, ['#eed4ac', '#ba8354', '#845031'])
  c.translate(77, -16)
  metal(440, 86, ['#f2c185', '#b77840', '#753e1b'])
  c.restore()
  c.lineCap = 'round'
  for (let i = 0; i < 168; i++) {
    let t = i * 0.081,
      r = 5 + t * 4.6,
      x = 110 + Math.cos(t) * r,
      y = 105 + Math.sin(t) * r
    shadow(6)
    c.beginPath()
    c.arc(x, y, 13, 0, 7)
    c.fillStyle = '#c47513'
    c.fill()
  }
  shadow(0)
  for (let i = 0; i < 168; i++) {
    let t = i * 0.081,
      r = 5 + t * 4.6
    c.beginPath()
    c.arc(108 + Math.cos(t) * r, 100 + Math.sin(t) * r, 9, 0, 7)
    c.fillStyle = '#eca72c'
    c.fill()
  }
  const im = c.getImageData(0, 0, 1920, 1080)
  let seed = 132
  for (let i = 0; i < im.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    let v = (seed / 4294967296 - 0.5) * 16
    for (let j = 0; j < 3; j++) im.data[i + j] += v
  }
  c.putImageData(im, 0, 0)
  return a.toDataURL('image/webp', 0.95).split(',')[1]
})
writeFileSync('public/plates/menu.webp', Buffer.from(img, 'base64'))
await b.close()
