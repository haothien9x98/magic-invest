/**
 * Pure ES Module XSS-safe Markdown-to-HTML Renderer
 * Zero external dependencies. Designed for Magic Trader Academy ICT Knowledge Hub.
 *
 * Supports:
 * - Headings h1-h4 with deterministic Vietnamese-compatible GitHub-style slug IDs
 * - GFM Tables (with backtick-safe pipe splitting & <br> support)
 * - Blockquotes (nested block rendering)
 * - Ordered & nested unordered lists + task checkboxes
 * - Horizontal rules, fenced code blocks, inline code
 * - Bold, italic, strikethrough, bare URL autolinking
 * - Images with baseUrl resolution (collapsing `..` so /academy-files/* stays traversal-free),
 *   adjacent *caption* pairing into <figure class="doc-figure">, loading="lazy", class="doc-img",
 *   and click-to-zoom attributes
 * - Links: external http(s) open in _blank noopener; internal .md links emit data-doc-path
 */

const SAFE_EXTERNAL_URL_RE = /^https?:\/\//i;
const DANGEROUS_SCHEME_RE = /^(?:javascript|vbscript|data):/i;

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function slugifyHeading(rawText) {
  const plain = String(rawText ?? '')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/<\/?br\s*\/?>/gi, ' ')
    .replace(/[*_~]+/g, '')
    .trim()
    .toLowerCase();

  return plain
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s/g, '-');
}

function stripMarkdownToPlain(text) {
  return String(text ?? '')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\*\*\*([^*]+)\*\*\*/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/~~([^~]+)~~/g, '$1')
    .trim();
}

function extractBaseDirFromOptions(options = {}) {
  if (typeof options.docPath === 'string' && options.docPath.trim()) {
    const cleanDoc = options.docPath.trim().replace(/^\/+/, '');
    const idx = cleanDoc.lastIndexOf('/');
    return idx >= 0 ? cleanDoc.slice(0, idx) : '';
  }
  if (typeof options.baseUrl === 'string' && options.baseUrl.trim()) {
    let b = options.baseUrl.trim();
    if (b.startsWith('./academy-files/')) {
      b = b.slice('./academy-files/'.length);
    } else if (b.startsWith('./academy-files')) {
      b = b.slice('./academy-files'.length);
    } else if (b.startsWith('/academy-files/')) {
      b = b.slice('/academy-files/'.length);
    } else if (b.startsWith('/academy-files')) {
      b = b.slice('/academy-files'.length);
    }
    return b.replace(/^\/+|\/+$/g, '');
  }
  return '';
}

function resolveRelativeAcademyPath(baseDir, rawRel) {
  const cleaned = String(rawRel ?? '').trim().replace(/\\/g, '/');
  const combined = baseDir ? `${baseDir}/${cleaned}` : cleaned;
  const parts = [];
  for (const seg of combined.split('/')) {
    if (!seg || seg === '.') continue;
    if (seg === '..') {
      if (parts.length > 0) parts.pop();
      continue;
    }
    parts.push(seg);
  }
  return parts.join('/');
}

function resolveImageUrl(rawSrc, baseDir) {
  const src = String(rawSrc ?? '').trim();
  if (!src || DANGEROUS_SCHEME_RE.test(src)) return '';
  if (SAFE_EXTERNAL_URL_RE.test(src) || src.startsWith('./academy-files/') || src.startsWith('/uploads/')) {
    return src;
  }
  if (src.startsWith('/academy-files/')) {
    return `.${src}`;
  }
  const rel = src.startsWith('/') ? resolveRelativeAcademyPath('', src) : resolveRelativeAcademyPath(baseDir, src);
  if (!rel || /^web-app(\/|$)/i.test(rel)) return '';
  return `./academy-files/${rel}`;
}

function classifyLink(rawHref, baseDir) {
  const href = String(rawHref ?? '').trim();
  if (!href || DANGEROUS_SCHEME_RE.test(href)) {
    return { kind: 'blocked' };
  }
  if (SAFE_EXTERNAL_URL_RE.test(href)) {
    return { kind: 'external', href };
  }
  if (href.startsWith('#')) {
    let decoded = href.slice(1);
    try {
      decoded = decodeURIComponent(decoded);
    } catch {
      // Keep raw fragment if not valid percent-encoding
    }
    return { kind: 'anchor', anchor: decoded };
  }

  const hashIdx = href.indexOf('#');
  const filePart = hashIdx >= 0 ? href.slice(0, hashIdx) : href;
  let anchorPart = hashIdx >= 0 ? href.slice(hashIdx + 1) : '';
  if (anchorPart) {
    try {
      anchorPart = decodeURIComponent(anchorPart);
    } catch {
      // Keep raw fragment
    }
  }

  let decodedFile = filePart;
  try {
    decodedFile = decodeURIComponent(filePart);
  } catch {
    // Keep raw path
  }

  const resolved = resolveRelativeAcademyPath(baseDir, decodedFile);
  if (!resolved || /^web-app(\/|$)/i.test(resolved)) {
    return { kind: 'blocked' };
  }

  if (resolved.toLowerCase().endsWith('.md')) {
    return {
      kind: 'doc',
      docPath: resolved,
      anchor: anchorPart,
    };
  }

  return {
    kind: 'asset',
    href: `/academy-files/${resolved}`,
  };
}

function parseLinkTarget(rawInsideParens) {
  const trimmed = String(rawInsideParens ?? '').trim();
  if (!trimmed) return '';
  // Strip optional markdown title `"..."` or `'...'`
  const titleMatch = /^([^\s]+)\s+(?:"[^"]*"|'[^']*')\s*$/.exec(trimmed);
  let target = titleMatch ? titleMatch[1] : trimmed;
  if (target.startsWith('<') && target.endsWith('>')) {
    target = target.slice(1, -1);
  }
  return target.trim();
}

/**
 * Find matching closing `)` for a markdown `[label](target)` starting after `(`.
 * Supports balanced parentheses inside URLs like `foo(1).png`.
 */
function findClosingParen(str, openParenIdx) {
  let depth = 1;
  for (let i = openParenIdx + 1; i < str.length; i += 1) {
    const ch = str[i];
    if (ch === '\\') {
      i += 1;
      continue;
    }
    if (ch === '(') depth += 1;
    else if (ch === ')') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function renderInline(rawText, ctx) {
  if (!rawText) return '';

  const tokens = [];
  const pushToken = (html) => {
    const id = tokens.length;
    tokens.push(html);
    return `\u0000T${id}\u0000`;
  };

  // 1. Protect inline code spans (`...`) first so nothing inside is parsed/formatted
  let s = String(rawText).replace(/`([^`\n]+)`/g, (_m, codeText) => {
    return pushToken(`<code>${escapeHtml(codeText)}</code>`);
  });

  // 2. Allow harmless explicit <br> tags commonly used inside GFM table cells
  s = s.replace(/<br\s*\/?>/gi, () => pushToken('<br />'));

  // 3. Extract markdown images `![alt](src)` and links `[text](href)` BEFORE HTML-escaping & emphasis
  //    so underscores in paths/URLs (e.g. diag_01_lo_trinh.png) are never turned into <em> tags.
  let out = '';
  let idx = 0;
  while (idx < s.length) {
    const isImg = s[idx] === '!' && s[idx + 1] === '[';
    const isLink = s[idx] === '[';

    if (isImg || isLink) {
      const labelStart = idx + (isImg ? 2 : 1);
      // Find matching `]` allowing simple non-nested brackets or image-inside-link
      let bracketDepth = 1;
      let labelEnd = -1;
      for (let j = labelStart; j < s.length; j += 1) {
        if (s[j] === '\\') {
          j += 1;
          continue;
        }
        if (s[j] === '[') bracketDepth += 1;
        else if (s[j] === ']') {
          bracketDepth -= 1;
          if (bracketDepth === 0) {
            labelEnd = j;
            break;
          }
        }
      }

      if (labelEnd !== -1 && s[labelEnd + 1] === '(') {
        const parenEnd = findClosingParen(s, labelEnd + 1);
        if (parenEnd !== -1) {
          const rawLabel = s.slice(labelStart, labelEnd);
          const rawTarget = parseLinkTarget(s.slice(labelEnd + 2, parenEnd));

          if (isImg) {
            const resolvedSrc = resolveImageUrl(rawTarget, ctx.baseDir);
            const cleanAlt = escapeHtml(stripMarkdownToPlain(rawLabel.replace(/\u0000T\d+\u0000/g, '')));
            if (resolvedSrc) {
              const safeSrc = escapeHtml(resolvedSrc);
              out += pushToken(
                `<img src="${safeSrc}" alt="${cleanAlt}" loading="lazy" class="doc-img" data-zoom-src="${safeSrc}" data-zoom-caption="${cleanAlt}" />`
              );
            } else {
              out += escapeHtml(rawLabel);
            }
          } else {
            const linkMeta = classifyLink(rawTarget, ctx.baseDir);
            const renderedLabel = formatTextFragment(rawLabel, ctx, tokens);
            if (linkMeta.kind === 'external') {
              out += pushToken(
                `<a href="${escapeHtml(linkMeta.href)}" target="_blank" rel="noopener noreferrer">${renderedLabel}</a>`
              );
            } else if (linkMeta.kind === 'anchor') {
              out += pushToken(
                `<a href="#${escapeHtml(linkMeta.anchor)}" class="md-anchor-link" data-anchor="${escapeHtml(linkMeta.anchor)}">${renderedLabel}</a>`
              );
            } else if (linkMeta.kind === 'doc') {
              const anchorAttr = linkMeta.anchor ? ` data-doc-anchor="${escapeHtml(linkMeta.anchor)}"` : '';
              out += pushToken(
                `<a href="#" class="md-doc-link" data-doc-path="${escapeHtml(linkMeta.docPath)}"${anchorAttr}>${renderedLabel}</a>`
              );
            } else if (linkMeta.kind === 'asset') {
              out += pushToken(
                `<a href="${escapeHtml(linkMeta.href)}" target="_blank" rel="noopener noreferrer">${renderedLabel}</a>`
              );
            } else {
              out += renderedLabel;
            }
          }

          idx = parenEnd + 1;
          continue;
        }
      }
    }

    out += s[idx];
    idx += 1;
  }

  return formatTextFragment(out, ctx, tokens, true);
}

function formatTextFragment(rawFragment, _ctx, tokens, restoreTokens = false) {
  // Auto-link bare http(s) URLs in raw fragment BEFORE escaping HTML
  let work = String(rawFragment).replace(
    /(^|[\s(>])(https?:\/\/[^\s<>"')\]]+)/g,
    (_m, prefix, rawUrl) => {
      let url = rawUrl;
      let trailing = '';
      while (/[.,;:!?]$/.test(url)) {
        trailing = url.slice(-1) + trailing;
        url = url.slice(0, -1);
      }
      const id = tokens.length;
      const safe = escapeHtml(url);
      tokens.push(`<a href="${safe}" target="_blank" rel="noopener noreferrer">${safe}</a>`);
      return `${prefix}\u0000T${id}\u0000${trailing}`;
    }
  );

  // Escape ALL remaining raw HTML so XSS payloads like <script>, <img onerror=...> are neutralized
  work = escapeHtml(work);

  // Markdown emphasis & strikethrough
  work = work
    .replace(/\*\*\*([^*\n]+?)\*\*\*/g, '<strong><em>$1</em></strong>')
    .replace(/\*\*([^*\n]+?)\*\*/g, '<strong>$1</strong>')
    .replace(/__([^_\n]+?)__/g, '<strong>$1</strong>')
    .replace(/(^|[^\p{L}\p{N}*])\*([^*\n]+?)\*(?!\*)/gu, '$1<em>$2</em>')
    .replace(/(^|[^\p{L}\p{N}_])_([^_\n]+?)_(?![\p{L}\p{N}_])/gu, '$1<em>$2</em>')
    .replace(/~~([^~\n]+?)~~/g, '<del>$1</del>');

  if (restoreTokens) {
    // Expand nested placeholders (e.g. a link wrapping an inline code token)
    let safety = 0;
    while (/\u0000T\d+\u0000/.test(work) && safety < 6) {
      work = work.replace(/\u0000T(\d+)\u0000/g, (_m, i) => tokens[Number(i)] ?? '');
      safety += 1;
    }
  }

  return work;
}

function splitTableCells(rowLine) {
  let line = rowLine.trim();
  if (line.startsWith('|')) line = line.slice(1);
  if (line.endsWith('|') && !line.endsWith('\\|')) line = line.slice(0, -1);

  const cells = [];
  let current = '';
  let inCode = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '\\' && i + 1 < line.length) {
      current += line[i + 1] === '|' ? '|' : ch + line[i + 1];
      i += 1;
      continue;
    }
    if (ch === '`') {
      inCode = !inCode;
      current += ch;
      continue;
    }
    if (ch === '|' && !inCode) {
      cells.push(current.trim());
      current = '';
      continue;
    }
    current += ch;
  }
  cells.push(current.trim());
  return cells;
}

function isTableSeparatorLine(line) {
  const trimmed = line.trim();
  if (!trimmed.includes('|') || !trimmed.includes('-')) return false;
  const cells = splitTableCells(trimmed);
  if (cells.length === 0) return false;
  return cells.every((c) => /^:?-{2,}:?$/.test(c));
}

function parseTableAlignments(sepLine) {
  return splitTableCells(sepLine).map((cell) => {
    const left = cell.startsWith(':');
    const right = cell.endsWith(':');
    if (left && right) return 'center';
    if (right) return 'right';
    return 'left';
  });
}

function isHorizontalRule(line) {
  return /^ {0,3}([-*_])(?:\s*\1){2,}\s*$/.test(line);
}

function parseStandaloneImageLine(line) {
  const m = /^!\[([^\]]*)\]\(([^)\n]+)\)\s*$/.exec(line.trim());
  if (!m) return null;
  return {
    alt: m[1],
    target: parseLinkTarget(m[2]),
  };
}

function parseStandaloneCaptionLine(line) {
  const trimmed = line.trim();
  const m = /^\*([^*\n][^\n]*?)\*\s*$/.exec(trimmed);
  if (!m || trimmed.startsWith('**')) return null;
  return m[1].trim();
}

function parseListBlock(lines, startIndex, ctx) {
  const listRe = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
  const items = [];
  let i = startIndex;

  const firstMatch = listRe.exec(lines[i]);
  if (!firstMatch) return { html: '', nextIndex: startIndex };

  const baseIndent = firstMatch[1].replace(/\t/g, '  ').length;
  const isOrdered = /^\d+[.)]$/.test(firstMatch[2]);

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      // Peek ahead: if next non-empty line is a list item at >= baseIndent, keep going
      let peek = i + 1;
      while (peek < lines.length && !lines[peek].trim()) peek += 1;
      if (peek < lines.length) {
        const peekMatch = listRe.exec(lines[peek]);
        if (peekMatch) {
          const peekIndent = peekMatch[1].replace(/\t/g, '  ').length;
          const peekOrdered = /^\d+[.)]$/.test(peekMatch[2]);
          if (peekIndent > baseIndent || (peekIndent === baseIndent && peekOrdered === isOrdered)) {
            i = peek;
            continue;
          }
        }
      }
      break;
    }

    const m = listRe.exec(line);
    if (m) {
      const indent = m[1].replace(/\t/g, '  ').length;
      const ordered = /^\d+[.)]$/.test(m[2]);

      if (indent < baseIndent) break;
      if (indent === baseIndent && ordered !== isOrdered) break;

      if (indent > baseIndent) {
        // Nested list attached to previous item
        const nested = parseListBlock(lines, i, ctx);
        if (items.length > 0) {
          items[items.length - 1].childrenHtml += nested.html;
        } else {
          items.push({ text: '', task: null, childrenHtml: nested.html });
        }
        i = nested.nextIndex;
        continue;
      }

      let body = m[3];
      let task = null;
      const taskMatch = /^\[( |x|X)\]\s+(.*)$/.exec(body);
      if (taskMatch) {
        task = taskMatch[1].toLowerCase() === 'x';
        body = taskMatch[2];
      }

      items.push({ text: body, task, childrenHtml: '' });
      i += 1;
      continue;
    }

    // Continuation line for current list item
    if (/^\s{2,}\S/.test(line) && items.length > 0) {
      items[items.length - 1].text += ` ${line.trim()}`;
      i += 1;
      continue;
    }

    break;
  }

  const tag = isOrdered ? 'ol' : 'ul';
  const renderedItems = items
    .map((item) => {
      const checkboxHtml =
        item.task === null
          ? ''
          : `<input type="checkbox" class="md-task-box" disabled ${item.task ? 'checked ' : ''}/> `;
      return `<li>${checkboxHtml}${renderInline(item.text, ctx)}${item.childrenHtml}</li>`;
    })
    .join('\n');

  return {
    html: `<${tag}>\n${renderedItems}\n</${tag}>`,
    nextIndex: i,
  };
}

function renderBlocks(lines, ctx) {
  const out = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Blank line
    if (!line.trim()) {
      i += 1;
      continue;
    }

    // Fenced code block (```)
    const fenceMatch = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (fenceMatch) {
      const fence = fenceMatch[1];
      const fenceChar = fence[0];
      const fenceLen = fence.length;
      const lang = fenceMatch[2].trim().split(/\s+/)[0] || '';
      const codeLines = [];
      i += 1;
      while (i < lines.length) {
        const closeMatch = new RegExp(`^ {0,3}${fenceChar}{${fenceLen},}\\s*$`).exec(lines[i]);
        if (closeMatch) {
          i += 1;
          break;
        }
        codeLines.push(lines[i]);
        i += 1;
      }
      const langAttr = lang ? ` class="language-${escapeHtml(lang)}"` : '';
      out.push(`<pre><code${langAttr}>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
      continue;
    }

    // Heading h1-h4
    const headingMatch = /^ {0,3}(#{1,4})\s+(.+?)\s*#*\s*$/.exec(line);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const rawTitle = headingMatch[2];
      let slug = slugifyHeading(rawTitle) || `section-${ctx.headingSeq + 1}`;
      ctx.headingSeq += 1;

      const prevCount = ctx.slugCounts.get(slug) || 0;
      ctx.slugCounts.set(slug, prevCount + 1);
      if (prevCount > 0) {
        slug = `${slug}-${prevCount}`;
      }

      out.push(`<h${level} id="${escapeHtml(slug)}">${renderInline(rawTitle, ctx)}</h${level}>`);
      i += 1;
      continue;
    }

    // Horizontal rule
    if (isHorizontalRule(line)) {
      out.push('<hr />');
      i += 1;
      continue;
    }

    // Blockquote
    if (/^\s*>\s?/.test(line)) {
      const quoteLines = [];
      while (i < lines.length && (/^\s*>\s?/.test(lines[i]) || (!lines[i].trim() && i + 1 < lines.length && /^\s*>\s?/.test(lines[i + 1])))) {
        quoteLines.push(lines[i].replace(/^\s*>\s?/, ''));
        i += 1;
      }
      const innerHtml = renderBlocks(quoteLines, ctx);
      out.push(`<blockquote>\n${innerHtml}\n</blockquote>`);
      continue;
    }

    // GFM Table
    if (line.includes('|') && i + 1 < lines.length && isTableSeparatorLine(lines[i + 1])) {
      const headers = splitTableCells(line);
      const alignments = parseTableAlignments(lines[i + 1]);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim() && lines[i].includes('|') && !isHorizontalRule(lines[i])) {
        rows.push(splitTableCells(lines[i]));
        i += 1;
      }

      const ths = headers
        .map((cell, colIdx) => {
          const align = alignments[colIdx] || 'left';
          const alignAttr = align !== 'left' ? ` style="text-align:${align}"` : '';
          return `<th${alignAttr}>${renderInline(cell, ctx)}</th>`;
        })
        .join('');

      const trs = rows
        .map((row) => {
          const tds = headers
            .map((_h, colIdx) => {
              const align = alignments[colIdx] || 'left';
              const alignAttr = align !== 'left' ? ` style="text-align:${align}"` : '';
              return `<td${alignAttr}>${renderInline(row[colIdx] ?? '', ctx)}</td>`;
            })
            .join('');
          return `<tr>${tds}</tr>`;
        })
        .join('\n');

      out.push(
        `<div class="table-wrap md-table-wrap">\n<table>\n<thead><tr>${ths}</tr></thead>\n<tbody>\n${trs}\n</tbody>\n</table>\n</div>`
      );
      continue;
    }

    // Ordered / Unordered List
    if (/^\s*(?:[-*+]|\d+[.)])\s+/.test(line)) {
      const listResult = parseListBlock(lines, i, ctx);
      out.push(listResult.html);
      i = listResult.nextIndex;
      continue;
    }

    // Standalone Image + optional adjacent *italic caption*
    const imgBlock = parseStandaloneImageLine(line);
    if (imgBlock) {
      const resolvedSrc = resolveImageUrl(imgBlock.target, ctx.baseDir);
      let captionMd = null;
      if (i + 1 < lines.length) {
        captionMd = parseStandaloneCaptionLine(lines[i + 1]);
      }

      if (resolvedSrc) {
        const safeSrc = escapeHtml(resolvedSrc);
        const safeAlt = escapeHtml(stripMarkdownToPlain(imgBlock.alt));
        const captionTextPlain = captionMd
          ? stripMarkdownToPlain(captionMd)
          : stripMarkdownToPlain(imgBlock.alt);
        const safeZoomCaption = escapeHtml(captionTextPlain || 'Biểu đồ kỹ thuật ICT');
        const figcaptionHtml = captionMd
          ? `<figcaption class="doc-figcaption">${renderInline(captionMd, ctx)}</figcaption>`
          : safeAlt
            ? `<figcaption class="doc-figcaption">${safeAlt}</figcaption>`
            : '';

        out.push(
          `<figure class="doc-figure"><img src="${safeSrc}" alt="${safeAlt}" loading="lazy" class="doc-img" data-zoom-src="${safeSrc}" data-zoom-caption="${safeZoomCaption}" />${figcaptionHtml}</figure>`
        );
      }
      i += captionMd !== null ? 2 : 1;
      continue;
    }

    // Paragraph (coalesce contiguous plain lines until next block or blank line)
    const paraLines = [];
    while (i < lines.length) {
      const curr = lines[i];
      if (!curr.trim()) break;
      if (
        /^ {0,3}(`{3,}|~{3,})/.test(curr) ||
        /^ {0,3}(#{1,4})\s+/.test(curr) ||
        isHorizontalRule(curr) ||
        /^\s*>\s?/.test(curr) ||
        /^\s*(?:[-*+]|\d+[.)])\s+/.test(curr) ||
        parseStandaloneImageLine(curr) ||
        (curr.includes('|') && i + 1 < lines.length && isTableSeparatorLine(lines[i + 1]))
      ) {
        break;
      }
      paraLines.push(curr);
      i += 1;
    }

    if (paraLines.length > 0) {
      // Preserve explicit markdown trailing double-space hard breaks (`  \n`)
      const joined = paraLines
        .map((l, idx) => {
          const hasHardBreak = / {2,}$/.test(l) && idx < paraLines.length - 1;
          const rendered = renderInline(l.trimEnd(), ctx);
          return hasHardBreak ? `${rendered}<br />` : rendered;
        })
        .join(' ');
      out.push(`<p>${joined}</p>`);
    }
  }

  return out.join('\n');
}

/**
 * Render Markdown text into XSS-safe HTML string.
 * @param {string} mdText
 * @param {{ baseUrl?: string, docPath?: string }} [options]
 * @returns {string}
 */
export function renderMarkdown(mdText, options = {}) {
  if (typeof mdText !== 'string' || !mdText.trim()) {
    return '';
  }

  const normalized = mdText.replace(/\r\n?/g, '\n');
  const lines = normalized.split('\n');
  const ctx = {
    baseDir: extractBaseDirFromOptions(options),
    slugCounts: new Map(),
    headingSeq: 0,
  };

  return renderBlocks(lines, ctx);
}

export default renderMarkdown;
