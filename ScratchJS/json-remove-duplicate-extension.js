// JSON Remove Duplicate + All JSON Blocks — Scratch / TurboWarp extension
// File: json-remove-duplicate-extension.js
// How to use:
//  1. TurboWarp: https://extensions.turbowarp.org/ -> "Load custom extension" -> upload this .js file
//     OR host it and load via URL.
//  2. Scratch Lab / PenguinMod: Developer tools -> Load custom extension -> select this file.
// Requires: Scratch.extensions.register (TurboWarp / PenguinMod / Gandiocs compatible)

(function (Scratch) {
  'use strict';

  if (!Scratch || !Scratch.extensions || !Scratch.extensions.register) {
    throw new Error('This file must be loaded as a Scratch extension (Scratch.extensions.register not found).');
  }

  // ---------- helpers ----------

  function safeParse(input) {
    // Accept: JSON string, array/object (TurboWarp may pass objects), number, etc.
    if (typeof input !== 'string') {
      // Already an object/array — use directly
      if (input !== null && typeof input === 'object') return { ok: true, value: input };
      // Try to parse stringified version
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

  function stableKey(value) {
    // Deep-equality key for dedup: primitives by type+value, objects by stable JSON
    if (value === null) return 'null:null';
    const t = typeof value;
    if (t === 'undefined') return 'undefined:undefined';
    if (t === 'number' || t === 'boolean' || t === 'bigint') return t + ':' + String(value);
    if (t === 'string') return 'string:' + value;
    try {
      return 'json:' + JSON.stringify(sortKeysDeep(value));
    } catch {
      return 'fallback:' + String(value);
    }
  }

  function sortKeysDeep(v) {
    if (Array.isArray(v)) return v.map(sortKeysDeep);
    if (v !== null && typeof v === 'object') {
      const out = {};
      for (const k of Object.keys(v).sort()) out[k] = sortKeysDeep(v[k]);
      return out;
    }
    return v;
  }

  function dedupArray(arr) {
    const seen = new Set();
    const out = [];
    for (const item of arr) {
      const k = stableKey(item);
      if (!seen.has(k)) {
        seen.add(k);
        out.push(item);
      }
    }
    return out;
  }

  function toJSONString(value) {
    try {
      return JSON.stringify(value);
    } catch {
      return 'null';
    }
  }

  function parseLooseValue(text) {
    // For "value to remove": try JSON parse, fall back to raw string
    if (typeof text !== 'string') return text;
    const t = text.trim();
    try { return JSON.parse(t); }
    catch { return text; }
  }

  // ---------- extension ----------

  class JsonRemoveDuplicate {
    getInfo() {
      return {
        id: 'jsonRemoveDuplicate',
        name: 'Json Remove Duplicate',
        color1: '#2E9BD6',
        color2: '#1B6F9E',
        color3: '#1B6F9E',
        blocks: [
          // --- main requested block ---
          {
            opcode: 'removeDuplicates',
            blockType: Scratch.BlockType.REPORTER,
            text: 'remove duplicates from [JSON]',
            arguments: {
              JSON: { type: Scratch.ArgumentType.STRING, defaultValue: '[1, 2, 2, 3, 3, 3]' }
            }
          },
          {
            opcode: 'removeDuplicatesByKey',
            blockType: Scratch.BlockType.REPORTER,
            text: 'remove duplicates from [JSON] by key [KEY]',
            arguments: {
              JSON: { type: Scratch.ArgumentType.STRING, defaultValue: '[{"id":1},{"id":1},{"id":2}]' },
              KEY: { type: Scratch.ArgumentType.STRING, defaultValue: 'id' }
            }
          },
          {
            opcode: 'removeValueAll',
            blockType: Scratch.BlockType.REPORTER,
            text: 'remove all [VALUE] from [JSON]',
            arguments: {
              VALUE: { type: Scratch.ArgumentType.STRING, defaultValue: '2' },
              JSON: { type: Scratch.ArgumentType.STRING, defaultValue: '[1, 2, 2, 3]' }
            }
          },

          '---',

          // --- duplicate helpers ---
          {
            opcode: 'hasDuplicates',
            blockType: Scratch.BlockType.BOOLEAN,
            text: 'JSON [JSON] has duplicates?',
            arguments: {
              JSON: { type: Scratch.ArgumentType.STRING, defaultValue: '[1, 2, 2, 3]' }
            }
          },
          {
            opcode: 'countDuplicates',
            blockType: Scratch.BlockType.REPORTER,
            text: 'count duplicates in [JSON]',
            arguments: {
              JSON: { type: Scratch.ArgumentType.STRING, defaultValue: '[1, 2, 2, 3, 3]' }
            }
          },
          {
            opcode: 'getDuplicatesOnly',
            blockType: Scratch.BlockType.REPORTER,
            text: 'get duplicates only from [JSON]',
            arguments: {
              JSON: { type: Scratch.ArgumentType.STRING, defaultValue: '[1, 2, 2, 3, 3, 4]' }
            }
          },
          {
            opcode: 'getUniqueCount',
            blockType: Scratch.BlockType.REPORTER,
            text: 'unique count of [JSON]',
            arguments: {
              JSON: { type: Scratch.ArgumentType.STRING, defaultValue: '[1, 2, 2, 3]' }
            }
          },

          '---',

          // --- all JSON utility blocks ---
          {
            opcode: 'isValidJson',
            blockType: Scratch.BlockType.BOOLEAN,
            text: 'is valid JSON [JSON]?',
            arguments: {
              JSON: { type: Scratch.ArgumentType.STRING, defaultValue: '{"a":1}' }
            }
          },
          {
            opcode: 'jsonLength',
            blockType: Scratch.BlockType.REPORTER,
            text: 'length of JSON [JSON]',
            arguments: {
              JSON: { type: Scratch.ArgumentType.STRING, defaultValue: '[1, 2, 3]' }
            }
          },
          {
            opcode: 'jsonGet',
            blockType: Scratch.BlockType.REPORTER,
            text: 'get [KEY] from [JSON]',
            arguments: {
              KEY: { type: Scratch.ArgumentType.STRING, defaultValue: 'name' },
              JSON: { type: Scratch.ArgumentType.STRING, defaultValue: '{"name":"Scratch"}' }
            }
          },
          {
            opcode: 'jsonKeys',
            blockType: Scratch.BlockType.REPORTER,
            text: 'keys of JSON [JSON]',
            arguments: {
              JSON: { type: Scratch.ArgumentType.STRING, defaultValue: '{"a":1,"b":2}' }
            }
          },
          {
            opcode: 'jsonValues',
            blockType: Scratch.BlockType.REPORTER,
            text: 'values of JSON [JSON]',
            arguments: {
              JSON: { type: Scratch.ArgumentType.STRING, defaultValue: '{"a":1,"b":2}' }
            }
          },
          {
            opcode: 'mergeJson',
            blockType: Scratch.BlockType.REPORTER,
            text: 'merge [JSON1] with [JSON2]',
            arguments: {
              JSON1: { type: Scratch.ArgumentType.STRING, defaultValue: '{"a":1}' },
              JSON2: { type: Scratch.ArgumentType.STRING, defaultValue: '{"b":2}' }
            }
          },
          {
            opcode: 'prettyJson',
            blockType: Scratch.BlockType.REPORTER,
            text: 'pretty print JSON [JSON]',
            arguments: {
              JSON: { type: Scratch.ArgumentType.STRING, defaultValue: '{"a":1,"b":[1,2]}' }
            }
          }
        ]
      };
    }

    // ===== main block: remove duplicates (deep equality, keeps first order) =====
    removeDuplicates({ JSON }) {
      const parsed = safeParse(JSON);
      if (!parsed.ok) return JSON; // return input unchanged if not JSON
      const v = parsed.value;
      if (Array.isArray(v)) return toJSONString(dedupArray(v));
      if (v !== null && typeof v === 'object') {
        // object: dedup its values, keep first key per duplicate value
        const seen = new Set();
        const out = {};
        for (const k of Object.keys(v)) {
          const sk = stableKey(v[k]);
          if (!seen.has(sk)) {
            seen.add(sk);
            out[k] = v[k];
          }
        }
        return toJSONString(out);
      }
      return JSON;
    }

    // ===== remove duplicates by object key: keep first occurrence =====
    removeDuplicatesByKey({ JSON, KEY }) {
      const parsed = safeParse(JSON);
      if (!parsed.ok) return JSON;
      const v = parsed.value;
      if (!Array.isArray(v)) return toJSONString(v);
      const seen = new Set();
      const out = [];
      for (const item of v) {
        let k;
        if (item !== null && typeof item === 'object' && !Array.isArray(item)) {
          k = stableKey(item[KEY]);
        } else {
          k = stableKey(item);
        }
        if (!seen.has(k)) {
          seen.add(k);
          out.push(item);
        }
      }
      return toJSONString(out);
    }

    // ===== remove every occurrence of VALUE from a JSON array (or object values) =====
    removeValueAll({ VALUE, JSON }) {
      const parsed = safeParse(JSON);
      if (!parsed.ok) return JSON;
      const target = parseLooseValue(VALUE);
      const targetKey = stableKey(target);
      const v = parsed.value;
      if (Array.isArray(v)) {
        return toJSONString(v.filter((item) => stableKey(item) !== targetKey));
      }
      if (v !== null && typeof v === 'object') {
        const out = {};
        for (const k of Object.keys(v)) {
          if (stableKey(v[k]) !== targetKey) out[k] = v[k];
        }
        return toJSONString(out);
      }
      return JSON;
    }

    hasDuplicates({ JSON }) {
      const parsed = safeParse(JSON);
      if (!parsed.ok) return false;
      const v = parsed.value;
      const arr = Array.isArray(v) ? v : (v !== null && typeof v === 'object' ? Object.values(v) : null);
      if (!arr) return false;
      const seen = new Set();
      for (const item of arr) {
        const k = stableKey(item);
        if (seen.has(k)) return true;
        seen.add(k);
      }
      return false;
    }

    countDuplicates({ JSON }) {
      const parsed = safeParse(JSON);
      if (!parsed.ok) return 0;
      const v = parsed.value;
      const arr = Array.isArray(v) ? v : (v !== null && typeof v === 'object' ? Object.values(v) : null);
      if (!arr) return 0;
      const counts = new Map();
      for (const item of arr) {
        const k = stableKey(item);
        counts.set(k, (counts.get(k) || 0) + 1);
      }
      let extra = 0;
      for (const n of counts.values()) if (n > 1) extra += (n - 1);
      return extra;
    }

    getDuplicatesOnly({ JSON }) {
      const parsed = safeParse(JSON);
      if (!parsed.ok) return '[]';
      const v = parsed.value;
      const arr = Array.isArray(v) ? v : (v !== null && typeof v === 'object' ? Object.values(v) : null);
      if (!arr) return '[]';
      const counts = new Map();
      const first = new Map();
      for (const item of arr) {
        const k = stableKey(item);
        counts.set(k, (counts.get(k) || 0) + 1);
        if (!first.has(k)) first.set(k, item);
      }
      const out = [];
      for (const [k, n] of counts) if (n > 1) out.push(first.get(k));
      return toJSONString(out);
    }

    getUniqueCount({ JSON }) {
      const parsed = safeParse(JSON);
      if (!parsed.ok) return 0;
      const v = parsed.value;
      const arr = Array.isArray(v) ? v : (v !== null && typeof v === 'object' ? Object.values(v) : null);
      if (!arr) return 0;
      return new Set(arr.map(stableKey)).size;
    }

    isValidJson({ JSON }) {
      return safeParse(JSON).ok;
    }

    jsonLength({ JSON }) {
      const parsed = safeParse(JSON);
      if (!parsed.ok) return 0;
      const v = parsed.value;
      if (Array.isArray(v)) return v.length;
      if (typeof v === 'string') return v.length;
      if (v !== null && typeof v === 'object') return Object.keys(v).length;
      return String(v).length;
    }

    jsonGet({ KEY, JSON }) {
      const parsed = safeParse(JSON);
      if (!parsed.ok) return '';
      const v = parsed.value;
      // support "a.b.0" paths
      const path = String(KEY).split('.');
      let cur = v;
      for (const part of path) {
        if (cur === null || cur === undefined) return '';
        if (Array.isArray(cur) && /^\d+$/.test(part)) cur = cur[Number(part)];
        else if (typeof cur === 'object') cur = cur[part];
        else return '';
      }
      if (cur === null || cur === undefined) return '';
      if (typeof cur === 'object') return toJSONString(cur);
      return String(cur);
    }

    jsonKeys({ JSON }) {
      const parsed = safeParse(JSON);
      if (!parsed.ok) return '[]';
      const v = parsed.value;
      if (Array.isArray(v)) return toJSONString(v.map((_, i) => i));
      if (v !== null && typeof v === 'object') return toJSONString(Object.keys(v));
      return '[]';
    }

    jsonValues({ JSON }) {
      const parsed = safeParse(JSON);
      if (!parsed.ok) return '[]';
      const v = parsed.value;
      if (Array.isArray(v)) return toJSONString(v);
      if (v !== null && typeof v === 'object') return toJSONString(Object.values(v));
      return toJSONString([v]);
    }

    mergeJson({ JSON1, JSON2 }) {
      const a = safeParse(JSON1);
      const b = safeParse(JSON2);
      if (!a.ok) return JSON1;
      if (!b.ok) return JSON1;
      if (Array.isArray(a.value) && Array.isArray(b.value)) {
        return toJSONString(a.value.concat(b.value));
      }
      if (a.value !== null && typeof a.value === 'object' &&
          b.value !== null && typeof b.value === 'object' &&
          !Array.isArray(a.value) && !Array.isArray(b.value)) {
        return toJSONString(Object.assign({}, a.value, b.value));
      }
      return toJSONString([a.value, b.value]);
    }

    prettyJson({ JSON }) {
      const parsed = safeParse(JSON);
      if (!parsed.ok) return String(JSON);
      try {
        return JSON.stringify(parsed.value, null, 2);
      } catch {
        return String(JSON);
      }
    }
  }

  Scratch.extensions.register(new JsonRemoveDuplicate());
})(Scratch);
