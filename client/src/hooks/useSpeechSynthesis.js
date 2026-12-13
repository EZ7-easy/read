import { useCallback, useEffect, useRef, useState } from 'react';

function getBlockElements(container) {
  const blocks = Array.from(
    container.querySelectorAll('p, h1, h2, h3, h4, h5, h6, li, blockquote, figcaption')
  );
  // Filter out outer blocks that contain inner block elements (e.g. blockquote containing p)
  return blocks.filter(
    (el) => !blocks.some((other) => other !== el && el.contains(other))
  );
}

function getTextNodes(root) {
  const nodes = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      return node.nodeValue ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    },
  });
  let current;
  while ((current = walker.nextNode())) {
    nodes.push(current);
  }
  return nodes;
}

function splitSentences(text) {
  const sentences = [];
  const regex = /[^.!?\n]+(?:[.!?]+["')\]]*|\n+|$)/g;
  let match;
  while ((match = regex.exec(text)) !== null) {
    const raw = match[0];
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const leadingSpaces = raw.length - raw.trimStart().length;
    const start = match.index + leadingSpaces;
    const end = match.index + raw.trimEnd().length;
    if (end > start) {
      sentences.push({ start, end, text: text.slice(start, end) });
    }
  }
  return sentences;
}

function wrapBlockRange(block, startOffset, endOffset, sentenceIndex) {
  const nodes = getTextNodes(block);
  let cursor = 0;
  const segments = [];

  for (const node of nodes) {
    const len = node.nodeValue.length;
    const nodeStart = cursor;
    const nodeEnd = cursor + len;
    cursor += len;
    if (nodeEnd <= startOffset || nodeStart >= endOffset) continue;
    const localStart = Math.max(0, startOffset - nodeStart);
    const localEnd = Math.min(len, endOffset - nodeStart);
    if (localEnd > localStart) {
      segments.push({ node, localStart, localEnd });
    }
  }

  for (const { node, localStart, localEnd } of segments) {
    if (!node.parentNode) continue;
    let target = node;
    if (localStart > 0) {
      target = target.splitText(localStart);
    }
    if (localEnd - localStart < target.nodeValue.length) {
      target.splitText(localEnd - localStart);
    }
    const span = document.createElement('span');
    span.setAttribute('data-tts-idx', String(sentenceIndex));
    target.parentNode.replaceChild(span, target);
    span.appendChild(target);
  }
}

export function unwrapTtsSpans(container) {
  if (!container) return;
  const spans = container.querySelectorAll('span[data-tts-idx]');
  spans.forEach((span) => {
    const parent = span.parentNode;
    if (!parent) return;
    while (span.firstChild) {
      parent.insertBefore(span.firstChild, span);
    }
    parent.removeChild(span);
    parent.normalize();
  });
}

export function useSpeechSynthesis({ containerRef, articleLang = 'en', rate = 1, onError }) {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const [status, setStatus] = useState('idle'); // 'idle' | 'playing' | 'paused'
  const [voices, setVoices] = useState([]);
  const [selectedVoiceUri, setSelectedVoiceUri] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);
  const [totalSentences, setTotalSentences] = useState(0);

  const sentencesRef = useRef([]);
  const currentIndexRef = useRef(0);
  const statusRef = useRef('idle');
  const rateRef = useRef(rate);
  const voiceUriRef = useRef(selectedVoiceUri);
  const onErrorRef = useRef(onError);
  const activeUtteranceRef = useRef(null);
  const prevRateRef = useRef(rate);
  const prevVoiceUriRef = useRef(selectedVoiceUri);

  useEffect(() => {
    rateRef.current = rate;
  }, [rate]);

  useEffect(() => {
    voiceUriRef.current = selectedVoiceUri;
  }, [selectedVoiceUri]);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  useEffect(() => {
    if (!supported) return;
    const loadVoices = () => {
      const all = window.speechSynthesis.getVoices() || [];
      const langPrefix = (articleLang || 'en').toLowerCase().split(/[-_]/)[0];
      const matching = all.filter((v) => v.lang.toLowerCase().startsWith(langPrefix));
      const list = matching.length > 0 ? matching : all;
      setVoices(list);
      setSelectedVoiceUri((prev) => {
        if (prev && list.some((v) => v.voiceURI === prev)) return prev;
        const preferred = list.find((v) => v.default) || list[0];
        return preferred ? preferred.voiceURI : '';
      });
    };

    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
    };
  }, [supported, articleLang]);

  const clearHighlight = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    container.querySelectorAll('.ar-tts-sentence-active').forEach((el) => {
      el.classList.remove('ar-tts-sentence-active');
    });
  }, [containerRef]);

  const highlightSentence = useCallback(
    (index) => {
      const container = containerRef.current;
      if (!container) return;
      clearHighlight();
      const els = container.querySelectorAll(`span[data-tts-idx="${index}"]`);
      els.forEach((el) => el.classList.add('ar-tts-sentence-active'));
      if (els[0]) {
        els[0].scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    },
    [containerRef, clearHighlight]
  );

  const stop = useCallback(() => {
    if (supported) {
      window.speechSynthesis.cancel();
    }
    activeUtteranceRef.current = null;
    statusRef.current = 'idle';
    setStatus('idle');
    setActiveIndex(-1);
    currentIndexRef.current = 0;
    sentencesRef.current = [];
    clearHighlight();
    unwrapTtsSpans(containerRef.current);
  }, [supported, clearHighlight, containerRef]);

  const speakAt = useCallback(
    (index) => {
      if (!supported) return;
      const list = sentencesRef.current;
      if (index >= list.length) {
        stop();
        return;
      }

      currentIndexRef.current = index;
      setActiveIndex(index);
      highlightSentence(index);

      const utterance = new SpeechSynthesisUtterance(list[index]);
      activeUtteranceRef.current = utterance;
      utterance.rate = rateRef.current;

      const allVoices = window.speechSynthesis.getVoices();
      const voice = allVoices.find((v) => v.voiceURI === voiceUriRef.current);
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang;
      } else if (articleLang) {
        utterance.lang = articleLang;
      }

      utterance.onend = () => {
        if (activeUtteranceRef.current !== utterance) return;
        if (statusRef.current !== 'playing') return;
        speakAt(index + 1);
      };

      utterance.onerror = (event) => {
        if (activeUtteranceRef.current !== utterance) return;
        if (event.error === 'interrupted' || event.error === 'canceled') return;
        onErrorRef.current?.('Text-to-speech encountered an error.');
        stop();
      };

      window.speechSynthesis.speak(utterance);
    },
    [supported, articleLang, highlightSentence, stop]
  );

  const prepareSentences = useCallback(() => {
    const container = containerRef.current;
    if (!container) return [];
    // Clear active selection before splitting text nodes to prevent Range IndexSizeError
    try {
      window.getSelection?.()?.removeAllRanges?.();
    } catch {
      // ignore
    }
    unwrapTtsSpans(container);

    const blocks = getBlockElements(container);
    const collected = [];

    if (blocks.length === 0) {
      const text = container.textContent || '';
      const parts = splitSentences(text);
      parts.forEach((s) => {
        const idx = collected.length;
        collected.push(s.text);
        wrapBlockRange(container, s.start, s.end, idx);
      });
    } else {
      blocks.forEach((block) => {
        const text = block.textContent || '';
        const parts = splitSentences(text);
        parts.forEach((s) => {
          const idx = collected.length;
          collected.push(s.text);
          wrapBlockRange(block, s.start, s.end, idx);
        });
      });
    }

    sentencesRef.current = collected;
    setTotalSentences(collected.length);
    return collected;
  }, [containerRef]);

  const play = useCallback(() => {
    if (!supported) {
      onErrorRef.current?.('Text-to-speech is not supported in this browser.');
      return;
    }

    if (statusRef.current === 'paused') {
      statusRef.current = 'playing';
      setStatus('playing');
      window.speechSynthesis.resume();
      return;
    }

    activeUtteranceRef.current = null;
    window.speechSynthesis.cancel();
    const list = prepareSentences();
    if (list.length === 0) {
      onErrorRef.current?.('No readable text found for speech.');
      return;
    }
    statusRef.current = 'playing';
    setStatus('playing');
    speakAt(0);
  }, [supported, prepareSentences, speakAt]);

  const pause = useCallback(() => {
    if (!supported || statusRef.current !== 'playing') return;
    window.speechSynthesis.pause();
    statusRef.current = 'paused';
    setStatus('paused');
  }, [supported]);

  const togglePlayPause = useCallback(() => {
    if (statusRef.current === 'playing') {
      pause();
    } else {
      play();
    }
  }, [pause, play]);

  // Only restart current sentence if rate or selected voice genuinely changed while playing
  useEffect(() => {
    const rateChanged = prevRateRef.current !== rate;
    const voiceChanged = prevVoiceUriRef.current !== selectedVoiceUri;
    prevRateRef.current = rate;
    prevVoiceUriRef.current = selectedVoiceUri;

    if (!supported || (!rateChanged && !voiceChanged)) return;
    if (statusRef.current !== 'playing') return;

    activeUtteranceRef.current = null;
    window.speechSynthesis.cancel();
    speakAt(currentIndexRef.current);
  }, [rate, selectedVoiceUri, supported, speakAt]);

  useEffect(() => {
    return () => {
      if (supported) {
        window.speechSynthesis.cancel();
      }
      unwrapTtsSpans(containerRef.current);
    };
  }, [supported, containerRef]);

  return {
    supported,
    status,
    voices,
    selectedVoiceUri,
    setSelectedVoiceUri,
    activeIndex,
    totalSentences,
    play,
    pause,
    stop,
    togglePlayPause,
  };
}
