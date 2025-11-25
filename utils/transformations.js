const escapeForQuote = (value = '', quote = "'") =>
  value.replace(/\\/g, '\\\\').replace(new RegExp(quote, 'g'), `\\${quote}`);

const applyOverridesToCode = (code = '', overrides = []) => {
  if (!Array.isArray(overrides) || overrides.length === 0) return code;

  const urlOverrides = overrides
    .filter((entry) => entry?.kind === 'url')
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const inputOverrides = overrides
    .filter((entry) => entry?.kind === 'input')
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const usedInputIds = new Set();
  let urlIndex = 0;

  const REGEX = {
    fill: /\.fill\(\s*(['"`])([^'"`]+)\1\s*\)/,
    goto: /page\.goto\((['"`])([^'"`]+)\1/,
    labelName: /name:\s*['"`]([^'"`]+)['"`]/,
    labelGetBy: /getBy[^()]+\(\s*['"`]([^'"`]+)['"`]/,
  };

  const takeInputForLabel = (label = '') => {
    if (label) {
      const exact = inputOverrides.find(
        (entry) => !usedInputIds.has(entry.id) && entry.label === label,
      );
      if (exact) {
        usedInputIds.add(exact.id);
        return exact;
      }
    }
    const fallback = inputOverrides.find((entry) => !usedInputIds.has(entry.id));
    if (fallback) usedInputIds.add(fallback.id);
    return fallback;
  };

  const transformLine = (line) => {
    const gotoMatch = line.match(REGEX.goto);
    if (gotoMatch && urlIndex < urlOverrides.length) {
      const override = urlOverrides[urlIndex++];
      const quote = gotoMatch[1];
      const escaped = escapeForQuote(override.value ?? '', quote);
      return line.replace(REGEX.goto, `page.goto(${quote}${escaped}${quote}`);
    }

    if (REGEX.fill.test(line)) {
      const labelMatch =
        line.match(REGEX.labelName) ?? line.match(REGEX.labelGetBy);
      const label = labelMatch?.[1] ?? '';
      const override = takeInputForLabel(label);
      if (override) {
        const match = line.match(REGEX.fill);
        if (match) {
          const quote = match[1];
          const escaped = escapeForQuote(override.value ?? '', quote);
          return line.replace(REGEX.fill, `.fill(${quote}${escaped}${quote})`);
        }
      }
    }

    return line;
  };

  return code.split('\n').map(transformLine).join('\n');
};

const extractTestBody = (code) => {
  const testMatch = code.match(
    /test\([^,]+,\s*async\s*\(\{[^}]*page[^}]*\}\)\s*=>\s*\{([\s\S]*)\}\s*\)/,
  );
  if (!testMatch) return null;

  return `
import { chromium } from '@playwright/test';

(async () => {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  ${testMatch[1]}

  await page.waitForTimeout(5000);
  await browser.close();
})();
`;
};

const ensureWaitStep = (code = '') => {
  if (code.includes('page.waitForTimeout(5000)')) {
    return code;
  }

  if (code.includes('await browser.close();')) {
    return code.replace(
      'await browser.close();',
      'await page.waitForTimeout(5000);\n  await browser.close();',
    );
  }

  return `${code}\nawait page.waitForTimeout(5000);\n`;
};

module.exports = { applyOverridesToCode, extractTestBody, ensureWaitStep };
