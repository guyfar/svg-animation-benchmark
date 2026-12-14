#!/usr/bin/env node
/**
 * Zero-dependency SVG Animation Benchmark Verifier
 *
 * Usage:
 *   1. Audit the entire CC0 corpus & SHA256SUMS.txt:
 *        node scripts/verify.mjs
 *
 *   2. Verify 0% <path d="..."> coordinate distortion between a source corpus
 *      SVG and an animated SVG exported by any animator:
 *        node scripts/verify.mjs --compare corpus/09-nested-transform-orbit.svg animated.svg
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const CORPUS_DIR = path.join(ROOT_DIR, 'corpus');
const SUMS_PATH = path.join(CORPUS_DIR, 'SHA256SUMS.txt');

const XSS_PATTERNS = [
  { name: '<script>', re: /<script\b/i },
  { name: '<iframe>', re: /<iframe\b/i },
  { name: '<foreignObject>', re: /<foreignObject\b/i },
  { name: 'inline on* handler', re: /\son[a-z]+\s*=/i },
  { name: 'javascript: URI', re: /javascript\s*:/i },
  {
    name: 'external href/xlink:href',
    re: /\b(?:xlink:)?href\s*=\s*["']\s*https?:\/\//i,
  },
];

function sha256(bufOrStr) {
  return crypto.createHash('sha256').update(bufOrStr).digest('hex');
}

function normalizePathD(d) {
  return d.replace(/\s+/g, ' ').trim();
}

function extractPathDs(svg) {
  const results = [];
  const pathTagRe = /<path\b([^>]*?)\/?>/gi;
  let match;
  while ((match = pathTagRe.exec(svg)) !== null) {
    const attrs = match[1];
    const dMatch = /\bd\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(attrs);
    if (dMatch) {
      results.push(normalizePathD(dMatch[1] ?? dMatch[2] ?? ''));
    }
  }
  return results;
}

function extractViewBox(svg) {
  const rootMatch = /<svg\b[^>]*>/i.exec(svg);
  if (!rootMatch) return null;
  const vbMatch = /\bviewBox\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(rootMatch[0]);
  if (!vbMatch) return null;
  const raw = (vbMatch[1] ?? vbMatch[2] ?? '').trim();
  const nums = raw.split(/[\s,]+/).map(Number);
  if (nums.length !== 4 || nums.some((n) => !Number.isFinite(n))) return null;
  if (nums[2] <= 0 || nums[3] <= 0) return null;
  return { raw, nums };
}

function extractShapeCount(svg) {
  const matches = svg.match(
    /<(?:path|circle|ellipse|rect|polygon|polyline|line|text)\b/gi
  );
  return matches ? matches.length : 0;
}

function scanSecurityThreats(svg) {
  const hits = [];
  for (const { name, re } of XSS_PATTERNS) {
    if (re.test(svg)) hits.push(name);
  }
  return hits;
}

function auditSvgXml(svg) {
  const errors = [];
  const openCount = (svg.match(/<svg\b/gi) || []).length;
  const closeCount = (svg.match(/<\/svg>/gi) || []).length;
  if (openCount !== 1 || closeCount !== 1) {
    errors.push(`Expected 1 <svg> root, found open=${openCount} close=${closeCount}`);
  }
  const vb = extractViewBox(svg);
  if (!vb) {
    errors.push('Missing or invalid viewBox="x y width height"');
  }
  const threats = scanSecurityThreats(svg);
  if (threats.length > 0) {
    errors.push(`Security threat(s): ${threats.join(', ')}`);
  }
  const pathDs = extractPathDs(svg);
  const shapeCount = extractShapeCount(svg);
  if (shapeCount === 0) {
    errors.push('Contains zero vector shape elements');
  }
  return {
    ok: errors.length === 0,
    errors,
    viewBox: vb?.raw ?? 'INVALID',
    pathCount: pathDs.length,
    shapeCount,
    pathHash: sha256(pathDs.join('\n')).slice(0, 12),
    pathDs,
  };
}

function runCompare(sourcePath, animatedPath) {
  const srcRaw = fs.readFileSync(sourcePath, 'utf8');
  const animRaw = fs.readFileSync(animatedPath, 'utf8');

  const srcAudit = auditSvgXml(srcRaw);
  const animAudit = auditSvgXml(animRaw);

  const failures = [];
  if (!srcAudit.ok) {
    failures.push(`Source SVG failed audit: ${srcAudit.errors.join('; ')}`);
  }
  if (!animAudit.ok) {
    failures.push(`Animated SVG failed audit: ${animAudit.errors.join('; ')}`);
  }
  if (srcAudit.viewBox !== animAudit.viewBox) {
    failures.push(
      `viewBox mutated: source="${srcAudit.viewBox}" vs animated="${animAudit.viewBox}"`
    );
  }

  // Every source <path d="..."> must appear verbatim in the animated output
  const animPathBag = new Map();
  for (const d of animAudit.pathDs) {
    animPathBag.set(d, (animPathBag.get(d) || 0) + 1);
  }
  let missingPaths = 0;
  for (const d of srcAudit.pathDs) {
    const remaining = animPathBag.get(d) || 0;
    if (remaining <= 0) {
      missingPaths += 1;
    } else {
      animPathBag.set(d, remaining - 1);
    }
  }
  if (missingPaths > 0) {
    failures.push(
      `Path distortion detected: ${missingPaths}/${srcAudit.pathCount} source <path d> strings were mutated or dropped`
    );
  }

  console.log(`Source:   ${sourcePath}`);
  console.log(`Animated: ${animatedPath}`);
  console.log(
    `viewBox:  ${srcAudit.viewBox} -> ${animAudit.viewBox}`
  );
  console.log(
    `<path d>: ${srcAudit.pathCount} source paths | ${srcAudit.pathCount - missingPaths}/${srcAudit.pathCount} preserved verbatim`
  );

  if (failures.length > 0) {
    console.error('\nFAIL:');
    for (const f of failures) console.error(`  - ${f}`);
    process.exit(1);
  }

  console.log('\nPASS: 0% <path d> distortion, intact viewBox, 0 XSS vectors.');
  process.exit(0);
}

function runCorpusAudit() {
  const files = fs
    .readdirSync(CORPUS_DIR)
    .filter((f) => f.endsWith('.svg'))
    .sort();

  if (files.length === 0) {
    console.error('No .svg fixtures found in corpus/');
    process.exit(1);
  }

  const expectedSums = new Map();
  if (fs.existsSync(SUMS_PATH)) {
    const lines = fs
      .readFileSync(SUMS_PATH, 'utf8')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    for (const line of lines) {
      const m = /^([a-f0-9]{64})\s+\*?(.+)$/i.exec(line);
      if (m) expectedSums.set(m[2].trim(), m[1].toLowerCase());
    }
  }

  let failCount = 0;
  let totalPaths = 0;
  let totalShapes = 0;

  console.log(
    'Fixture                               | Bytes | Shapes | Paths | viewBox            | PathHash     | Status'
  );
  console.log(
    '--------------------------------------|-------|--------|-------|--------------------|--------------|-------'
  );

  for (const file of files) {
    const fullPath = path.join(CORPUS_DIR, file);
    const buf = fs.readFileSync(fullPath);
    const svg = buf.toString('utf8');
    const digest = sha256(buf);
    const res = auditSvgXml(svg);

    if (expectedSums.size > 0) {
      const expected = expectedSums.get(file);
      if (!expected) {
        res.ok = false;
        res.errors.push('Missing entry in corpus/SHA256SUMS.txt');
      } else if (expected !== digest) {
        res.ok = false;
        res.errors.push(`SHA-256 mismatch (expected ${expected.slice(0, 12)}…, got ${digest.slice(0, 12)}…)`);
      }
    }

    totalPaths += res.pathCount;
    totalShapes += res.shapeCount;
    if (!res.ok) failCount += 1;

    const status = res.ok ? 'PASS' : `FAIL (${res.errors.join('; ')})`;
    console.log(
      `${file.padEnd(37)} | ${String(buf.length).padStart(5)} | ${String(res.shapeCount).padStart(6)} | ${String(res.pathCount).padStart(5)} | ${res.viewBox.padEnd(18)} | ${res.pathHash} | ${status}`
    );
  }

  if (expectedSums.size > 0 && expectedSums.size !== files.length) {
    console.error(
      `\nFAIL: SHA256SUMS.txt lists ${expectedSums.size} entries, found ${files.length} SVG files.`
    );
    process.exit(1);
  }

  console.log(
    `\nSummary: ${files.length - failCount}/${files.length} fixtures PASSED (${totalShapes} vector shapes, ${totalPaths} <path d> curves, 0 XSS vectors).`
  );

  if (failCount > 0) {
    process.exit(1);
  }
}

const args = process.argv.slice(2);
if (args[0] === '--compare') {
  if (!args[1] || !args[2]) {
    console.error(
      'Usage: node scripts/verify.mjs --compare <source.svg> <animated.svg>'
    );
    process.exit(2);
  }
  runCompare(args[1], args[2]);
} else {
  runCorpusAudit();
}
