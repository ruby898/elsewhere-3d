#!/usr/bin/env node
/**
 * Verifies local content integrity before build/deploy:
 * - Unique product ids, codes, plotIndexes
 * - Every product screenshot and relatedArticleSlug resolves
 * - Every local /images/* and /videos/* reference in articles exists in public/
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const PRODUCTS_DIR = path.join(ROOT, 'src/content/products');
const ARTICLES_DIR = path.join(ROOT, 'src/content/articles/zh');

const errors = [];

function checkPublicAsset(refPath, sourceLabel) {
  if (!refPath.startsWith('/')) return;
  const clean = refPath.split(/[?#]/)[0];
  const full = path.join(PUBLIC_DIR, clean.slice(1));
  if (!fs.existsSync(full)) {
    errors.push(`Missing asset ${clean} (referenced by ${sourceLabel})`);
  }
}

// 1. Collect valid article slugs and verify article media links
const articleSlugs = new Set();
const articleFiles = fs.readdirSync(ARTICLES_DIR).filter((f) => f.endsWith('.md') || f.endsWith('.mdx'));
const assetRegex = /(?:src=|!\[[^\]]*\]\()(?:"|')?(\/(?:images|videos)\/[^)"'\s]+)/g;

for (const file of articleFiles) {
  const full = path.join(ARTICLES_DIR, file);
  const content = fs.readFileSync(full, 'utf-8');
  const slugMatch = content.match(/^slugKey:\s*["']?([^\s"']+)["']?/m);
  if (slugMatch) articleSlugs.add(slugMatch[1]);

  const bodyWithoutFences = content.replace(/```[\s\S]*?```/g, '');
  let m;
  while ((m = assetRegex.exec(bodyWithoutFences)) !== null) {
    checkPublicAsset(m[1], `articles/zh/${file}`);
  }
}

// 2. Verify products uniqueness and references
const ids = new Set();
const codes = new Set();
const plotIndexes = new Set();
const productFiles = fs.readdirSync(PRODUCTS_DIR).filter((f) => f.endsWith('.json'));

for (const file of productFiles) {
  const full = path.join(PRODUCTS_DIR, file);
  const data = JSON.parse(fs.readFileSync(full, 'utf-8'));

  if (ids.has(data.id)) errors.push(`Duplicate product id: ${data.id} (${file})`);
  ids.add(data.id);

  if (codes.has(data.code)) errors.push(`Duplicate product code: ${data.code} (${file})`);
  codes.add(data.code);

  if (plotIndexes.has(data.plotIndex)) errors.push(`Duplicate product plotIndex: ${data.plotIndex} (${file})`);
  plotIndexes.add(data.plotIndex);

  if (data.relatedArticleSlug && !articleSlugs.has(data.relatedArticleSlug)) {
    errors.push(`Broken relatedArticleSlug "${data.relatedArticleSlug}" in products/${file}`);
  }

  for (const shot of data.screenshots ?? []) {
    checkPublicAsset(shot, `products/${file}`);
  }
}

if (errors.length > 0) {
  console.error(`[verify:assets] Found ${errors.length} issue(s):`);
  for (const err of errors) console.error(`  - ${err}`);
  process.exit(1);
}

console.log(`[verify:assets] OK — ${productFiles.length} products, ${articleFiles.length} articles verified.`);
