function getTextNodes(container) {
  const nodes = [];
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (!node.nodeValue) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    },
  });
  let current;
  while ((current = walker.nextNode())) {
    nodes.push(current);
  }
  return nodes;
}

export function getSelectionOffsets(container, range) {
  if (!container || !range) return null;
  if (!container.contains(range.commonAncestorContainer)) return null;

  const nodes = getTextNodes(container);
  let cursor = 0;
  let startOffset = -1;
  let endOffset = -1;

  for (const node of nodes) {
    const len = node.nodeValue.length;
    if (node === range.startContainer) {
      startOffset = cursor + range.startOffset;
    }
    if (node === range.endContainer) {
      endOffset = cursor + range.endOffset;
    }
    cursor += len;
  }

  // Handle element containers if selection starts/ends on element boundaries
  if (startOffset === -1 || endOffset === -1) {
    try {
      const preRange = document.createRange();
      preRange.selectNodeContents(container);
      preRange.setEnd(range.startContainer, range.startOffset);
      startOffset = preRange.toString().length;
      endOffset = startOffset + range.toString().length;
    } catch {
      return null;
    }
  }

  if (startOffset < 0 || endOffset <= startOffset) return null;
  return { startOffset, endOffset };
}

function wrapRangeOffsets(container, startOffset, endOffset, highlight) {
  const nodes = getTextNodes(container);
  let cursor = 0;
  const targets = [];

  for (const node of nodes) {
    const len = node.nodeValue.length;
    const nodeStart = cursor;
    const nodeEnd = cursor + len;
    cursor += len;

    if (nodeEnd <= startOffset || nodeStart >= endOffset) continue;

    const localStart = Math.max(0, startOffset - nodeStart);
    const localEnd = Math.min(len, endOffset - nodeStart);
    if (localEnd > localStart) {
      targets.push({ node, localStart, localEnd });
    }
  }

  for (const { node, localStart, localEnd } of targets) {
    if (!node.parentNode) continue;
    // Skip wrapping empty whitespace-only slices if part of multi-node selection
    const sliceText = node.nodeValue.slice(localStart, localEnd);
    if (!sliceText) continue;

    let targetNode = node;
    if (localStart > 0) {
      targetNode = targetNode.splitText(localStart);
    }
    if (localEnd - localStart < targetNode.nodeValue.length) {
      targetNode.splitText(localEnd - localStart);
    }

    const mark = document.createElement('mark');
    mark.setAttribute('data-highlight-id', highlight.id);
    mark.setAttribute('data-color', highlight.color);
    mark.setAttribute('tabindex', '0');
    mark.setAttribute('role', 'button');
    mark.setAttribute('aria-label', `Highlight: ${highlight.text.slice(0, 60)}`);

    targetNode.parentNode.replaceChild(mark, targetNode);
    mark.appendChild(targetNode);
  }
}

export function applyHighlightsToDom(container, highlights) {
  if (!container || !Array.isArray(highlights) || highlights.length === 0) return;

  // Sort in ascending order, resolving offsets cleanly
  const sorted = [...highlights].sort((a, b) => a.startOffset - b.startOffset);

  for (const hl of sorted) {
    const fullText = container.textContent || '';
    let start = hl.startOffset;
    let end = hl.endOffset;

    const candidate = fullText.slice(start, end);
    if (candidate.trim() !== (hl.text || '').trim()) {
      const foundIdx = fullText.indexOf(hl.text);
      if (foundIdx === -1) continue;
      start = foundIdx;
      end = foundIdx + hl.text.length;
    }

    if (end > start) {
      wrapRangeOffsets(container, start, end, hl);
    }
  }
}
