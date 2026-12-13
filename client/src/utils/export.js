import html2pdf from 'html2pdf.js';

function nodeToMarkdown(node) {
  if (node.nodeType === Node.TEXT_NODE) {
    return node.nodeValue || '';
  }
  if (node.nodeType !== Node.ELEMENT_NODE) {
    return '';
  }

  const tag = node.tagName.toLowerCase();
  const childrenMd = () => Array.from(node.childNodes).map(nodeToMarkdown).join('');

  switch (tag) {
    case 'h1':
      return `\n# ${childrenMd().trim()}\n\n`;
    case 'h2':
      return `\n## ${childrenMd().trim()}\n\n`;
    case 'h3':
      return `\n### ${childrenMd().trim()}\n\n`;
    case 'h4':
      return `\n#### ${childrenMd().trim()}\n\n`;
    case 'p':
      return `${childrenMd().trim()}\n\n`;
    case 'br':
      return '  \n';
    case 'strong':
    case 'b':
      return `**${childrenMd().trim()}**`;
    case 'em':
    case 'i':
      return `*${childrenMd().trim()}*`;
    case 'code':
      if (node.parentElement?.tagName.toLowerCase() === 'pre') {
        return childrenMd();
      }
      return `\`${childrenMd()}\``;
    case 'pre':
      return `\n\`\`\`\n${node.textContent?.trim() || ''}\n\`\`\`\n\n`;
    case 'blockquote':
      return (
        childrenMd()
          .trim()
          .split('\n')
          .map((line) => `> ${line}`)
          .join('\n') + '\n\n'
      );
    case 'a': {
      const href = node.getAttribute('href') || '';
      const text = childrenMd().trim() || href;
      return href ? `[${text}](${href})` : text;
    }
    case 'img': {
      const src = node.getAttribute('src') || '';
      const alt = node.getAttribute('alt') || '';
      return src ? `\n![${alt}](${src})\n\n` : '';
    }
    case 'ul':
      return (
        '\n' +
        Array.from(node.children)
          .map((li) => `- ${nodeToMarkdown(li).trim()}`)
          .join('\n') +
        '\n\n'
      );
    case 'ol':
      return (
        '\n' +
        Array.from(node.children)
          .map((li, idx) => `${idx + 1}. ${nodeToMarkdown(li).trim()}`)
          .join('\n') +
        '\n\n'
      );
    case 'li':
      return childrenMd();
    case 'hr':
      return '\n---\n\n';
    case 'mark':
      return `==${childrenMd()}==`;
    default:
      return childrenMd();
  }
}

function slugify(title) {
  return (title || 'article')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'article';
}

export function exportArticleToMarkdown(article, highlights = []) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div>${article.contentHtml}</div>`, 'text/html');
  const root = doc.body.firstElementChild;
  const bodyMd = root ? nodeToMarkdown(root).replace(/\n{3,}/g, '\n\n').trim() : article.textContent;

  const headerLines = [`# ${article.title}`, ''];
  if (article.byline) headerLines.push(`**Author:** ${article.byline}`);
  if (article.siteName) headerLines.push(`**Source:** ${article.siteName}`);
  if (article.url) headerLines.push(`**URL:** ${article.url}`);
  if (article.readingTimeMinutes) headerLines.push(`**Reading time:** ${article.readingTimeMinutes} min`);
  headerLines.push('', '---', '', bodyMd);

  if (highlights.length > 0) {
    headerLines.push('', '---', '', '## Highlights & Notes', '');
    highlights.forEach((hl) => {
      headerLines.push(`- "${hl.text}" (${hl.color})`);
      if (hl.note) headerLines.push(`  - *Note:* ${hl.note}`);
    });
  }

  const markdown = headerLines.join('\n');
  const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = `${slugify(article.title)}.md`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(objectUrl);
}

export async function exportArticleToPdf(element, title) {
  if (!element) throw new Error('Article element is not ready.');
  const clone = element.cloneNode(true);
  clone.style.backgroundColor = '#ffffff';
  clone.style.color = '#1a1a1a';
  clone.style.padding = '24px';
  clone.style.maxWidth = '100%';

  const wrapper = document.createElement('div');
  wrapper.style.position = 'fixed';
  wrapper.style.left = '-99999px';
  wrapper.style.top = '0';
  wrapper.style.width = '760px';
  wrapper.style.backgroundColor = '#ffffff';
  wrapper.style.color = '#1a1a1a';
  wrapper.appendChild(clone);
  document.body.appendChild(wrapper);

  try {
    await html2pdf()
      .set({
        margin: [12, 12, 12, 12],
        filename: `${slugify(title)}.pdf`,
        image: { type: 'jpeg', quality: 0.95 },
        html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
      })
      .from(clone)
      .save();
  } finally {
    document.body.removeChild(wrapper);
  }
}
