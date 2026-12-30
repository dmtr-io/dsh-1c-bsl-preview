window.__ModuleLoader__.load({
  id: 'dsh-1c-bsl-preview',
  factory(require) {
    'use strict';
    const React = require('react');
    const h = React.createElement;
    const { useCallback, useEffect, useMemo, useRef, useState } = React;

    const NS = 'bslPreview';
    const ID = 'dsh-1c-bsl-preview/bsl';
    const MATCH_LIMIT = 100000;

    const zh = {
      title: '1C 代码',
      editor: '代码',
      'language.bsl': 'BSL',
      'language.os': 'OneScript',
      search: '在文件中查找',
      find: '查找',
      next: '下一个',
      previous: '上一个',
      close: '关闭搜索',
      matchCase: '区分大小写',
      noMatches: '无匹配',
      noMatchesPartial: '已加载内容中无匹配',
      partial: '仅搜索已加载的内容',
      copy: '复制',
      copied: '已复制',
      copyFailed: '复制失败，请重试',
      limited: '仅显示前 {count} 个匹配项。',
    };
    const en = {
      title: '1C code',
      editor: 'Code',
      'language.bsl': 'BSL',
      'language.os': 'OneScript',
      search: 'Find in file',
      find: 'Find',
      next: 'Next',
      previous: 'Previous',
      close: 'Close search',
      matchCase: 'Match case',
      noMatches: 'No matches',
      noMatchesPartial: 'No matches in loaded content',
      partial: 'Search includes loaded content only',
      copy: 'Copy',
      copied: 'Copied',
      copyFailed: 'Copy failed. Try again.',
      limited: 'Showing the first {count} matches only.',
    };
    const ru = {
      title: 'Код 1С',
      editor: 'Код',
      'language.bsl': 'BSL',
      'language.os': 'OneScript',
      search: 'Найти в файле',
      find: 'Найти',
      next: 'Следующее',
      previous: 'Предыдущее',
      close: 'Закрыть поиск',
      matchCase: 'С учётом регистра',
      noMatches: 'Нет совпадений',
      noMatchesPartial: 'В загруженной части не найдено',
      partial: 'Поиск выполняется только по загруженному содержимому',
      copy: 'Копировать',
      copied: 'Скопировано',
      copyFailed: 'Не удалось скопировать. Повторите попытку.',
      limited: 'Показаны только первые {count} совпадений.',
    };

    const KEYWORDS = new Set([
      'если', 'тогда', 'иначе', 'иначеесли', 'конецесли', 'для', 'каждого', 'из', 'по', 'цикл', 'конеццикла',
      'пока', 'процедура', 'функция', 'конецпроцедуры', 'конецфункции', 'перем', 'возврат', 'продолжить', 'прервать',
      'и', 'или', 'не', 'новый', 'попытка', 'исключение', 'конецпопытки', 'вызватьисключение', 'выполнить',
      'экспорт', 'знач', 'асинх', 'ждать',
      'if', 'then', 'else', 'elsif', 'elseif', 'endif', 'for', 'each', 'in', 'to', 'do', 'enddo', 'while',
      'procedure', 'function', 'endprocedure', 'endfunction', 'var', 'return', 'continue', 'break', 'and', 'or',
      'not', 'new', 'try', 'except', 'endtry', 'raise', 'execute', 'export', 'val', 'async', 'await',
    ]);
    const CONSTANTS = new Set(['истина', 'ложь', 'неопределено', 'null', 'true', 'false', 'undefined']);
    const IDENT_RE = /[\p{L}_][\p{L}\p{N}_]*/uy;
    const NUMBER_RE = /\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
    const OPERATOR_RE = /[+\-*/=<>%^!~?:.,;()[\]{}|&]+/y;
    const PROCEDURE_WORDS = new Set(['процедура', 'функция', 'procedure', 'function']);

    function onlyWhitespaceBefore(line, index) {
      for (let i = 0; i < index; i++) {
        const c = line[i];
        if (c !== ' ' && c !== '\t' && c !== '\r') return false;
      }
      return true;
    }

    function tokenizeBsl(lines) {
      const result = new Array(lines.length);
      let inString = false;
      let expectName = false;
      for (let ln = 0; ln < lines.length; ln++) {
        const line = lines[ln];
        const len = line.length;
        const tokens = [];
        let i = 0;
        if (inString) {
          let start = 0;
          while (start < len && (line[start] === ' ' || line[start] === '\t')) start += 1;
          let j = start;
          let closed = false;
          while (j < len) {
            if (line[j] === '"') {
              if (line[j + 1] === '"') { j += 2; continue; }
              j += 1; closed = true; break;
            }
            j += 1;
          }
          if (j > start) tokens.push({ from: start, to: j, cls: 'tok-string' });
          i = j;
          if (closed) inString = false;
        }
        while (i < len) {
          const ch = line[i];
          if (ch === ' ' || ch === '\t' || ch === '\r') { i += 1; continue; }
          if (ch === '/' && line[i + 1] === '/') {
            tokens.push({ from: i, to: len, cls: 'tok-comment' });
            i = len;
            break;
          }
          if (ch === "'") {
            const start = i;
            i += 1;
            while (i < len && line[i] !== "'") i += 1;
            if (i < len) i += 1;
            tokens.push({ from: start, to: i, cls: 'tok-constant' });
            expectName = false;
            continue;
          }
          if (ch === '"') {
            const start = i;
            i += 1;
            let closed = false;
            while (i < len) {
              if (line[i] === '"') {
                if (line[i + 1] === '"') { i += 2; continue; }
                i += 1; closed = true; break;
              }
              i += 1;
            }
            tokens.push({ from: start, to: i, cls: 'tok-string' });
            if (!closed) inString = true;
            expectName = false;
            continue;
          }
          if (ch === '#' && onlyWhitespaceBefore(line, i)) {
            let j = i + 1;
            IDENT_RE.lastIndex = j;
            if (IDENT_RE.exec(line) !== null) j = IDENT_RE.lastIndex;
            tokens.push({ from: i, to: j, cls: 'tok-keyword' });
            i = j;
            expectName = false;
            continue;
          }
          if (ch === '&') {
            IDENT_RE.lastIndex = i + 1;
            if (IDENT_RE.exec(line) !== null) {
              const end = IDENT_RE.lastIndex;
              tokens.push({ from: i, to: end, cls: 'tok-keyword' });
              i = end;
              expectName = false;
              continue;
            }
          }
          if (ch >= '0' && ch <= '9') {
            NUMBER_RE.lastIndex = i;
            const isMatch = NUMBER_RE.exec(line) !== null;
            const end = isMatch ? NUMBER_RE.lastIndex : i + 1;
            tokens.push({ from: i, to: end, cls: 'tok-constant' });
            i = end;
            expectName = false;
            continue;
          }
          IDENT_RE.lastIndex = i;
          if (IDENT_RE.exec(line) !== null) {
            const end = IDENT_RE.lastIndex;
            const word = line.slice(i, end);
            const lower = word.toLowerCase();
            let cls = null;
            if (CONSTANTS.has(lower)) cls = 'tok-constant';
            else if (KEYWORDS.has(lower)) cls = 'tok-keyword';
            else if (expectName) cls = 'tok-function';
            else {
              let k = end;
              while (k < len && (line[k] === ' ' || line[k] === '\t')) k += 1;
              if (line[k] === '(') cls = 'tok-function';
            }
            if (cls !== null) tokens.push({ from: i, to: end, cls });
            expectName = PROCEDURE_WORDS.has(lower);
            i = end;
            continue;
          }
          OPERATOR_RE.lastIndex = i;
          if (OPERATOR_RE.exec(line) !== null) {
            const end = OPERATOR_RE.lastIndex;
            tokens.push({ from: i, to: end, cls: 'tok-punctuation' });
            i = end;
            expectName = false;
            continue;
          }
          i += 1;
          expectName = false;
        }
        result[ln] = tokens;
      }
      return result;
    }

    function escapeRegExp(text) {
      return text.replace(/[.*+?^$\{\}()|[\]\\]/g, '\\$&');
    }

    function findMatches(lines, query, caseSensitive) {
      const matches = [];
      if (query.length === 0) return { matches: matches, limited: false };
      const re = new RegExp(escapeRegExp(query), caseSensitive ? 'gu' : 'giu');
      let limited = false;
      for (let ln = 0; ln < lines.length && !limited; ln++) {
        re.lastIndex = 0;
        for (let m = re.exec(lines[ln]); m !== null; m = re.exec(lines[ln])) {
          matches.push({ line: ln, from: m.index, to: m.index + m[0].length });
          if (matches.length >= MATCH_LIMIT) { limited = true; break; }
          if (m[0].length === 0) re.lastIndex += 1;
        }
      }
      return { matches: matches, limited: limited };
    }

    function lineSegments(line, tokens, hits) {
      const len = line.length;
      if (len === 0) return [];
      const bounds = [0, len];
      for (let i = 0; i < tokens.length; i++) {
        bounds.push(tokens[i].from, tokens[i].to);
      }
      if (hits !== undefined) {
        for (let i = 0; i < hits.length; i++) {
          bounds.push(hits[i].from, hits[i].to);
        }
      }
      bounds.sort(function (a, b) { return a - b; });
      const segs = [];
      let ti = 0;
      let hi = 0;
      for (let bi = 0; bi + 1 < bounds.length; bi++) {
        const a = bounds[bi];
        const b = bounds[bi + 1];
        if (b <= a) continue;
        while (ti < tokens.length && tokens[ti].to <= a) ti++;
        const tok = ti < tokens.length && tokens[ti].from <= a && tokens[ti].to >= b ? tokens[ti].cls : null;
        let hit;
        if (hits !== undefined) {
          while (hi < hits.length && hits[hi].to <= a) hi++;
          if (hi < hits.length && hits[hi].from <= a && hits[hi].to >= b) hit = hits[hi].idx;
        }
        const last = segs[segs.length - 1];
        if (last !== undefined && last.cls === tok && last.hit === hit) {
          last.text += line.slice(a, b);
        } else {
          segs.push({ text: line.slice(a, b), cls: tok, hit: hit });
        }
      }
      return segs;
    }

    function renderLine(line, tokens, hits, current, lineIndex) {
      const segs = lineSegments(line, tokens, hits);
      if (segs.length === 0) return null;
      return segs.map(function (seg, i) {
        const isHit = seg.hit !== undefined;
        const isCurrent = isHit && seg.hit === current;
        let cls = '';
        if (seg.cls !== null) cls += 'bslpreview-' + seg.cls;
        if (isHit) cls += ' bslpreview-hit';
        if (isCurrent) cls += ' bslpreview-hit-current';
        const props = { key: lineIndex + '-' + i, className: cls === '' ? undefined : cls.trim() };
        if (isCurrent) props['data-bsl-current-hit'] = '';
        return h('span', props, seg.text);
      });
    }

    function extensionOf(address) {
      if (typeof address !== 'string') return '';
      let base = address.slice(address.lastIndexOf('/') + 1);
      const mark = base.search(/[?#]/);
      if (mark !== -1) base = base.slice(0, mark);
      try { base = decodeURIComponent(base); } catch (error) { /* keep raw */ }
      const dot = base.lastIndexOf('.');
      return dot === -1 ? '' : base.slice(dot + 1).toLowerCase();
    }

    function legacyCopy(text) {
      return new Promise(function (resolve, reject) {
        try {
          const area = document.createElement('textarea');
          area.value = text;
          area.setAttribute('readonly', '');
          area.style.position = 'fixed';
          area.style.top = '-1000px';
          area.style.opacity = '0';
          document.body.appendChild(area);
          area.select();
          const ok = typeof document.execCommand === 'function' && document.execCommand('copy');
          document.body.removeChild(area);
          if (ok) resolve();
          else reject(new Error('copy failed'));
        } catch (error) {
          reject(error);
        }
      });
    }

    function copyWithFallback(text) {
      try {
        if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          return navigator.clipboard.writeText(text).catch(function () { return legacyCopy(text); });
        }
      } catch (error) {
        /* fall through to the legacy path */
      }
      return legacyCopy(text);
    }

    function svgIcon(children) {
      return h('svg', {
        width: 14, height: 14, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true',
      }, children);
    }
    function SearchIcon() {
      return svgIcon([
        h('circle', { key: 'c', cx: 7, cy: 7, r: 4.5 }),
        h('line', { key: 'l', x1: 10.5, y1: 10.5, x2: 14, y2: 14 }),
      ]);
    }
    function CopyIcon() {
      return svgIcon([
        h('rect', { key: 'r1', x: 5.5, y: 5.5, width: 8, height: 8, rx: 1.5 }),
        h('path', { key: 'p', d: 'M10.5 5.5V4.2A1.7 1.7 0 0 0 8.8 2.5H4.2A1.7 1.7 0 0 0 2.5 4.2v4.6a1.7 1.7 0 0 0 1.7 1.7h1.3' }),
      ]);
    }
    function CheckIcon() {
      return svgIcon(h('polyline', { points: '3 8.5 6.5 12 13 4.5' }));
    }
    function UpIcon() {
      return svgIcon(h('polyline', { points: '3.5 10 8 5.5 12.5 10' }));
    }
    function DownIcon() {
      return svgIcon(h('polyline', { points: '3.5 6 8 10.5 12.5 6' }));
    }
    function CloseIcon() {
      return svgIcon([
        h('line', { key: 'a', x1: 4, y1: 4, x2: 12, y2: 12 }),
        h('line', { key: 'b', x1: 12, y1: 4, x2: 4, y2: 12 }),
      ]);
    }

    const CSS_TEXT = [
      '.bslpreview-renderer { display: flex; flex: 1 1 auto; flex-direction: column; position: relative; width: 100%; height: 100%; min-width: 0; min-height: 0; overflow: hidden; white-space: normal; }',
      '.bslpreview-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 18px 8px 22px; font: 11px/18px var(--dsw-font-family); }',
      '.bslpreview-language { min-width: 0; overflow-wrap: anywhere; color: var(--dsw-alias-label-tertiary); font-family: var(--ds-font-family-code); }',
      '.bslpreview-actions { display: flex; flex: none; gap: 4px; }',
      '.bslpreview-action { display: inline-flex; align-items: center; justify-content: center; width: 24px; height: 24px; padding: 0; border: 0; border-radius: var(--dsw-radius-sm); color: var(--dsw-alias-label-secondary); background: transparent; cursor: pointer; }',
      '.bslpreview-notice { margin: 0; padding: 0 16px 8px; color: var(--dsw-alias-label-secondary); font: var(--dsw-font-markdown-small); }',
      '.bslpreview-body { position: relative; display: flex; flex: 1 1 auto; min-width: 0; min-height: 0; }',
      '.bslpreview-scroller { position: relative; flex: 1 1 auto; min-width: 0; min-height: 0; overflow: auto; overflow-anchor: none; padding: 12px 0; outline: none; color: var(--dsw-alias-label-primary); background: transparent; font: var(--dsw-font-markdown-code-block); white-space: pre; }',
      '.bslpreview-line { display: flex; min-height: 1.6em; line-height: 1.6; }',
      '.bslpreview-lineno { position: sticky; left: 0; flex: none; min-width: 44px; padding: 0 8px 0 16px; color: var(--dsw-alias-label-tertiary); background: var(--dsw-alias-bg-base); text-align: right; user-select: none; }',
      '.bslpreview-code { flex: 1 1 auto; min-width: 0; padding-right: 16px; white-space: pre; }',
      '.bslpreview-wrap .bslpreview-code { white-space: pre-wrap; overflow-wrap: anywhere; }',
      '.bslpreview-tok-keyword { color: var(--shiki-token-keyword); }',
      '.bslpreview-tok-comment { color: var(--shiki-token-comment); }',
      '.bslpreview-tok-string { color: var(--shiki-token-string); }',
      '.bslpreview-tok-constant { color: var(--shiki-token-constant); }',
      '.bslpreview-tok-punctuation { color: var(--shiki-token-punctuation); }',
      '.bslpreview-tok-function { color: var(--shiki-token-function); }',
      '.bslpreview-hit { background: var(--dsw-alias-bg-document-selection); border-radius: 2px; }',
      '.bslpreview-hit-current { outline: 1px solid var(--dsw-alias-state-business-primary); }',
      '.bslpreview-search { display: flex; flex: none; flex-direction: column; gap: 6px; box-sizing: border-box; margin: 0 16px 8px; padding: 8px 12px; color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-1); border: 0.5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-lg); font: var(--dsw-font-markdown-small); }',
      '.bslpreview-search-input { box-sizing: border-box; width: 100%; padding: 4px 8px; color: inherit; background: transparent; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-sm); font: inherit; outline: none; }',
      '.bslpreview-search-row { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }',
      '.bslpreview-count { min-width: 0; color: var(--dsw-alias-label-secondary); white-space: nowrap; }',
      '.bslpreview-check { display: inline-flex; align-items: center; gap: 4px; white-space: normal; }',
      '.bslpreview-check input { margin: 0; accent-color: var(--dsw-alias-state-business-primary); }',
      '.bslpreview-sbtn { display: inline-flex; align-items: center; justify-content: center; min-width: 24px; min-height: 24px; padding: 2px 6px; color: var(--dsw-alias-label-secondary); background: transparent; border: 0; border-radius: var(--dsw-radius-sm); cursor: pointer; font: inherit; }',
      '.bslpreview-sbtn:disabled { opacity: 0.4; cursor: default; }',
      '.bslpreview-close { margin-left: auto; }',
      '.bslpreview-search-notice { margin: 0; color: var(--dsw-alias-label-secondary); }',
      '.bslpreview-action:focus-visible, .bslpreview-sbtn:focus-visible, .bslpreview-search-input:focus-visible { outline: 1px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: -1px; }',
      '.bslpreview-scroller:focus-visible { outline: 1px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: -1px; }',
      '@media (hover: hover) { .bslpreview-action:hover, .bslpreview-sbtn:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); } }',
      '@media (pointer: coarse) { .bslpreview-search-input { font-size: 16px; } }',
    ].join('\n');

    function isMac() {
      try { return /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || ''); } catch (error) { return false; }
    }
    const IS_MAC = isMac();

    function BslPreview(props) {
      const content = props.content;
      const wrap = props.wrap === true;
      const scrollportRef = props.scrollportRef;
      const t = typeof props.t === 'function' ? props.t : function (key) { return key; };
      const [searchOpen, setSearchOpen] = useState(false);
      const [query, setQuery] = useState('');
      const [caseSensitive, setCaseSensitive] = useState(false);
      const [current, setCurrent] = useState(0);
      const [copyStatus, setCopyStatus] = useState('copy');
      const inputRef = useRef(null);
      const scrollerRef = useRef(null);
      const lastScrollKey = useRef(null);

      const text = content.text;
      const lines = useMemo(function () { return text.split('\n'); }, [text]);
      const tokensByLine = useMemo(function () { return tokenizeBsl(lines); }, [lines]);
      const found = useMemo(function () {
        if (!searchOpen) return { matches: [], limited: false };
        return findMatches(lines, query, caseSensitive);
      }, [searchOpen, lines, query, caseSensitive]);
      const matches = found.matches;
      const hitsByLine = useMemo(function () {
        const map = new Map();
        for (let i = 0; i < matches.length; i++) {
          const m = matches[i];
          let arr = map.get(m.line);
          if (arr === undefined) { arr = []; map.set(m.line, arr); }
          arr.push({ idx: i, from: m.from, to: m.to });
        }
        return map;
      }, [matches]);

      useEffect(function () {
        if (searchOpen && inputRef.current !== null) {
          inputRef.current.focus();
          inputRef.current.select();
        }
      }, [searchOpen]);

      useEffect(function () {
        if (current >= matches.length) setCurrent(matches.length === 0 ? 0 : matches.length - 1);
      }, [current, matches.length]);

      useEffect(function () {
        if (!searchOpen || matches.length === 0) return;
        const key = (caseSensitive ? '1' : '0') + '|' + query + '|' + current + '|' + matches.length + '|' + text.length + '|' + props.resourceAddress;
        if (lastScrollKey.current === key) return;
        lastScrollKey.current = key;
        const scroller = scrollerRef.current;
        if (scroller === null) return;
        const hit = scroller.querySelector('[data-bsl-current-hit]');
        if (hit !== null && typeof hit.scrollIntoView === 'function') {
          hit.scrollIntoView({ block: 'center', inline: 'nearest' });
        }
      }, [searchOpen, query, caseSensitive, current, matches, text.length, props.resourceAddress]);

      useEffect(function () {
        if (copyStatus !== 'copied') return undefined;
        const timer = window.setTimeout(function () { setCopyStatus('copy'); }, 1000);
        return function () { window.clearTimeout(timer); };
      }, [copyStatus]);

      const setScroller = useCallback(function (node) {
        scrollerRef.current = node;
        scrollportRef(node);
      }, [scrollportRef]);

      const openSearch = useCallback(function () {
        lastScrollKey.current = null;
        setSearchOpen(true);
        const input = inputRef.current;
        if (input !== null) { input.focus(); input.select(); }
      }, []);

      const closeSearch = useCallback(function () {
        setSearchOpen(false);
        const scroller = scrollerRef.current;
        if (scroller !== null) scroller.focus();
      }, []);

      const step = useCallback(function (delta) {
        if (matches.length === 0) return;
        setCurrent(function (value) { return (Math.min(value, matches.length - 1) + delta + matches.length) % matches.length; });
      }, [matches.length]);

      const onRootKeyDown = useCallback(function (event) {
        const isFind = (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey
          && (event.code === 'KeyF' || (!event.code && (event.key === 'f' || event.key === 'F')));
        if (isFind) {
          event.preventDefault();
          event.stopPropagation();
          openSearch();
          return;
        }
        if (event.key === 'Escape' && searchOpen) {
          event.preventDefault();
          event.stopPropagation();
          closeSearch();
        }
      }, [openSearch, closeSearch, searchOpen]);

      const onSearchKeyDown = useCallback(function (event) {
        if (event.nativeEvent && event.nativeEvent.isComposing) return;
        if (event.key === 'Enter') {
          event.preventDefault();
          event.stopPropagation();
          step(event.shiftKey ? -1 : 1);
        } else if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          closeSearch();
        }
      }, [step, closeSearch]);

      const copy = useCallback(function () {
        copyWithFallback(text).then(function () { setCopyStatus('copied'); }, function () { setCopyStatus('copyFailed'); });
      }, [text]);

      const onQueryChange = useCallback(function (event) {
        setQuery(event.target.value);
        setCurrent(0);
        lastScrollKey.current = null;
      }, []);

      const onCaseChange = useCallback(function (event) {
        setCaseSensitive(event.target.checked);
        setCurrent(0);
        lastScrollKey.current = null;
      }, []);

      const ext = extensionOf(props.resourceAddress);
      const languageLabel = ext === 'os' ? t('language.os') : t('language.bsl');
      const ariaShortcut = IS_MAC ? 'Meta+F' : 'Control+F';
      let countLabel = '';
      if (query.length > 0) {
        if (matches.length === 0) countLabel = content.eof ? t('noMatches') : t('noMatchesPartial');
        else countLabel = String(Math.min(current, matches.length - 1) + 1) + '/' + String(matches.length) + (found.limited ? '+' : '');
      }

      const lineNodes = [];
      for (let ln = 0; ln < lines.length; ln++) {
        lineNodes.push(h('div', { key: ln, className: 'bslpreview-line', 'data-textpreview-line': ln + 1 },
          h('span', { className: 'bslpreview-lineno', 'aria-hidden': 'true' }, String(ln + 1)),
          h('span', { className: 'bslpreview-code' }, renderLine(lines[ln], tokensByLine[ln] || [], hitsByLine.get(ln), current, ln))
        ));
      }

      return h('div', { className: 'bslpreview-renderer', 'data-code-preview': '', onKeyDown: onRootKeyDown },
        h('style', { key: 'style' }, CSS_TEXT),
        h('div', { className: 'bslpreview-toolbar' },
          h('span', { className: 'bslpreview-language' }, languageLabel),
          h('div', { className: 'bslpreview-actions' },
            h('button', {
              type: 'button', className: 'bslpreview-action', 'aria-label': t('search'), title: t('search'),
              'aria-keyshortcuts': ariaShortcut, onClick: openSearch,
            }, h(SearchIcon)),
            h('button', {
              type: 'button', className: 'bslpreview-action', 'aria-label': t(copyStatus), title: t(copyStatus), onClick: copy,
            }, copyStatus === 'copied' ? h(CheckIcon) : h(CopyIcon))
          )
        ),
        content.eof ? null : h('p', { key: 'partial', className: 'bslpreview-notice' }, t('partial')),
        copyStatus === 'copyFailed' ? h('p', { key: 'copyFailed', className: 'bslpreview-notice', role: 'status' }, t('copyFailed')) : null,
        searchOpen ? h('div', { key: 'search', className: 'bslpreview-search', role: 'search' },
          h('input', {
            ref: inputRef, name: 'search', type: 'text', className: 'bslpreview-search-input',
            value: query, placeholder: t('find'), 'aria-label': t('find'),
            autoComplete: 'off', autoCorrect: 'off', autoCapitalize: 'off', spellCheck: false,
            onChange: onQueryChange, onKeyDown: onSearchKeyDown,
          }),
          h('div', { className: 'bslpreview-search-row' },
            h('span', { className: 'bslpreview-count', role: 'status', 'aria-live': 'polite' }, countLabel),
            h('label', { className: 'bslpreview-check' },
              h('input', { type: 'checkbox', checked: caseSensitive, onChange: onCaseChange }),
              t('matchCase')
            ),
            h('button', { type: 'button', className: 'bslpreview-sbtn', 'aria-label': t('previous'), title: t('previous'), disabled: matches.length === 0, onClick: function () { step(-1); } }, h(UpIcon)),
            h('button', { type: 'button', className: 'bslpreview-sbtn', 'aria-label': t('next'), title: t('next'), disabled: matches.length === 0, onClick: function () { step(1); } }, h(DownIcon)),
            h('button', { type: 'button', className: 'bslpreview-sbtn bslpreview-close', 'aria-label': t('close'), title: t('close'), onClick: closeSearch }, h(CloseIcon))
          ),
          found.limited ? h('p', { className: 'bslpreview-search-notice' }, t('limited', { count: MATCH_LIMIT })) : null
        ) : null,
        h('div', { key: 'body', className: 'bslpreview-body' },
          h('div', {
            ref: setScroller,
            className: wrap ? 'bslpreview-scroller bslpreview-wrap' : 'bslpreview-scroller',
            tabIndex: 0, role: 'textbox', 'aria-readonly': 'true', 'aria-label': t('editor'),
            'aria-keyshortcuts': ariaShortcut,
          }, lineNodes)
        )
      );
    }

    function BslPreviewBody(props) {
      if (props.content.kind !== 'text') return null;
      return h(BslPreview, props);
    }

    return {
      inject: ['slots', 'locale', 'documentPreviews'],
      // Pure helpers exposed for the bundled Node tests; the client module loader ignores extra exports.
      __test: { tokenizeBsl: tokenizeBsl, escapeRegExp: escapeRegExp, findMatches: findMatches, lineSegments: lineSegments, extensionOf: extensionOf },
      apply(ctx) {
        ctx.effect(function () { return ctx.locale.register(NS, { zh: zh, en: en, ru: ru }); }, 'bsl-preview: dictionaries');
        const t = ctx.locale.bind(NS);
        ctx.effect(function () {
          return ctx.documentPreviews.register({
            id: ID,
            extensions: ['bsl', 'os'],
            priority: 'extension',
            title: function () { return t('title'); },
            loading: 'text-pages',
            wrap: true,
            sourceLines: true,
          });
        }, 'bsl-preview: document renderer');
        ctx.effect(function () {
          return ctx.slots.inject('sidebar.right.tab.document', function () {
            return ctx.slots.register({ name: 'sidebar.right.tab.document', key: ID, locale: NS }, BslPreviewBody);
          });
        }, 'bsl-preview: document body');
      },
    };
  },
});
