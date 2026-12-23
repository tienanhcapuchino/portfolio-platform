// Chạy bên trong trang (prototype hoặc bản local). Không import gì. Không sửa DOM của trang.
// Được nạp bằng page.addInitScript({ path }) nên có sẵn ở cả hai phía.
(() => {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 1;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  function rgba(c) {
    if (!c || c === 'transparent' || c === 'rgba(0, 0, 0, 0)') return [0, 0, 0, 0];
    cx.clearRect(0, 0, 1, 1);
    cx.fillStyle = '#000';
    cx.fillStyle = c;
    cx.fillRect(0, 0, 1, 1);
    const d = cx.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2], d[3]];
  }
  const norm = (s) => (s || '').replace(/\s+/g, ' ').trim();
  const fam = (f) =>
    norm((f || '').split(',')[0])
      .replace(/["']/g, '')
      .toLowerCase();
  function hidden(el) {
    for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
      if (e.getAttribute && e.getAttribute('aria-hidden') === 'true') return true;
      const s = getComputedStyle(e);
      if (s.display === 'none' || s.visibility === 'hidden' || s.visibility === 'collapse')
        return true;
      if (
        s.position === 'absolute' &&
        (s.clip === 'rect(0px, 0px, 0px, 0px)' || s.clipPath === 'inset(50%)')
      )
        return true;
    }
    const r = el.getBoundingClientRect();
    return r.width <= 1 && r.height <= 1;
  }
  function ownText(el) {
    let t = '';
    for (const n of el.childNodes) if (n.nodeType === 3) t += n.textContent;
    return norm(t);
  }
  function runs(root) {
    const out = [];
    if (!root) return out;
    const all = [root, ...root.querySelectorAll('*')];
    for (const el of all) {
      if (el.closest('script,style,noscript,template')) continue;
      const t = ownText(el);
      if (!t) continue;
      if (hidden(el)) continue;
      const s = getComputedStyle(el);
      out.push({
        t,
        ff: fam(s.fontFamily),
        fs: parseFloat(s.fontSize),
        fw: +s.fontWeight || s.fontWeight,
        fst: s.fontStyle,
        lh: s.lineHeight === 'normal' ? 'normal' : parseFloat(s.lineHeight),
        ls: s.letterSpacing === 'normal' ? 0 : parseFloat(s.letterSpacing),
        tt: s.textTransform,
        td: s.textDecorationLine,
        color: rgba(s.color),
        svg: !!el.closest('svg'),
      });
    }
    return out;
  }
  const PX = [
    'paddingTop',
    'paddingRight',
    'paddingBottom',
    'paddingLeft',
    'borderTopWidth',
    'borderRightWidth',
    'borderBottomWidth',
    'borderLeftWidth',
    'borderTopLeftRadius',
    'borderTopRightRadius',
    'borderBottomRightRadius',
    'borderBottomLeftRadius',
    'rowGap',
    'columnGap',
  ];
  const COL = [
    'backgroundColor',
    'borderTopColor',
    'borderRightColor',
    'borderBottomColor',
    'borderLeftColor',
    'color',
  ];
  function box(el) {
    if (!el) return null;
    const r = el.getBoundingClientRect(),
      s = getComputedStyle(el);
    const o = {
      x: Math.round(r.left + scrollX),
      y: Math.round(r.top + scrollY),
      w: Math.round(r.width),
      h: Math.round(r.height),
      display: s.display,
      bgImage: s.backgroundImage === 'none' ? 'none' : 'set',
      shadow:
        s.boxShadow === 'none'
          ? 'none'
          : s.boxShadow.replace(/rgba?\([^)]*\)|color\([^)]*\)/g, 'C'),
    };
    for (const p of PX) o[p] = Math.round(parseFloat(s[p]) || 0);
    for (const p of COL) o[p] = rgba(s[p]);
    return o;
  }
  function find(sel) {
    return sel.startsWith('@')
      ? document.querySelector(`[data-parity="${sel.slice(1)}"]`)
      : document.querySelector(sel);
  }
  window.__parity = {
    collect(map) {
      const keys = {};
      for (const [k, sel] of Object.entries(map)) {
        const el = find(sel);
        keys[k] = el ? { box: box(el), runs: runs(el) } : null;
      }
      return {
        keys,
        page: {
          w: document.documentElement.scrollWidth,
          h: document.documentElement.scrollHeight,
          vw: innerWidth,
        },
      };
    },
    text(sel) {
      return runs(find(sel))
        .filter((r) => !r.svg)
        .map((r) => r.t);
    },
    vars(names) {
      const s = getComputedStyle(document.documentElement);
      const o = {};
      for (const n of names) o[n] = rgba(s.getPropertyValue(n).trim());
      return o;
    },
    rgba,
  };
})();
