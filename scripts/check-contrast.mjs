import { readFileSync } from "node:fs";

const stylesheet = readFileSync(new URL("../packages/ui/tokens.css", import.meta.url), "utf8");
const surfaces = ["background", "surface", "surface-raised"];
const primaryStates = ["primary", "primary-hover", "primary-active"];
const dangerStates = ["danger", "danger-hover", "danger-active"];
const ranks = ["bronze", "silver", "gold", "platinum", "diamond"];
const textOnSurfaces = ["text", "text-muted", "link", "success-text", "accent-text", "danger-text"];
const indicatorsOnSurfaces = ["control-border", "focus", "success", ...primaryStates, ...dangerStates];

const textPairs = [
  ...textOnSurfaces.flatMap((role) => surfaces.map((surface) => [role, surface])),
  ...primaryStates.map((state) => ["on-primary", state]),
  ...dangerStates.map((state) => ["on-danger", state]),
  ...ranks.map((rank) => ["on-rank", `rank-${rank}`]),
  ["on-rank-iron", "rank-iron"],
  ["on-accent", "accent"],
  ["on-disabled", "disabled"],
];
const indicatorPairs = indicatorsOnSurfaces.flatMap((role) =>
  surfaces.map((surface) => [role, surface]),
);

function readColors(selector) {
  const block = stylesheet.match(selector)?.[1];
  if (block === undefined) throw new Error(`Missing token block for ${selector}.`);
  return new Map(
    [...block.matchAll(/(--sc-(?:brand|color)-[\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [
      name,
      value.trim(),
    ]),
  );
}

function luminance(tokens, name) {
  const visited = new Set();
  let value = tokens.get(name);
  let alias = value?.match(/^var\((--sc-[\w-]+)\)$/)?.[1];
  while (alias) {
    if (visited.has(alias)) throw new Error(`Circular color token referenced by ${name}.`);
    visited.add(alias);
    value = tokens.get(alias);
    alias = value?.match(/^var\((--sc-[\w-]+)\)$/)?.[1];
  }
  if (!/^#[\da-f]{6}$/i.test(value ?? "")) {
    throw new Error(`Expected a six-digit hex color for ${name}, received ${value ?? "nothing"}.`);
  }
  const [red, green, blue] = value.slice(1).match(/../g).map((hex) => {
    const channel = Number.parseInt(hex, 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function checkPairs(theme, tokens, label, pairs, threshold) {
  let minimum = Infinity;
  for (const [foreground, background] of pairs) {
    const a = luminance(tokens, `--sc-color-${foreground}`);
    const b = luminance(tokens, `--sc-color-${background}`);
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    minimum = Math.min(minimum, ratio);
    if (ratio < threshold) {
      console.error(
        `${theme}: ${foreground} on ${background} is ${ratio.toFixed(2)}:1 (${threshold}:1 required).`,
      );
      process.exitCode = 1;
    }
  }
  console.log(`${theme} ${label}: ${pairs.length} pairs, minimum ${minimum.toFixed(2)}:1.`);
}

const light = readColors(/^:root\s*\{([^}]+)\}/m);
const darkOverrides = readColors(/^:root\[data-theme="dark"\]\s*\{([^}]+)\}/m);
const dark = new Map([...light, ...darkOverrides]);

for (const [theme, tokens] of [["light", light], ["dark", dark]]) {
  checkPairs(theme, tokens, "normal text", textPairs, 4.5);
  checkPairs(theme, tokens, "controls and indicators", indicatorPairs, 3);
}
