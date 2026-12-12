// JSON Sort + Dropdown Sort — Scratch / TurboWarp extension
// File: json-sort-extension.js
// How to use:
//  1. TurboWarp: https://extensions.turbowarp.org/ -> "Load custom extension" -> upload this .js file
//     OR host it and load via URL.
//  2. Scratch Lab / PenguinMod: Developer tools -> Load custom extension -> select this file.
// Requires: Scratch.extensions.register (TurboWarp / PenguinMod / Gandi compatible)

(function (Scratch) {
  'use strict';

  if (!Scratch || !Scratch.extensions || !Scratch.extensions.register) {
    throw new Error('This file must be loaded as a Scratch extension (Scratch.extensions.register not found).');
  }

  // ---------- helpers ----------

  function safeParse(input) {
    if (typeof input !== 'string') {
      if (input !== null && typeof input === 'object') return { ok: true, value: input };
      try { return { ok: true, value: JSON.parse(String(input)) }; }
      catch { return { ok: false, value: null }; }
    }
    const text = input.trim();
    if (text === '') return { ok: false, value: null };
    try {
      return { ok: true, value: JSON.parse(text) };
    } catch {
      return { ok: false, value: null };
    }
  }

  function toJSONString(value) {
    try { return JSON.stringify(value); }
    catch { return 'null'; }
  }

  function toNumberStrict(v) {
    if (typeof v === 'number') return v;
    if (typeof v === 'boolean') return v ? 1 : 0;
    if (v === null || v === undefined) return NaN;
    if (typeof v === 'string') {
      const t = v.trim();
      if (t === '') return NaN;
      const n = Number(t);
      return n;
    }
    return NaN;
  }

  function compareAZ(a, b) {
    // a-z: case-insensitive string compare
    const sa = String(a).toLowerCase();
    const sb = String(b).toLowerCase();
    if (sa < sb) return -1;
    if (sa > sb) return 1;
    // tie-break case-sensitive for determinism
    const oa = String(a);
    const ob = String(b);
    if (oa < ob) return -1;
    if (oa > ob) return 1;
    return 0;
  }

  function compareGenericAsc(a, b) {
    // Increasing: numbers numerically, strings alphabetically, numbers before strings
    const aIsNum = typeof a === 'number' || (typeof a === 'boolean');
    const bIsNum = typeof b === 'number' || (typeof b === 'boolean');
    const an = typeof a === 'number' ? a : (typeof a === 'boolean' ? (a ? 1 : 0) : NaN);
    const bn = typeof b === 'number' ? b : (typeof b === 'boolean' ? (b ? 1 : 0) : NaN);
    const aNumValid = !Number.isNaN(an) && aIsNum;
    const bNumValid = !Number.isNaN(bn) && bIsNum;
    if (aNumValid && bNumValid) return an - bn;
    if (aNumValid && !bNumValid) return -1;
    if (!aNumValid && bNumValid) return 1;
    // both non-numbers (strings, objects, null): stringify-compare
    if (a === null && b === null) return 0;
    if (a === null) return -1;
    if (b === null) return 1;
    if (typeof a === 'object' || typeof b === 'object') {
      const sa = JSON.stringify(a);
      const sb = JSON.stringify(b);
      if (sa < sb) return -1;
      if (sa > sb) return 1;
      return 0;
    }
    return compareAZ(a, b);
  }

  function compare09(a, b) {
    // 0-9: strict numeric ascending, non-numbers at end sorted a-z
    const an = toNumberStrict(a);
    const bn = toNumberStrict(b);
    const aOk = !Number.isNaN(an);
    const bOk = !Number.isNaN(bn);
    if (aOk && bOk) return an - bn;
    if (aOk && !bOk) return -1;
    if (!aOk && bOk) return 1;
    return compareAZ(a, b);
  }

  function getComparator(mode) {
    switch (String(mode)) {
      case 'Increasing':
        return (a, b) => compareGenericAsc(a, b);
      case 'Decreasing':
        return (a, b) => -compareGenericAsc(a, b);
      case 'a-z':
        return (a, b) => compareAZ(a, b);
      case 'z-a':
        return (a, b) => -compareAZ(a, b);
      case '0-9':
        return (a, b) => compare09(a, b);
      case '9-0':
        return (a, b) => -compare09(a, b);
      default:
        return (a, b) => compareGenericAsc(a, b);
    }
  }

  function sortArrayCopy(arr, mode) {
    const cmp = getComparator(mode);
    return arr.slice().sort(cmp);
  }

  function sortObjectByKeys(obj, mode) {
    const cmp = getComparator(mode);
    const keys = Object.keys(obj).sort(cmp);
    const out = {};
    for (const k of keys) out[k] = obj[k];
    return out;
  }

  // ---------- extension ----------

  class JsonSort {
    getInfo() {
      return {
        id: 'jsonSortDropdown',
        name: 'Json Sort',
        color1: '#8E44AD',
        color2: '#6C3483',
        color3: '#6C3483',
        menus: {
          sortMode: {
            acceptReporters: true,
            items: ['Increasing', 'Decreasing', 'a-z', 'z-a', '0-9', '9-0']
          }
        },
        blocks: [
          // --- main requested block ---
          {
            opcode: 'sortJson',
            blockType: Scratch.BlockType.REPORTER,
            text: 'sort JSON [JSON] [ORDER]',
            arguments: {
              JSON: { type: Scratch.ArgumentType.STRING, defaultValue: '[3, 1, 2]' },
              ORDER: { type: Scratch.ArgumentType.STRING, menu: 'sortMode', defaultValue: 'Increasing' }
            }
          },
          {
            opcode: 'sortJsonByKey',
            blockType: Scratch.BlockType.REPORTER,
            text: 'sort JSON [JSON] by key [KEY] [ORDER]',
            arguments: {
              JSON: { type: Scratch.ArgumentType.STRING, defaultValue: '[{"n":3},{"n":1}]' },
              KEY: { type: Scratch.ArgumentType.STRING, defaultValue: 'n' },
              ORDER: { type: Scratch.ArgumentType.STRING, menu: 'sortMode', defaultValue: 'Increasing' }
            }
          },

          '---',

          // --- all sort blocks ---
          {
            opcode: 'reverseJson',
            blockType: Scratch.BlockType.REPORTER,
            text: 'reverse JSON [JSON]',
            arguments: {
              JSON: { type: Scratch.ArgumentType.STRING, defaultValue: '[1, 2, 3]' }
            }
          },
          {
            opcode: 'isSorted',
            blockType: Scratch.BlockType.BOOLEAN,
            text: 'JSON [JSON] sorted [ORDER]?',
            arguments: {
              JSON: { type: Scratch.ArgumentType.STRING, defaultValue: '[1, 2, 3]' },
              ORDER: { type: Scratch.ArgumentType.STRING, menu: 'sortMode', defaultValue: 'Increasing' }
            }
          },
          {
            opcode: 'sortNumbersOnly',
            blockType: Scratch.BlockType.REPORTER,
            text: 'sort numbers [LIST] [ORDER]',
            arguments: {
              LIST: { type: Scratch.ArgumentType.STRING, defaultValue: '3 1 2' },
              ORDER: { type: Scratch.ArgumentType.STRING, menu: 'sortMode', defaultValue: '0-9' }
            }
          },
          {
            opcode: 'sortLetters',
            blockType: Scratch.BlockType.REPORTER,
            text: 'sort text [TEXT] [ORDER]',
            arguments: {
              TEXT: { type: Scratch.ArgumentType.STRING, defaultValue: 'c a b' },
              ORDER: { type: Scratch.ArgumentType.STRING, menu: 'sortMode', defaultValue: 'a-z' }
            }
          }
        ]
      };
    }

    sortJson({ JSON, ORDER }) {
      const parsed = safeParse(JSON);
      if (!parsed.ok) return JSON;
      const v = parsed.value;
      if (Array.isArray(v)) return toJSONString(sortArrayCopy(v, ORDER));
      if (v !== null && typeof v === 'object') return toJSONString(sortObjectByKeys(v, ORDER));
      return JSON;
    }

    sortJsonByKey({ JSON, KEY, ORDER }) {
      const parsed = safeParse(JSON);
      if (!parsed.ok) return JSON;
      const v = parsed.value;
      if (!Array.isArray(v)) return toJSONString(v);
      const cmp = getComparator(ORDER);
      const key = String(KEY);
      const out = v.slice().sort((x, y) => {
        const xv = (x !== null && typeof x === 'object' && !Array.isArray(x)) ? x[key] : x;
        const yv = (y !== null && typeof y === 'object' && !Array.isArray(y)) ? y[key] : y;
        return cmp(xv, yv);
      });
      return toJSONString(out);
    }

    reverseJson({ JSON }) {
      const parsed = safeParse(JSON);
      if (!parsed.ok) {
        // fallback: reverse raw string / space list
        const s = String(JSON);
        try {
          const parts = s.trim().split(/\s+/);
          if (parts.length > 1) return parts.reverse().join(' ');
        } catch { /* ignore */ }
        return s.split('').reverse().join('');
      }
      const v = parsed.value;
      if (Array.isArray(v)) return toJSONString(v.slice().reverse());
      if (v !== null && typeof v === 'object') {
        const keys = Object.keys(v).reverse();
        const out = {};
        for (const k of keys) out[k] = v[k];
        return toJSONString(out);
      }
      return toJSONString(v);
    }

    isSorted({ JSON, ORDER }) {
      const parsed = safeParse(JSON);
      if (!parsed.ok) return false;
      const v = parsed.value;
      if (!Array.isArray(v) || v.length < 2) return true;
      const cmp = getComparator(ORDER);
      for (let i = 1; i < v.length; i++) {
        if (cmp(v[i - 1], v[i]) > 0) return false;
      }
      return true;
    }

    sortNumbersOnly({ LIST, ORDER }) {
      // accepts "3 1 2" or "[3,1,2]" or "3,1,2"
      let arr = null;
      const parsed = safeParse(LIST);
      if (parsed.ok && Array.isArray(parsed.value)) {
        arr = parsed.value;
      } else {
        const s = String(LIST).trim();
        if (s.startsWith('[')) return LIST;
        const parts = s.split(/[\s,]+/).filter(p => p.length > 0);
        arr = parts.map(p => {
          const n = Number(p);
          return Number.isNaN(n) ? p : n;
        });
        const sorted = sortArrayCopy(arr, ORDER);
        // return same format: space-separated
        return sorted.join(' ');
      }
      return toJSONString(sortArrayCopy(arr, ORDER));
    }

    sortLetters({ TEXT, ORDER }) {
      const s = String(TEXT);
      // if JSON array string, sort as JSON
      const parsed = safeParse(s);
      if (parsed.ok && Array.isArray(parsed.value)) {
        return toJSONString(sortArrayCopy(parsed.value, ORDER));
      }
      // otherwise split by spaces/commas if present, else characters
      let parts;
      let joiner = ' ';
      if (/[\s,]+/.test(s) && s.trim().split(/[\s,]+/).filter(Boolean).length > 1) {
        parts = s.trim().split(/[\s,]+/).filter(Boolean);
        joiner = s.includes(',') && !s.includes(' ') ? ',' : ' ';
      } else {
        parts = s.split('');
        joiner = '';
      }
      // force a-z / z-a if Increasing/Decreasing passed
      let mode = ORDER;
      if (mode === 'Increasing') mode = 'a-z';
      if (mode === 'Decreasing') mode = 'z-a';
      if (mode === '0-9') mode = 'a-z';
      if (mode === '9-0') mode = 'z-a';
      return sortArrayCopy(parts, mode).join(joiner);
    }
  }

  Scratch.extensions.register(new JsonSort());
})(Scratch);
