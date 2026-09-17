#!/usr/bin/env node
// Build a single self-contained HTML documentation site from docs/reference/*.md
//
// Usage:  node scripts/build-docs-site.mjs
// Output: docs/site/index.html
//
// Deliberately dependency-free and offline: no markdown package, no CDN, no network.
// The Markdown subset supported is exactly the subset the reference documents use:
// headings, paragraphs, fenced code, blockquotes, tables, ordered/unordered lists,
// horizontal rules, and inline code / bold / italic / links.

import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from 'node:fs'
import { join, dirname, basename } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const refDir = join(root, 'docs', 'reference')
const outDir = join(root, 'docs', 'site')
const outFile = join(outDir, 'index.html')

const escapeHtml = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// ---------- inline ----------

const CODE_TOKEN = '\u0000'

function renderInline(text) {
  const codes = []
  // Pull code spans out first so their contents are never re-parsed.
  let s = text.replace(/`([^`]+)`/g, (_m, code) => {
    codes.push(code)
    return `${CODE_TOKEN}${codes.length - 1}${CODE_TOKEN}`
  })

  s = escapeHtml(s)

  // Links. Relative .md links become in-page anchors.
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, label, href) => {
    let target = href
    const external = /^https?:\/\//.test(href)
    if (!external && href.endsWith('.md')) target = '#' + basename(href, '.md')
    if (!external && href.startsWith('#')) target = href
    const attrs = external ? ' target="_blank" rel="noopener"' : ''
    return `<a href="${target}"${attrs}>${label}</a>`
  })

  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  s = s.replace(/(^|[\s(])\*([^*\n]+)\*/g, '$1<em>$2</em>')

  s = s.replace(new RegExp(CODE_TOKEN + '(\\d+)' + CODE_TOKEN, 'g'), (_m, i) => {
    return `<code>${escapeHtml(codes[Number(i)])}</code>`
  })

  return s
}

// ---------- blocks ----------

// A line that begins a new block, and therefore cannot be a wrapped continuation.
const isBlockStart = (line) =>
  /^(#{1,6})\s/.test(line) ||
  /^```/.test(line) ||
  /^\s*\|/.test(line) ||
  /^>\s?/.test(line) ||
  /^\s*[-*]\s+/.test(line) ||
  /^\s*\d+\.\s+/.test(line) ||
  /^---+\s*$/.test(line)

// Split a table row on unescaped pipes only, then unescape the pipes that were
// escaped so a cell can legitimately contain `|` (e.g. a union type).
function splitRow(row) {
  return row
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split(/(?<!\\)\|/)
    .map((c) => c.trim().replace(/\\\|/g, '|'))
}

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[`*_[\]()]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 60)
}

function renderMarkdown(md) {
  const lines = md.replace(/\r\n/g, '\n').split('\n')
  const out = []
  const headings = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]

    // fenced code
    if (/^```/.test(line)) {
      const lang = line.slice(3).trim()
      const buf = []
      i += 1
      while (i < lines.length && !/^```/.test(lines[i])) {
        buf.push(lines[i])
        i += 1
      }
      i += 1
      const cls = lang ? ` class="language-${escapeHtml(lang)}"` : ''
      out.push(`<pre><code${cls}>${escapeHtml(buf.join('\n'))}</code></pre>`)
      continue
    }

    // horizontal rule
    if (/^---+\s*$/.test(line)) {
      out.push('<hr />')
      i += 1
      continue
    }

    // heading
    const h = line.match(/^(#{1,6})\s+(.*)$/)
    if (h) {
      const level = h[1].length
      const raw = h[2].trim()
      const id = slugify(raw)
      headings.push({ level, text: raw, id })
      out.push(`<h${level} id="${id}">${renderInline(raw)}<a class="anchor" href="#${id}" aria-label="Link to this section">#</a></h${level}>`)
      i += 1
      continue
    }

    // table
    if (/^\s*\|/.test(line) && i + 1 < lines.length && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1])) {
      const header = splitRow(line)
      i += 2
      const body = []
      while (i < lines.length && /^\s*\|/.test(lines[i])) {
        body.push(splitRow(lines[i]))
        i += 1
      }
      const thead = `<thead><tr>${header.map((c) => `<th>${renderInline(c)}</th>`).join('')}</tr></thead>`
      const tbody = `<tbody>${body
        .map((r) => `<tr>${r.map((c) => `<td>${renderInline(c)}</td>`).join('')}</tr>`)
        .join('')}</tbody>`
      out.push(`<div class="table-wrap"><table>${thead}${tbody}</table></div>`)
      continue
    }

    // blockquote
    if (/^>\s?/.test(line)) {
      const buf = []
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        buf.push(lines[i].replace(/^>\s?/, ''))
        i += 1
      }
      // Split on blank quote lines into separate paragraphs.
      const paras = buf.join('\n').split(/\n\s*\n/)
      out.push(`<blockquote>${paras.map((p) => `<p>${renderInline(p.replace(/\n/g, ' '))}</p>`).join('')}</blockquote>`)
      continue
    }

    // unordered list
    if (/^\s*[-*]\s+/.test(line)) {
      const items = []
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        let text = lines[i].replace(/^\s*[-*]\s+/, '')
        i += 1
        // Absorb wrapped continuation lines into the same item.
        while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i])) {
          text += ' ' + lines[i].trim()
          i += 1
        }
        items.push(text)
      }
      out.push(`<ul>${items.map((t) => `<li>${renderInline(t)}</li>`).join('')}</ul>`)
      continue
    }

    // ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items = []
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        let text = lines[i].replace(/^\s*\d+\.\s+/, '')
        i += 1
        while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i])) {
          text += ' ' + lines[i].trim()
          i += 1
        }
        items.push(text)
      }
      out.push(`<ol>${items.map((t) => `<li>${renderInline(t)}</li>`).join('')}</ol>`)
      continue
    }

    // blank
    if (!line.trim()) {
      i += 1
      continue
    }

    // paragraph
    const buf = []
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,6})\s/.test(lines[i]) &&
      !/^```/.test(lines[i]) &&
      !/^\s*\|/.test(lines[i]) &&
      !/^>\s?/.test(lines[i]) &&
      !/^\s*[-*]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i]) &&
      !/^---+\s*$/.test(lines[i])
    ) {
      buf.push(lines[i])
      i += 1
    }
    out.push(`<p>${renderInline(buf.join(' '))}</p>`)
  }

  return { html: out.join('\n'), headings }
}

// ---------- collect ----------

if (!existsSync(refDir)) {
  console.error(`No reference directory at ${refDir}`)
  process.exit(1)
}

const files = readdirSync(refDir)
  .filter((f) => f.endsWith('.md'))
  .sort()

if (files.length === 0) {
  console.error(`No Markdown files in ${refDir}`)
  process.exit(1)
}

const docs = files.map((file) => {
  const md = readFileSync(join(refDir, file), 'utf8')
  const { html, headings } = renderMarkdown(md)
  const slug = basename(file, '.md')
  // The first h1 is the document title; it becomes the page heading, not body copy.
  const titleHeading = headings.find((h) => h.level === 1)
  const title = titleHeading ? titleHeading.text : slug
  const body = html.replace(/<h1[^>]*>[\s\S]*?<\/h1>\n?/, '')
  const toc = headings.filter((h) => h.level === 2 || h.level === 3)
  const plain = md
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#*`>|_[\]]/g, ' ')
    .replace(/\s+/g, ' ')
    .toLowerCase()
  return { file, slug, title, body, toc, plain }
})

// ---------- page ----------

const generated = new Date().toISOString().slice(0, 10)

const navHtml = docs
  .map(
    (d, idx) => `
      <li class="nav-doc">
        <a href="#${d.slug}" data-doc="${d.slug}" class="${idx === 0 ? 'active' : ''}">
          <span class="nav-num">${String(idx + 1).padStart(2, '0')}</span>
          <span class="nav-title">${escapeHtml(d.title)}</span>
        </a>
        <ul class="nav-sub">
          ${d.toc
            .filter((h) => h.level === 2)
            .map((h) => `<li><a href="#${h.id}" data-doc="${d.slug}">${renderInline(h.text)}</a></li>`)
            .join('')}
        </ul>
      </li>`,
  )
  .join('')

const articlesHtml = docs
  .map(
    (d, idx) => `
      <article class="doc ${idx === 0 ? 'active' : ''}" id="${d.slug}" data-doc="${d.slug}" data-search="${escapeHtml(d.plain)}">
        <header class="doc-head">
          <p class="doc-kicker">Reference ${String(idx + 1).padStart(2, '0')} / ${String(docs.length).padStart(2, '0')}</p>
          <h1>${escapeHtml(d.title)}</h1>
        </header>
        ${d.body}
        <footer class="doc-foot">
          <a href="#${docs[0].slug}" data-doc="${docs[0].slug}" class="foot-link">Back to the top</a>
          <span class="foot-src">Source: docs/reference/${escapeHtml(d.file)}</span>
        </footer>
      </article>`,
  )
  .join('')

const page = `<!doctype html>
<html lang="en" data-theme="dark">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Real Estate Portal — Implementation Reference</title>
<meta name="description" content="Implementation reference documentation for the Real Estate Portal (Next.js 16 + Payload CMS 3.88)." />
<style>
  :root {
    --bg: #0d1117;
    --bg-alt: #131a22;
    --panel: #161d26;
    --panel-2: #1b232d;
    --border: #263140;
    --border-soft: #1e2833;
    --text: #e6edf3;
    --text-dim: #9aa7b4;
    --text-faint: #6b7887;
    --accent: #5aa9e6;
    --accent-dim: #2b6ca3;
    --warn: #e0a458;
    --warn-bg: #2a2113;
    --warn-border: #5c4620;
    --code-bg: #0b0f14;
    --radius: 10px;
    --mono: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace;
    --sans: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  }
  * { box-sizing: border-box; }
  html { scroll-behavior: smooth; }
  body {
    margin: 0;
    background: var(--bg);
    color: var(--text);
    font-family: var(--sans);
    font-size: 16px;
    line-height: 1.7;
    -webkit-font-smoothing: antialiased;
  }

  .layout { display: grid; grid-template-columns: 310px minmax(0, 1fr); min-height: 100vh; }

  /* ---------- sidebar ---------- */
  .sidebar {
    position: sticky; top: 0; align-self: start;
    height: 100vh; overflow-y: auto;
    background: var(--bg-alt);
    border-right: 1px solid var(--border);
    padding: 22px 16px 40px;
  }
  .brand { display: block; text-decoration: none; color: inherit; margin-bottom: 18px; }
  .brand h1 { font-size: 15px; margin: 0 0 3px; letter-spacing: .01em; }
  .brand p { margin: 0; font-size: 11.5px; color: var(--text-faint); font-family: var(--mono); }
  .search-wrap { position: relative; margin-bottom: 16px; }
  .search-wrap input {
    width: 100%; padding: 9px 30px 9px 11px;
    background: var(--panel); color: var(--text);
    border: 1px solid var(--border); border-radius: 8px;
    font-size: 13px; font-family: var(--sans);
  }
  .search-wrap input:focus { outline: none; border-color: var(--accent-dim); }
  .search-wrap .hint {
    position: absolute; right: 10px; top: 50%; transform: translateY(-50%);
    font-size: 10px; color: var(--text-faint); font-family: var(--mono);
  }
  .search-status { font-size: 11.5px; color: var(--text-faint); margin: -8px 0 12px; min-height: 16px; font-family: var(--mono); }

  nav ul { list-style: none; margin: 0; padding: 0; }
  .nav-doc { margin-bottom: 3px; }
  .nav-doc > a {
    display: flex; gap: 9px; align-items: baseline;
    padding: 7px 9px; border-radius: 7px;
    color: var(--text-dim); text-decoration: none; font-size: 13.5px;
  }
  .nav-doc > a:hover { background: var(--panel); color: var(--text); }
  .nav-doc > a.active { background: var(--panel-2); color: var(--text); box-shadow: inset 2px 0 0 var(--accent); }
  .nav-num { font-family: var(--mono); font-size: 11px; color: var(--text-faint); }
  .nav-sub { margin: 1px 0 8px 21px; border-left: 1px solid var(--border-soft); }
  .nav-sub li a {
    display: block; padding: 3px 0 3px 11px;
    font-size: 12.2px; color: var(--text-faint); text-decoration: none;
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  .nav-sub li a:hover { color: var(--accent); }
  .nav-doc.hidden, .nav-sub li.hidden { display: none; }

  /* ---------- content ---------- */
  .content { padding: 42px 52px 120px; max-width: 1000px; }
  .doc { display: none; }
  .doc.active { display: block; animation: fade .18s ease-out; }
  @keyframes fade { from { opacity: 0; transform: translateY(3px); } to { opacity: 1; transform: none; } }

  .doc-head { margin-bottom: 34px; padding-bottom: 20px; border-bottom: 1px solid var(--border); }
  .doc-kicker { margin: 0 0 8px; font-family: var(--mono); font-size: 11px; color: var(--text-faint); letter-spacing: .08em; text-transform: uppercase; }
  .doc-head h1 { margin: 0; font-size: 32px; line-height: 1.25; letter-spacing: -.015em; }

  .doc h2 {
    margin: 44px 0 14px; padding-top: 6px;
    font-size: 22px; letter-spacing: -.01em;
    border-top: 1px solid var(--border-soft);
  }
  .doc h2:first-of-type { border-top: none; margin-top: 30px; }
  .doc h3 { margin: 30px 0 10px; font-size: 17.5px; }
  .doc h4 { margin: 24px 0 8px; font-size: 15.5px; color: var(--text-dim); }
  .doc p { margin: 0 0 15px; }
  .doc a { color: var(--accent); text-decoration: none; border-bottom: 1px solid rgba(90,169,230,.3); }
  .doc a:hover { border-bottom-color: var(--accent); }
  .doc strong { color: #fff; font-weight: 620; }
  .doc ul, .doc ol { margin: 0 0 16px; padding-left: 24px; }
  .doc li { margin-bottom: 6px; }
  .doc li > strong:first-child { color: #fff; }
  .doc hr { border: none; border-top: 1px solid var(--border-soft); margin: 34px 0; }

  .anchor {
    margin-left: 8px; font-size: 14px; color: var(--text-faint);
    opacity: 0; border: none !important; transition: opacity .12s;
  }
  h2:hover .anchor, h3:hover .anchor { opacity: 1; }

  code {
    font-family: var(--mono); font-size: .855em;
    background: var(--code-bg); border: 1px solid var(--border-soft);
    padding: 1.5px 5px; border-radius: 5px; color: #9fd2f5;
  }
  pre {
    background: var(--code-bg); border: 1px solid var(--border);
    border-radius: var(--radius); padding: 16px 18px; overflow-x: auto; margin: 0 0 20px;
  }
  pre code { background: none; border: none; padding: 0; color: #cfe3f2; font-size: 12.8px; line-height: 1.65; }

  blockquote {
    margin: 0 0 20px; padding: 14px 18px;
    background: var(--warn-bg); border-left: 3px solid var(--warn);
    border-radius: 0 var(--radius) var(--radius) 0;
  }
  blockquote p { margin: 0; font-size: 14.6px; color: #f0dcc0; }
  blockquote p + p { margin-top: 10px; }
  blockquote strong { color: #fff; }
  blockquote code { background: rgba(0,0,0,.35); border-color: var(--warn-border); color: #ffd9a0; }

  .table-wrap { overflow-x: auto; margin: 0 0 22px; border: 1px solid var(--border); border-radius: var(--radius); }
  table { border-collapse: collapse; width: 100%; font-size: 13.6px; }
  th, td { text-align: left; padding: 9px 13px; border-bottom: 1px solid var(--border-soft); vertical-align: top; }
  th { background: var(--panel-2); font-weight: 600; color: #fff; white-space: nowrap; font-size: 12.6px; letter-spacing: .02em; }
  tbody tr:last-child td { border-bottom: none; }
  tbody tr:hover { background: rgba(255,255,255,.018); }
  td code { font-size: 12.2px; }

  .doc-foot {
    margin-top: 56px; padding-top: 20px; border-top: 1px solid var(--border);
    display: flex; justify-content: space-between; gap: 16px; flex-wrap: wrap;
    font-size: 12.5px; color: var(--text-faint);
  }
  .foot-link { color: var(--accent) !important; border: none !important; }
  .foot-src { font-family: var(--mono); font-size: 11.5px; }

  .menu-btn {
    display: none; position: fixed; bottom: 20px; right: 20px; z-index: 40;
    width: 46px; height: 46px; border-radius: 50%;
    background: var(--panel-2); color: var(--text);
    border: 1px solid var(--border); font-size: 18px; cursor: pointer;
    box-shadow: 0 6px 20px rgba(0,0,0,.45);
  }

  @media (max-width: 900px) {
    .layout { grid-template-columns: 1fr; }
    .sidebar {
      position: fixed; z-index: 50; width: 300px;
      transform: translateX(-100%); transition: transform .2s ease;
      box-shadow: 0 0 40px rgba(0,0,0,.6);
    }
    .sidebar.open { transform: none; }
    .content { padding: 28px 20px 110px; }
    .doc-head h1 { font-size: 25px; }
    .menu-btn { display: block; }
  }

  @media print {
    :root { --bg: #fff; --text: #111; --text-dim: #333; --text-faint: #666; --border: #ccc; --border-soft: #e3e3e3; --panel: #f6f6f6; --panel-2: #eee; }
    body { background: #fff; color: #111; }
    .layout { display: block; }
    .sidebar, .menu-btn, .anchor { display: none !important; }
    .content { padding: 0; max-width: none; }
    .doc { display: block !important; page-break-before: always; }
    .doc:first-of-type { page-break-before: avoid; }
    pre, blockquote, table { page-break-inside: avoid; }
  }
</style>
</head>
<body>
<div class="layout">
  <aside class="sidebar" id="sidebar">
    <a class="brand" href="#${docs[0].slug}">
      <h1>Real Estate Portal</h1>
      <p>Implementation reference · v${generated}</p>
    </a>
    <div class="search-wrap">
      <input id="search" type="search" placeholder="Search all documents" autocomplete="off" aria-label="Search documentation" />
      <span class="hint">/</span>
    </div>
    <div class="search-status" id="searchStatus"></div>
    <nav aria-label="Documentation">
      <ul id="navList">${navHtml}</ul>
    </nav>
  </aside>

  <main class="content" id="content">${articlesHtml}</main>
</div>
<button class="menu-btn" id="menuBtn" aria-label="Toggle navigation">&#9776;</button>

<script>
(function () {
  var docs = Array.prototype.slice.call(document.querySelectorAll('.doc'));
  var navDocs = Array.prototype.slice.call(document.querySelectorAll('.nav-doc'));
  var allNavLinks = Array.prototype.slice.call(document.querySelectorAll('#navList a'));
  var search = document.getElementById('search');
  var status = document.getElementById('searchStatus');
  var sidebar = document.getElementById('sidebar');

  function showDoc(slug) {
    var found = false;
    docs.forEach(function (d) {
      var on = d.dataset.doc === slug;
      d.classList.toggle('active', on);
      if (on) found = true;
    });
    navDocs.forEach(function (n) {
      var link = n.querySelector(':scope > a');
      if (link) link.classList.toggle('active', link.dataset.doc === slug);
    });
    if (!found && docs.length) docs[0].classList.add('active');
  }

  function currentSlug() {
    var raw = decodeURIComponent(location.hash.replace(/^#/, ''));
    if (!raw) return docs.length ? docs[0].dataset.doc : '';
    if (docs.some(function (d) { return d.dataset.doc === raw; })) return raw;
    // A heading anchor: find the document that contains it.
    var el = document.getElementById(raw);
    var parent = el && el.closest ? el.closest('.doc') : null;
    return parent ? parent.dataset.doc : (docs.length ? docs[0].dataset.doc : '');
  }

  function sync() {
    showDoc(currentSlug());
    sidebar.classList.remove('open');
    var target = decodeURIComponent(location.hash.replace(/^#/, ''));
    if (target) {
      var el = document.getElementById(target);
      if (el && el.classList.contains('doc')) window.scrollTo({ top: 0 });
    }
  }

  window.addEventListener('hashchange', sync);
  sync();

  // ---- search ----
  function clearSearch() {
    navDocs.forEach(function (n) {
      n.classList.remove('hidden');
      Array.prototype.forEach.call(n.querySelectorAll('.nav-sub li'), function (li) { li.classList.remove('hidden'); });
    });
    status.textContent = '';
  }

  function runSearch(q) {
    q = q.trim().toLowerCase();
    if (q.length < 2) { clearSearch(); return; }

    var hits = 0;
    docs.forEach(function (doc) {
      var inTitle = doc.querySelector('.doc-head h1').textContent.toLowerCase().indexOf(q) !== -1;
      var inBody = (doc.dataset.search || '').indexOf(q) !== -1;
      var nav = navDocs.filter(function (n) { return n.querySelector(':scope > a').dataset.doc === doc.dataset.doc; })[0];
      if (!nav) return;
      var match = inTitle || inBody;
      nav.classList.toggle('hidden', !match);
      if (match) hits += 1;

      Array.prototype.forEach.call(nav.querySelectorAll('.nav-sub li'), function (li) {
        var text = li.textContent.toLowerCase();
        li.classList.toggle('hidden', !(match && (inTitle || text.indexOf(q) !== -1 || inBody)));
      });
    });

    status.textContent = hits + (hits === 1 ? ' document' : ' documents') + ' match';
  }

  search.addEventListener('input', function () { runSearch(search.value); });
  search.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { search.value = ''; clearSearch(); search.blur(); return; }
    if (e.key === 'Enter') {
      var first = navDocs.filter(function (n) { return !n.classList.contains('hidden'); })[0];
      if (first) {
        var link = first.querySelector(':scope > a');
        location.hash = link.dataset.doc;
        showDoc(link.dataset.doc);
      }
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && document.activeElement !== search) { e.preventDefault(); search.focus(); }
  });

  document.getElementById('menuBtn').addEventListener('click', function () {
    sidebar.classList.toggle('open');
  });

  // Close the mobile drawer after choosing a document.
  allNavLinks.forEach(function (a) {
    a.addEventListener('click', function () { sidebar.classList.remove('open'); });
  });
})();
</script>
</body>
</html>
`

mkdirSync(outDir, { recursive: true })
writeFileSync(outFile, page, 'utf8')

const totalWords = docs.reduce((n, d) => n + d.plain.split(' ').length, 0)
console.log(`Built ${outFile}`)
console.log(`  ${docs.length} documents, ~${totalWords.toLocaleString('en-US')} words`)
docs.forEach((d, i) => console.log(`  ${String(i + 1).padStart(2, '0')}  ${d.title}  (${d.toc.filter((h) => h.level === 2).length} sections)`))
