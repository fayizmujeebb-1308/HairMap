const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict'), ts = require('typescript')
const payloads=[
 '**Progress**\n\n- <img src=x onerror=alert(1)>\n- <script>alert(2)</script>\n\nText & details',
 '**<svg/onload=alert(1)>**',
 '- </li></ul><iframe srcdoc="<script>alert(1)</script>">',
 '<a href="javascript:alert(1)">click</a>\n\n<img src=x onerror="alert(2)">',
 '&lt;img src=x onerror=alert(1)&gt;',
 "<style>body{display:none}</style><input autofocus onfocus='alert(1)'>",
 '[link](javascript:alert(1))\n\n**safe bold**',
]
for(const file of ['app/components/AIAnalysis.tsx','app/components/CoachChat.tsx']){
 const source=fs.readFileSync(file,'utf8'),start=source.indexOf('function renderMarkdown('),end=source.indexOf('\nexport default',start)
 assert(start>=0&&end>start)
 const code=ts.transpileModule(source.slice(start,end),{compilerOptions:{target:ts.ScriptTarget.ES2017}}).outputText
 const context={};vm.createContext(context);vm.runInContext(code,context)
 for(const payload of payloads){
  const html=context.renderMarkdown(payload)
  // Only the formatter's fixed tags may be introduced. All user/provider markup stays text.
  const tags=html.match(/<[^>]*>/g)||[]
  assert(tags.every(tag=>/^<\/?(?:p|strong|li)>$/.test(tag)||/^<ul class="[a-z0-9 .-]+">$/.test(tag)||tag==='</ul>'),file+': unsupported markup '+tags.join(' '))
  assert(!/<(?:img|script|svg|iframe|a|input|style)\b/i.test(html),file)
 }
 const formatted=context.renderMarkdown(payloads[0]);assert(formatted.includes('<strong>Progress</strong>'));assert(formatted.includes('<li>&lt;img'));assert(formatted.includes('&lt;script&gt;'));assert(formatted.includes('Text &amp; details'))
}
console.log('Passed both actual summary/chat formatters against hostile HTML, SVG, attributes, entities and URL markup while retaining only fixed paragraph/bold/list tags.')
