// Vendor fix for Payload 3.88.0: `validatePDF` rejects valid modern PDFs that
// use a cross-reference *stream* (no literal `xref` keyword near EOF), so floor
// plan PDF uploads fail with HTTP 400 while images work.
//
// This patches node_modules/payload at install time (postinstall). It is
// idempotent: it only edits the file when the original buggy block is present,
// and is a no-op once already patched. Safe to run on every install.
//
// If Payload is upgraded and the code no longer matches, the script logs a
// warning but never fails the install. A version guard below makes a Payload
// upgrade LOUD so the patch can be re-derived (otherwise modern PDFs would
// silently 400 again).

import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const target = path.resolve(__dirname, '..', 'node_modules', 'payload', 'dist', 'utilities', 'validatePDF.js')
const EXPECTED_PAYLOAD_VERSION = '3.88.0'

// Version guard: warn loudly (but don't fail install) if Payload moved off the
// version this patch was written for — the validatePDF heuristic may need to be
// re-derived for the new version.
try {
  const payloadPkg = path.resolve(__dirname, '..', 'node_modules', 'payload', 'package.json')
  if (existsSync(payloadPkg)) {
    const version = JSON.parse(readFileSync(payloadPkg, 'utf8')).version
    if (version !== EXPECTED_PAYLOAD_VERSION) {
      console.warn(
        `[patch-payload] Payload is v${version}, but this validatePDF patch targets ` +
          `v${EXPECTED_PAYLOAD_VERSION}. The patch may no longer apply / PDF uploads may 400. ` +
          `Re-derive scripts/patch-payload-validate-pdf.mjs for the new version.`,
      )
    }
  }
} catch {
  /* ignore — best-effort guard */
}

const OLD = `export function validatePDF(buffer) {
    // Check for PDF header
    const header = buffer.subarray(0, 8).toString('latin1');
    if (!header.startsWith('%PDF-')) {
        return false;
    }
    // Check for EOF marker and xref table
    const endSize = Math.min(1024, buffer.length);
    const end = buffer.subarray(buffer.length - endSize).toString('latin1');
    if (!end.includes('%%EOF') || !end.includes('xref')) {
        return false;
    }
    return true;
}`

const NEW = `export function validatePDF(buffer) {
    // Check for PDF header
    const header = buffer.subarray(0, 8).toString('latin1');
    if (!header.startsWith('%PDF-')) {
        return false;
    }
    // Accept either a classic \`xref\` table or a cross-reference *stream*
    // (\`startxref\` -> \`/Type /XRef\`), which modern tools (PDF 1.5+/2.0,
    // Acrobat/CAD/design exports) emit without a literal \`xref\` keyword.
    const full = buffer.toString('latin1');
    const hasXrefTable =
        full.includes('xref\\n') || full.includes(' xref') || full.includes('xref ');
    const hasXrefStream =
        full.includes('startxref') ||
        full.includes('/Type /XRef') ||
        full.includes('/Type/XRef');
    if (!hasXrefTable && !hasXrefStream) {
        return false;
    }
    // \`%%EOF\` may live anywhere before the end of file.
    if (!full.includes('%%EOF')) {
        return false;
    }
    return true;
}`

try {
  if (!existsSync(target)) {
    console.log('[patch-payload] payload not installed yet, skipping validatePDF patch.')
    process.exit(0)
  }

  const current = readFileSync(target, 'utf8')

  if (current.includes('cross-reference *stream*')) {
    console.log('[patch-payload] validatePDF already patched, skipping.')
    process.exit(0)
  }

  if (!current.includes(OLD)) {
    console.warn(
      '[patch-payload] validatePDF.js does not match the expected buggy version. ' +
        'Skipping patch (payload may have been upgraded).',
    )
    process.exit(0)
  }

  writeFileSync(target, current.replace(OLD, NEW), 'utf8')
  console.log('[patch-payload] Patched payload validatePDF to accept cross-reference-stream PDFs.')
  process.exit(0)
} catch (err) {
  console.warn('[patch-payload] Failed to patch validatePDF:', err?.message ?? err)
  process.exit(0)
}
