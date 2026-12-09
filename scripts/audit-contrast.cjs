const fs = require('fs')
const css = fs.readFileSync('app/globals.css', 'utf8')
function luminance(hex) {
  const c = hex.match(/[a-f0-9]{2}/gi).map(x => parseInt(x, 16) / 255)
    .map(x => x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)
  return c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722
}
const results = []
for (const theme of ['botanical', 'editorial', 'midnight']) {
  const body = css.split(`:root[data-theme="${theme}"] {`)[1].split('}')[0]
  const tokens = Object.fromEntries([...body.matchAll(/(--[\w-]+):\s*(#[a-f0-9]{6})/gi)].map(m => [m[1], m[2]]))
  for (const foreground of ['--text-primary', '--text-secondary', '--text-tertiary', '--color-primary']) {
    const light = luminance(tokens[foreground]), dark = luminance(tokens['--bg-card'])
    const ratio = (Math.max(light, dark) + 0.05) / (Math.min(light, dark) + 0.05)
    results.push({ theme, foreground, background: '--bg-card', ratio: +ratio.toFixed(2), normalTextPass: ratio >= 4.5 })
  }
}
const date = new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())
fs.writeFileSync('audit-verification/theme-contrast-'+date+'.json', JSON.stringify(results, null, 2) + '\n')
console.log(JSON.stringify(results, null, 2))
