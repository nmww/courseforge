#!/usr/bin/env node
/**
 * 把 index.html 及其 libs/ 依赖内联，生成真正单文件、零外部依赖的
 * CourseForge.standalone.html（满足「统一下发、双击即开、完全离线」要求）。
 *
 * 用法：node build_singlefile.js
 */
const fs = require('fs');
const path = require('path');

const root = __dirname;
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

// 1) 内联 CSS
let out = html.replace(/<link[^>]+href="libs\/([^"]+\.css)"[^>]*>/g, (m, file) => {
  const css = fs.readFileSync(path.join(root, 'libs', file), 'utf8');
  return `<style>\n${css}\n</style>`;
});

// 2) 内联 JS（避免内联内容中的 </script> 提前截断，统一转义）
out = out.replace(/<script\s+src="libs\/([^"]+\.js)"><\/script>/g, (m, file) => {
  let js = fs.readFileSync(path.join(root, 'libs', file), 'utf8');
  js = js.replace(/<\/script>/gi, '<\\/script>');
  return `<script>\n${js}\n</script>`;
});

const dest = path.join(root, 'CourseForge.standalone.html');
fs.writeFileSync(dest, out);
console.log('✅ 已生成单文件：', dest, '(', (out.length / 1024).toFixed(0), 'KB )');
