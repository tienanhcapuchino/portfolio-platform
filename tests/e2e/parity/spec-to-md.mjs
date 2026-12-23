// Đổi số đo prototype (__prototype__/*.json, do bước 1 của design-parity.ps1 tạo) thành bảng markdown dễ đọc
// cho Claude Code: tests/e2e/parity/__spec__/<route>.<khổ>.md. Chỉ đọc file, không chạy trình duyệt.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const src = path.join(here, '__prototype__'),
  dst = path.join(here, '__spec__');
fs.mkdirSync(dst, { recursive: true });
const hex = (c) =>
  c[3] === 0
    ? 'trong suốt'
    : '#' +
      c
        .slice(0, 3)
        .map((v) => v.toString(16).padStart(2, '0'))
        .join('') +
      (c[3] < 255 ? ` α${(c[3] / 255).toFixed(2)}` : '');
const four = (b, p) => [b[p + 'Top'], b[p + 'Right'], b[p + 'Bottom'], b[p + 'Left']].join(' ');
const files = fs
  .readdirSync(src)
  .filter(
    (f) =>
      /^[^.]+\.\w+\.(light|dark)\.(en|vi)\.json$/.test(f) &&
      !f.startsWith('flow.') &&
      !f.startsWith('wall.') &&
      !f.startsWith('pal-'),
  );
const byRoute = {};
for (const f of files) {
  const [route, vp, mode, lang] = f.replace(/\.json$/, '').split('.');
  (byRoute[route + '.' + vp] ||= {})[mode + '.' + lang] = JSON.parse(
    fs.readFileSync(path.join(src, f), 'utf8'),
  );
}
for (const [rv, variants] of Object.entries(byRoute)) {
  const base = variants['light.en'];
  if (!base) continue;
  let md = `# Số đo prototype v7: ${rv.replace('.', ', khổ ')}\n\nĐo bằng Chrome trên prototype.html. Đây là giá trị computed cuối cùng (đã tính mọi lớp CSS, kể cả lớp !important ở cuối file). Bản local phải ra đúng các số này. Đơn vị px. Vị trí x, y tính từ góc trên trái của trang.\n\nTrang rộng ${base.page.w}, cao ${base.page.h}, khung nhìn ${base.page.vw}.\n`;
  for (const [k, v] of Object.entries(base.keys)) {
    if (!v) {
      md += `\n## ${k}\n\nKhông có ở khổ này.\n`;
      continue;
    }
    const b = v.box;
    md += `\n## ${k}\n\n| x | y | rộng | cao | display | padding (trên phải dưới trái) | viền | bo góc | gap hàng/cột | nền | màu viền | bóng |\n|---|---|---|---|---|---|---|---|---|---|---|---|\n| ${b.x} | ${b.y} | ${b.w} | ${b.h} | ${b.display} | ${four(b, 'padding')} | ${[b.borderTopWidth, b.borderRightWidth, b.borderBottomWidth, b.borderLeftWidth].join(' ')} | ${[b.borderTopLeftRadius, b.borderTopRightRadius, b.borderBottomRightRadius, b.borderBottomLeftRadius].join(' ')} | ${b.rowGap}/${b.columnGap} | ${hex(b.backgroundColor)}${b.bgImage === 'set' ? ' + ảnh nền' : ''} | ${hex(b.borderTopColor)} | ${b.shadow} |\n`;
    if (v.runs.length) {
      md += `\n| Chữ | font | cỡ | đậm | dòng | giãn | hoa/thường | màu sáng | màu tối |\n|---|---|---|---|---|---|---|---|---|\n`;
      const dark = variants['dark.en']?.keys?.[k]?.runs || [];
      v.runs.forEach((r, i) => {
        const d = dark[i] && dark[i].t === r.t ? hex(dark[i].color) : '?';
        md += `| ${r.t.slice(0, 70).replace(/\|/g, '\\|')}${r.svg ? ' (SVG)' : ''} | ${r.ff} | ${r.fs} | ${r.fw}${r.fst === 'italic' ? ' nghiêng' : ''} | ${r.lh} | ${r.ls} | ${r.tt} | ${hex(r.color)} | ${d} |\n`;
      });
    }
  }
  if (variants['light.vi'])
    md += `\n## Chữ tiếng Việt của trang\n\n${variants['light.vi'].text.map((t) => '- ' + t).join('\n')}\n`;
  fs.writeFileSync(path.join(dst, rv + '.md'), md);
}
console.log('Đã viết', Object.keys(byRoute).length, 'file vào', dst);
