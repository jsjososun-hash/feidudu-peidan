import { build } from 'esbuild'
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const root = import.meta.dirname
const srcDir = resolve(root, 'src')
const docsDir = resolve(root, 'docs')
const offlinePath = resolve(root, '..', '肥嘟嘟接龙配单工具-离线版.html')

mkdirSync(docsDir, { recursive: true })

const bundle = await build({
  entryPoints: [resolve(srcDir, 'app.js')],
  bundle: true,
  format: 'iife',
  target: ['es2020'],
  minify: true,
  write: false,
})

const jsCode = bundle.outputFiles[0].text
const cssCode = readFileSync(resolve(srcDir, 'style.css'), 'utf8')
const indexHtml = readFileSync(resolve(srcDir, 'index.html'), 'utf8')

writeFileSync(resolve(docsDir, '.nojekyll'), '\n', 'utf8')
writeFileSync(resolve(docsDir, 'app.js'), jsCode, 'utf8')
writeFileSync(resolve(docsDir, 'style.css'), cssCode, 'utf8')
copyFileSync(resolve(srcDir, 'logo.png'), resolve(docsDir, 'logo.png'))
copyFileSync(resolve(srcDir, 'cover.jpg'), resolve(docsDir, 'cover.jpg'))

const wechatMeta = `<link rel="canonical" href="https://jsjososun-hash.github.io/feidudu-peidan/">
<link rel="image_src" href="https://jsjososun-hash.github.io/feidudu-peidan/cover.jpg">
<meta property="og:url" content="https://jsjososun-hash.github.io/feidudu-peidan/">
<meta property="og:type" content="website">
<meta property="og:locale" content="zh_CN">
<meta property="og:site_name" content="肥嘟嘟肉业">
<meta property="og:image:secure_url" content="https://jsjososun-hash.github.io/feidudu-peidan/cover.jpg">
<meta property="og:image:type" content="image/jpeg">
<meta itemprop="name" content="肥嘟嘟肉业 · 接龙配单">
<meta itemprop="description" content="粘贴今日接龙，一键整理明日备货单和客户配单。">
<meta itemprop="image" content="https://jsjososun-hash.github.io/feidudu-peidan/cover.jpg">
<link rel="apple-touch-icon" href="cover.jpg">`

const docsHtml = indexHtml
  .replace('<link rel="icon" href="cover.jpg">', `${wechatMeta}\n<link rel="icon" href="cover.jpg" type="image/jpeg">`)
  .replace('href="style.css"', 'href="style.css?v=1"')
  .replace('<body>', '<body>\n<div style="height:0;overflow:hidden" aria-hidden="true"><img src="https://jsjososun-hash.github.io/feidudu-peidan/cover.jpg" width="360" height="360" alt="肥嘟嘟肉业接龙配单" fetchpriority="high" loading="eager"></div>')
  .replace('<script type="module" src="app.js"></script>', '<script src="app.js?v=1"></script>')
writeFileSync(resolve(docsDir, 'index.html'), docsHtml, 'utf8')

const logoDataUri = `data:image/png;base64,${readFileSync(resolve(srcDir, 'logo.png')).toString('base64')}`
const coverDataUri = `data:image/jpeg;base64,${readFileSync(resolve(srcDir, 'cover.jpg')).toString('base64')}`

const offlineHtml = indexHtml
  .replace('<title>肥嘟嘟肉业 · 接龙配单</title>', '<title>肥嘟嘟肉业 · 接龙配单（离线版）</title>')
  .replace('<link rel="icon" href="cover.jpg">', `<link rel="icon" href="${coverDataUri}">`)
  .replace('<link rel="stylesheet" href="style.css">', `<style>\n${cssCode}\n</style>`)
  .replace('src="logo.png"', `src="${logoDataUri}"`)
  .replace(
    '<script type="module" src="app.js"></script>',
    `<script>\n${jsCode.replace(/<\/script>/gi, '<\\/script>')}\n</script>`,
  )

writeFileSync(offlinePath, offlineHtml, 'utf8')
console.log('Built docs/ and offline bundle:', offlinePath)
