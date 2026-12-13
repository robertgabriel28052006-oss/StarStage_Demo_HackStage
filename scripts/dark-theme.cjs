const fs = require("fs");
const path = require("path");
const postcss = require("postcss");

const src = path.join(__dirname, "..", "src");
const files = ["App.css", "RunOfShow.css", "RiderSheet.css", "RiderDocuments.css", "TeamList.css", "ArtistPicker.css", "Guide.css", "Finance.css", "ArtistHome.css"];
const named = { white: "#ffffff", black: "#000000" };
const colorPattern = /#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|\bwhite\b|\bblack\b/g;
const shadowProps = /shadow/;

function parse(token) {
  token = named[token] || token;
  if (token.startsWith("#")) {
    let h = token.slice(1);
    if (h.length <= 4) h = [...h].map((c) => c + c).join("");
    const n = (i) => parseInt(h.slice(i, i + 2), 16);
    return [n(0), n(2), n(4), h.length === 8 ? n(6) / 255 : 1];
  }
  const parts = token.match(/[\d.]+%?/g).map((v, i) => (v.endsWith("%") ? (i < 3 ? (parseFloat(v) * 255) / 100 : parseFloat(v) / 100) : parseFloat(v)));
  return [parts[0], parts[1], parts[2], parts[3] ?? 1];
}
function toHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min, s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
function format([h, s, l], a) {
  const value = `hsl(${Math.round(h)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
  return a < 1 ? `${value} / ${+a.toFixed(3)})` : value + ")";
}
const points = [[0, 0.95], [0.35, 0.84], [0.55, 0.66], [0.7, 0.36], [0.85, 0.17], [1, 0.06]];
function curve(l) {
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1], [x1, y1] = points[i];
    if (l <= x1) return y0 + ((l - x0) / (x1 - x0)) * (y1 - y0);
  }
  return points.at(-1)[1];
}
function dark(token, prop) {
  const [r, g, b, a] = parse(token);
  if (shadowProps.test(prop)) return `rgb(0 0 0 / ${+Math.min(0.6, a * 1.8 + 0.08).toFixed(3)})`;
  const [h, s, l] = toHsl([r, g, b]);
  if (s > 0.45 && l > 0.3 && l < 0.7) return format([h, Math.min(s, 0.7), Math.min(0.72, l + 0.12)], a);
  let next = curve(l);
  if (/^border|^outline-color/.test(prop) || prop === "border") next = Math.min(next, 0.34);
  if (/^background/.test(prop)) next = Math.min(next, 0.42);
  return format([h, l > 0.5 ? Math.min(s, 0.28) : Math.min(s, 0.35), next], a);
}
function scope(selector) {
  return selector.split(",").map((part) => {
    const s = part.trim();
    if (/^(:root|html)\b/.test(s)) return s.replace(/^(:root|html)/, "$1[data-theme=dark]");
    return ":root[data-theme=dark] " + s;
  }).join(",");
}

let out = "/* Generat de scripts/dark-theme.cjs: nu edita manual; ajustările se fac în Theme.css. */\n";
for (const file of files) {
  const root = postcss.parse(fs.readFileSync(path.join(src, file), "utf8"));
  const result = postcss.root();
  root.walkRules((rule) => {
    if (rule.parent.type === "atrule" && /keyframes/.test(rule.parent.name)) return;
    const decls = [];
    rule.walkDecls((decl) => {
      if (decl.parent !== rule || decl.prop.startsWith("--") && !/color|tone|lime|stroke|muted/.test(decl.prop)) return;
      const colorish = /^(color|background|border|outline|box-shadow|text-shadow|fill|stroke|text-decoration-color|caret-color|accent-color)/.test(decl.prop) || decl.prop.startsWith("--");
      colorPattern.lastIndex = 0;
      const hasColor = colorPattern.test(decl.value);
      colorPattern.lastIndex = 0;
      if (!hasColor && !colorish) return;
      decls.push(postcss.decl({ prop: decl.prop, value: decl.value.replace(colorPattern, (t) => dark(t, decl.prop)), important: decl.important }));
    });
    if (!decls.length) return;
    const copy = postcss.rule({ selector: scope(rule.selector) });
    decls.forEach((d) => copy.append(d));
    let target = result;
    if (rule.parent.type === "atrule") {
      const media = postcss.atRule({ name: rule.parent.name, params: rule.parent.params });
      media.append(copy);
      result.append(media);
      return;
    }
    target.append(copy);
  });
  out += `\n/* ${file} */\n` + result.toString() + "\n";
}
fs.writeFileSync(path.join(src, "Dark.css"), out);
console.log("Dark.css generat:", out.length, "caractere");
