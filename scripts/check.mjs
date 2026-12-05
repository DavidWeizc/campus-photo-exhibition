import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const jsFiles = [
  'vite.config.js',
  'playwright.config.js',
  'src/main.js',
  'src/js/data.js',
  'src/js/storage.js',
  'src/js/gallery.js',
  'src/js/plan.js',
  'tests/exhibition.spec.js',
];

console.log('=== 1. JavaScript 静态语法检查 (node --check) ===');
for (const rel of jsFiles) {
  const full = path.join(root, rel);
  execFileSync(process.execPath, ['--check', full], { stdio: 'inherit' });
  console.log(`  OK  ${rel}`);
}

console.log('\n=== 2. gallery-data.json 结构与必填字段检查 ===');
const dataPath = path.join(root, 'public/data/gallery-data.json');
const items = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));
if (!Array.isArray(items) || items.length === 0) {
  throw new Error('gallery-data.json 必须是非空数组');
}

const required = ['id', 'category', 'title', 'src', 'alt', 'description'];
const seen = new Set();
for (const [idx, item] of items.entries()) {
  for (const key of required) {
    if (typeof item[key] !== 'string' || item[key].trim() === '') {
      throw new Error(`第 ${idx + 1} 条记录缺少必填字符串字段: ${key}`);
    }
  }
  if (seen.has(item.id)) {
    throw new Error(`存在重复作品 ID: ${item.id}`);
  }
  seen.add(item.id);
  const imgRel = item.src.replace(/^\.\//, '');
  const imgFull = path.join(root, 'public', imgRel);
  if (!fs.existsSync(imgFull)) {
    throw new Error(`图片素材缺失: public/${imgRel}`);
  }
}
console.log(`  OK  共校验 ${items.length} 条展品记录与对应本地图片素材，全部通过。`);
