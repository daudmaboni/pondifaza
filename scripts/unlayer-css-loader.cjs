/**
 * Turbopack CSS loader that removes cascade layers (`@layer`) from Tailwind's
 * output so phones from before 2022 (Chrome < 99, iOS < 15.4) still get the
 * styles. Those browsers drop every rule inside an `@layer` block, which
 * leaves the page unstyled.
 *
 * Tailwind writes its layers in priority order (properties, theme, base,
 * components, utilities) and our own unlayered CSS comes after them, so
 * unwrapping the blocks in place keeps the same cascade. A screenshot diff
 * on modern Chrome confirmed the pages render identically.
 */
function unlayer(css) {
  let out = "";
  let i = 0;
  const stack = []; // true = this "{" belongs to an unwrapped @layer block
  while (i < css.length) {
    const ch = css[i];
    if (ch === '"' || ch === "'") {
      const end = findStringEnd(css, i);
      out += css.slice(i, end);
      i = end;
      continue;
    }
    if (ch === "/" && css[i + 1] === "*") {
      const end = css.indexOf("*/", i + 2);
      i = end === -1 ? css.length : end + 2;
      continue;
    }
    if (ch === "@" && css.startsWith("@layer", i) && /[\s{;]/.test(css[i + 6] || "")) {
      let j = i + 6;
      while (j < css.length && css[j] !== "{" && css[j] !== ";") j++;
      if (css[j] === ";") { i = j + 1; continue; } // `@layer a, b;` order statement
      stack.push(true);
      i = j + 1;
      continue;
    }
    if (ch === "{") { stack.push(false); out += ch; i++; continue; }
    if (ch === "}") {
      const unwrapped = stack.pop();
      if (!unwrapped) out += ch;
      i++;
      continue;
    }
    out += ch;
    i++;
  }
  return out;
}

function findStringEnd(css, start) {
  const q = css[start];
  let i = start + 1;
  while (i < css.length && css[i] !== q) i += css[i] === "\\" ? 2 : 1;
  return i + 1;
}

module.exports = function unlayerCssLoader(source) {
  return unlayer(String(source));
};
module.exports.unlayer = unlayer;
