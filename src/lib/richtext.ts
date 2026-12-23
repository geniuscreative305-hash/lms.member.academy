// Rich Content Parser (100% XSS-escaped, mendukung [video], [media],
// Headings H1-H4, Bold, Italic, Blockquote, List, Hyperlink, Auto-link,
// [bg=yellow|green|blue|red|purple], [align=left|center|right|justify],
// dan blok kode ```lang ... ``` yang dirender sebagai React Terminal Card)

export type RichSegment =
  | { type: 'html'; html: string }
  | { type: 'video' }
  | { type: 'code'; lang: string; code: string };

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function formatTextChunkToHtml(chunk: string): string {
  let text = escapeHtml(chunk);

  // Highlight warna latar teks: [bg=yellow|green|blue|red|purple]...[/bg]
  text = text.replace(
    /\[bg=(yellow|green|blue|red|purple)\]([\s\S]*?)\[\/bg\]/gi,
    (_, color: string, inner: string) =>
      `<mark class="rich-hl hl-${color.toLowerCase()}">${inner}</mark>`
  );

  // Alignment: [align=left|center|right|justify]...[/align]
  text = text.replace(
    /\[align=(left|center|right|justify)\]([\s\S]*?)\[\/align\]/gi,
    (_, dir: string, inner: string) =>
      `<div class="rich-align-${dir.toLowerCase()}">${inner}</div>`
  );

  // Markdown links: [label](https://...)
  text = text.replace(
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
    (_, label: string, url: string) =>
      `<a href="${url}" target="_blank" rel="noopener noreferrer" class="rich-content-link">${label} ↗</a>`
  );

  // Auto-link bare URLs
  text = text.replace(
    /(^|[\s>(])(https?:\/\/[a-zA-Z0-9\-._~:/?#[\]@!$&'()*+,;=%]+)(?![^<]*>)/g,
    (_, prefix: string, url: string) =>
      `${prefix}<a href="${url}" target="_blank" rel="noopener noreferrer" class="rich-content-link">${url} ↗</a>`
  );

  // Headings
  text = text.replace(/^[\t ]*####[\t ]+(.*)$/gim, '<h4>$1</h4>');
  text = text.replace(/^[\t ]*###[\t ]+(.*)$/gim, '<h3>$1</h3>');
  text = text.replace(/^[\t ]*##[\t ]+(.*)$/gim, '<h2>$1</h2>');
  text = text.replace(/^[\t ]*#[\t ]+(.*)$/gim, '<h1>$1</h1>');

  text = text.replace(/(<\/h[1-6]>)\s*\n/gi, '$1\n\n');
  text = text.replace(/\n\s*(<h[1-6]>)/gi, '\n\n$1');

  // Blockquote (escaped > becomes &gt;)
  text = text.replace(/^&gt; (.*)$/gim, '<blockquote>$1</blockquote>');

  // Inline bold, italic, code
  text = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  text = text.replace(/\*(.*?)\*/g, '<em>$1</em>');
  text = text.replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>');

  // Unordered lists
  text = text.replace(/^\s*[-*]\s+(.*)$/gim, '<li>$1</li>');
  text = text.replace(/(<li>[\s\S]*?<\/li>)/gim, '<ul>$1</ul>');
  text = text.replace(/<\/ul>\s*<ul>/g, '');

  // Paragraphs
  const blocks = text.split(/\n\s*\n/);
  const rendered = blocks
    .map((rawBlock) => {
      const item = rawBlock.trim();
      if (!item) return '';
      if (
        item.startsWith('<h') ||
        item.startsWith('<ul') ||
        item.startsWith('<blockquote')
      ) {
        return item;
      }
      if (item.startsWith('<div class="rich-align-')) {
        return item.replace(/\n/g, '<br />');
      }
      return `<p>${item.replace(/\n/g, '<br />')}</p>`;
    })
    .filter(Boolean);

  return rendered.join('\n');
}

export function parseRichContentSegments(
  rawContent: string,
  hasMediaUrl: boolean
): RichSegment[] {
  const normalized = (rawContent || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
  if (!normalized) {
    return hasMediaUrl ? [{ type: 'video' }] : [];
  }

  // Pisahkan kode ```lang ... ``` serta tag [video] / [media] secara presisi
  const tokenRegex = /```([a-zA-Z0-9_\-+]*)\s*([\s\S]*?)```|\[(video|media)\]/gi;
  const segments: RichSegment[] = [];
  let lastIndex = 0;
  let foundExplicitVideo = false;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(normalized)) !== null) {
    const before = normalized.slice(lastIndex, match.index);
    if (before.trim()) {
      segments.push({ type: 'html', html: formatTextChunkToHtml(before) });
    }

    if (match[3]) {
      foundExplicitVideo = true;
      if (hasMediaUrl) {
        segments.push({ type: 'video' });
      }
    } else {
      const lang = (match[1] || 'JAVASCRIPT').trim().toUpperCase();
      const code = (match[2] || '').trim();
      segments.push({ type: 'code', lang, code });
    }

    lastIndex = tokenRegex.lastIndex;
  }

  const tail = normalized.slice(lastIndex);
  if (tail.trim()) {
    segments.push({ type: 'html', html: formatTextChunkToHtml(tail) });
  }

  if (!foundExplicitVideo && hasMediaUrl) {
    segments.unshift({ type: 'video' });
  }

  return segments;
}
