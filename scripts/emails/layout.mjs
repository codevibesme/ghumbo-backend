// Email-safe building blocks for Ghumbo's Resend templates (Ticket design).
// Tables + inline styles only: no flex, no SVG (Gmail strips it), no external CSS.

export const C = {
  ink: '#1A2230',
  navy: '#1F3A5F',
  red: '#C2362B',
  paper: '#F2F4EC',
  dash: '#B9C0AE',
  muted: '#4B5563',
  rule: '#E2E5DC',
  dark: '#141A24',
  darkRule: '#2A3342',
  darkDash: '#3A4352',
  yellow: '#F4D35E',
  white: '#FFFFFF',
  greenBg: '#DCEFE6',
  greenFg: '#1C6247',
  amberBg: '#FBEBC4',
  amberFg: '#7A5200',
};

// Dark-mode palette. Inline styles always carry the light palette; these only apply through the
// class overrides in darkCss() (prefers-color-scheme: dark, plus Outlook.com's [data-ogsc]/[data-ogsb]).
export const D = {
  ground: '#0F141C', // page
  card: '#1C2431', // 600px sheet, cards
  ink: '#F2F4EC',
  muted: '#B9C0AE',
  rule: '#3A4352', // hairlines, dashes, sheet + board outline
  line: '#6B7588', // card outlines (ink borders in light)
  navy: '#9DBCE6', // navy text and links
  red: '#FF8A7A',
  green: '#7FD3A8',
  amber: '#E8B84A',
  board: '#141A24', // departure board + footer keep their light-mode shade
  btn: '#F4D35E', // primary button: yellow flap with ink label
  btnInk: '#141A24',
};

// Text colour -> class hook, so helpers that take a colour stay themable.
const TEXT_CLASS = { [C.ink]: 'g-ink', [C.muted]: 'g-muted', [C.navy]: 'g-navy', [C.red]: 'g-red', [C.greenFg]: 'g-green' };
export const tc = (color) => TEXT_CLASS[color] ?? '';
const CALLOUT_CLASS = { [C.navy]: 'g-cl-navy', [C.red]: 'g-cl-red', [C.amberFg]: 'g-cl-amber' };

const SANS = "Archivo, 'Helvetica Neue', Arial, sans-serif";
const MONO = "'IBM Plex Mono', Menlo, Consolas, monospace";

export const v = (key) => `{{{${key}}}}`;

const cls = (names) => (names ? ` class="${names}"` : '');

const table = (inner, style = '', className = '') =>
  `<table${cls(className)} role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;${style}">${inner}</table>`;

const row = (inner, pad = '0 0 20px') => `<tr><td style="padding:${pad}">${inner}</td></tr>`;

export const kicker = (text) =>
  row(`<p class="g-red" style="margin:0;font:500 12px/1.2 ${MONO};letter-spacing:0.08em;text-transform:uppercase;color:${C.red}">${text}</p>`);

export const h1 = (text) =>
  row(`<h1 class="g-ink" style="margin:0;font:800 34px/1.1 ${SANS};letter-spacing:-0.02em;color:${C.ink}">${text}</h1>`);

export const h2 = (text, pad = '8px 0 8px') =>
  row(`<h2 class="g-ink" style="margin:0;font:800 22px/1.2 ${SANS};letter-spacing:-0.01em;color:${C.ink}">${text}</h2>`, pad);

export const p = (text, pad = '0 0 24px') =>
  row(`<p class="g-ink" style="margin:0;font:400 16px/1.55 ${SANS};color:${C.ink}">${text}</p>`, pad);

export const note = (text, pad = '0 0 16px') =>
  row(`<p class="g-muted" style="margin:0;font:400 14px/1.5 ${SANS};color:${C.muted}">${text}</p>`, pad);

export const button = (href, label, pad = '0 0 16px') =>
  row(
    table(
      `<tr><td class="g-btn" bgcolor="${C.navy}" style="background:${C.navy};border-radius:6px;text-align:center"><a class="g-btn-a" href="${href}" style="display:block;padding:16px 24px;font:700 16px/20px ${SANS};color:${C.paper};text-decoration:none">${label}</a></td></tr>`,
      'border-collapse:separate',
    ),
    pad,
  );

export const badge = (text, tone = 'green') => {
  const [bg, fg] = tone === 'amber' ? [C.amberBg, C.amberFg] : tone === 'outline' ? [C.white, C.ink] : [C.greenBg, C.greenFg];
  const border = tone === 'outline' ? `border:1.5px solid ${C.ink};` : '';
  return `<span style="display:inline-block;padding:5px 8px;border-radius:4px;background:${bg};color:${fg};${border}font:600 12px/14px ${MONO};letter-spacing:0.04em;text-transform:uppercase;white-space:nowrap">${text}</span>`;
};

// Label / value rows, first row dashed. rows: [label, value, { mono, keepCase }]
// mono values are uppercased unless keepCase (case-sensitive ids like pay_… / rfnd_…).
export const kv = (rows, labelWidth = 132) =>
  table(
    rows
      .map(([label, value, opts = {}], i) => {
        const top = i === 0 ? `2px dashed ${C.dash}` : `1px solid ${C.rule}`;
        const valueFont = opts.mono
          ? `font:600 14px/1.4 ${MONO};letter-spacing:0.02em${opts.keepCase ? '' : ';text-transform:uppercase'}`
          : `font:600 15px/1.4 ${SANS}`;
        return `<tr><td class="g-muted g-rule" style="padding:10px 16px 10px 0;border-top:${top};vertical-align:top;width:${labelWidth}px;font:500 12px/1.65 ${MONO};letter-spacing:0.08em;text-transform:uppercase;color:${C.muted}">${label}</td><td class="g-ink g-rule" style="padding:10px 0;border-top:${top};vertical-align:top;text-align:right;color:${C.ink};${valueFont}">${value}</td></tr>`;
      })
      .join(''),
  );

// White bordered card
export const card = (inner, pad = '0 0 24px', innerPad = '24px') =>
  row(
    table(`<tr><td style="padding:${innerPad}">${inner}</td></tr>`, `border-collapse:separate;background:${C.white};border:1.5px solid ${C.ink};border-radius:6px`, 'g-card g-line'),
    pad,
  );

export const label = (text) =>
  `<p class="g-muted" style="margin:0 0 8px;font:500 12px/1.2 ${MONO};letter-spacing:0.08em;text-transform:uppercase;color:${C.muted}">${text}</p>`;

export const bigMono = (text, size = 26) =>
  `<p class="g-ink" style="margin:0;font:600 ${size}px/1.15 ${MONO};letter-spacing:0.02em;color:${C.ink}">${text}</p>`;

export const smallP = (text, color = C.muted, margin = '8px 0 0') =>
  `<p${cls(tc(color))} style="margin:${margin};font:400 15px/1.5 ${SANS};color:${color}">${text}</p>`;

// Callout with coloured left rule
export const callout = (title, body, color = C.navy, pad = '0 0 24px') =>
  row(
    table(
      `<tr><td style="padding:16px 20px">` +
        `<p class="g-ink" style="margin:0 0 4px;font:700 16px/1.4 ${SANS};color:${C.ink}">${title}</p>` +
        `<p class="g-ink" style="margin:0;font:400 15px/1.5 ${SANS};color:${C.ink}">${body}</p></td></tr>`,
      `border-collapse:separate;background:${C.white};border:1.5px solid ${C.ink};border-left:4px solid ${color};border-radius:6px`,
      ['g-card g-line', CALLOUT_CLASS[color]].filter(Boolean).join(' '),
    ),
    pad,
  );

// Numbered steps: [ [kicker, title, body], ... ]
export const steps = (items, pad = '0 0 24px') =>
  row(
    table(
      items
        .map(([k, title, body], i) => {
          const top = i === 0 ? 'none' : `2px dashed ${C.dash}`;
          return `<tr><td class="g-navy g-rule" style="width:44px;padding:16px 0;border-top:${top};vertical-align:top;font:800 22px/1.15 ${SANS};color:${C.navy}">${String(i + 1).padStart(2, '0')}</td><td class="g-rule" style="padding:16px 0;border-top:${top};vertical-align:top"><p class="g-red" style="margin:0 0 8px;font:500 12px/1.2 ${MONO};letter-spacing:0.08em;text-transform:uppercase;color:${C.red}">${k}</p><p class="g-ink" style="margin:0 0 4px;font:700 16px/1.35 ${SANS};color:${C.ink}">${title}</p><p class="g-muted" style="margin:0;font:400 15px/1.5 ${SANS};color:${C.muted}">${body}</p></td></tr>`;
        })
        .join(''),
    ),
    pad,
  );

// Bulleted feature list: [ [title, body], ... ]
export const features = (items, pad = '0 0 32px') =>
  row(
    table(
      items
        .map(([title, body], i) => {
          const top = i === 0 ? 'none' : `1px solid ${C.rule}`;
          return `<tr><td class="g-red g-rule" style="width:20px;padding:14px 0;border-top:${top};vertical-align:top;font:800 16px/1.4 ${SANS};color:${C.red}">&#8226;</td><td class="g-rule" style="padding:12px 0;border-top:${top};vertical-align:top"><p class="g-ink" style="margin:0 0 2px;font:600 16px/1.4 ${SANS};color:${C.ink}">${title}</p><p class="g-muted" style="margin:0;font:400 15px/1.5 ${SANS};color:${C.muted}">${body}</p></td></tr>`;
        })
        .join(''),
    ),
    pad,
  );

// 1–5 rating buttons linking to `${base}?score=n`
export const ratingRow = (base) =>
  table(
    `<tr>${[1, 2, 3, 4, 5]
      .map(
        (n) =>
          `<td style="padding:0 4px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate"><tr><td class="g-card g-line" bgcolor="${C.white}" style="background:${C.white};border:1.5px solid ${C.ink};border-radius:6px;text-align:center"><a class="g-navy" href="${base}?score=${n}" style="display:block;padding:13px 0;font:600 20px/22px ${MONO};color:${C.navy};text-decoration:none">${n}</a></td></tr></table></td>`,
      )
      .join('')}</tr>`,
    'margin:0 -4px;width:calc(100% + 8px)',
  ) +
  table(
    `<tr><td class="g-muted" style="padding-top:10px;font:500 12px/1 ${MONO};letter-spacing:0.04em;color:${C.muted}">1 · NOT FOR ME</td><td class="g-muted" style="padding-top:10px;text-align:right;font:500 12px/1 ${MONO};letter-spacing:0.04em;color:${C.muted}">5 · LOVED IT</td></tr>`,
  );

// Full-width photo in a white frame (536px = 600 - 2×32 padding)
export const photo = (src, alt, caption, pad = '0 0 24px') =>
  row(
    table(
      `<tr><td style="padding:8px 8px 0"><img src="${src}" alt="${alt}" width="518" style="display:block;width:100%;max-width:518px;height:auto;border:0;border-radius:4px"></td></tr>` +
        (caption
          ? `<tr><td class="g-ink" style="padding:10px 12px 12px;font:500 12px/1.3 ${MONO};letter-spacing:0.08em;text-transform:uppercase;color:${C.ink}">${caption}</td></tr>`
          : '<tr><td style="height:8px;line-height:8px;font-size:0">&#160;</td></tr>'),
      `border-collapse:separate;background:${C.white};border:1.5px solid ${C.ink};border-radius:6px`,
      'g-card g-line',
    ),
    pad,
  );

// Trip card with thumbnail left. t: { img, alt, meta, name, url, line, price }
export const tripCard = (t, pad = '0 0 12px') =>
  row(
    table(
      `<tr><td width="140" style="width:140px;padding:8px;vertical-align:top"><a href="${t.url}"><img src="${t.img}" alt="${t.alt}" width="140" height="132" style="display:block;width:140px;height:132px;object-fit:cover;border:0;border-radius:4px"></a></td>` +
        `<td style="padding:12px 16px 12px 8px;vertical-align:top"><p class="g-muted" style="margin:0 0 6px;font:500 12px/1.3 ${MONO};letter-spacing:0.06em;text-transform:uppercase;color:${C.muted}">${t.meta}</p>` +
        `<p class="g-ink" style="margin:0 0 10px;font:700 17px/1.3 ${SANS};color:${C.ink}"><a class="g-ink" href="${t.url}" style="color:${C.ink};text-decoration:none">${t.name}</a></p>` +
        `<p class="g-ink" style="margin:0;font:500 13px/1.5 ${MONO};color:${C.ink}">${t.line}<br><span style="font-weight:600">${t.price}</span></p></td></tr>`,
      `border-collapse:separate;background:${C.white};border:1.5px solid ${C.ink};border-radius:6px`,
      'g-card g-line',
    ),
    pad,
  );

// One trip on the dark departure board (two <tr>s). t: { name, line, badge, price, url }
// Must match boardTripRow() in src/utilities/email-blocks.ts, which builds the real rows.
export const boardRow = (t) =>
  `<tr><td colspan="2" style="padding:12px 0 6px;border-top:1px solid ${C.darkRule};font:500 15px/1.35 ${MONO};color:${C.paper}">${t.url ? `<a href="${t.url}" style="color:${C.paper};text-decoration:none">${t.name}</a>` : t.name}</td></tr>` +
  `<tr><td style="padding:0 0 12px;font:500 14px/24px ${MONO};color:${C.yellow}">${t.line}${t.badge ? `&#160;&#160;${t.badge}` : ''}</td><td style="padding:0 0 12px;text-align:right;font:500 15px/24px ${MONO};color:${C.yellow};white-space:nowrap">${t.price}</td></tr>`;

// Dark "departure board". Pass trips: [{ name, line, badge, price, url }], or rowsHtml:
// a string of boardRow()s (or {{{TRIP_n_HTML}}} slots filled at send time).
export const board = ({ title, linkLabel, linkHref, headLeft, headRight, trips, rowsHtml, foot }) => {
  const head = table(
    `<tr><td style="vertical-align:middle"><h2 style="margin:0;font:800 22px/1.1 ${SANS};color:${C.paper}">${title}</h2></td><td style="vertical-align:middle;text-align:right"><a href="${linkHref}" style="font:600 13px/16px ${MONO};letter-spacing:0.06em;text-transform:uppercase;color:${C.yellow};text-decoration:underline">${linkLabel}</a></td></tr>`,
  );
  const rows =
    `<tr><td style="padding:16px 0 10px;font:500 12px/1 ${MONO};letter-spacing:0.08em;color:${C.dash}">${headLeft}</td><td style="padding:16px 0 10px;text-align:right;font:500 12px/1 ${MONO};letter-spacing:0.08em;color:${C.dash}">${headRight}</td></tr>` +
    (rowsHtml ?? trips.map(boardRow).join(''));
  const footer = foot
    ? `<p style="margin:6px 0 0;padding-top:14px;border-top:1px solid ${C.darkRule};font:500 12px/1.4 ${MONO};letter-spacing:0.04em;color:${C.dash}">${foot}</p>`
    : '';
  return row(
    table(
      `<tr><td class="g-board" bgcolor="${C.dark}" style="padding:22px 24px;background:${C.dark};border-radius:6px">${head}${table(rows)}${footer}</td></tr>`,
      `border-collapse:separate;background:${C.dark};border-radius:6px`,
    ),
    '0',
  );
};

const wordmark = (logoUrl, color, className = '') =>
  logoUrl
    ? `<img${cls(className)} src="${logoUrl}" width="150" alt="Ghumbo" style="display:block;border:0;width:150px;height:auto">`
    : `<span${cls(tc(color))} style="font:800 30px/1 ${SANS};letter-spacing:-1px;color:${color}">ghumbo</span><span class="g-red" style="font:800 30px/1 ${SANS};color:${C.red}">.</span>`;

// Header logo: the ink logo is the inline default (clients that strip <style> always get it). The
// light-on-dark logo is hidden inline and in an mso conditional, and only shown by the dark rules.
const headerLogo = (brand) =>
  brand.logoUrl && brand.logoUrlDark
    ? wordmark(brand.logoUrl, C.ink, 'g-logo-light') +
      `<!--[if !mso]><!--><div class="g-logo-dark" style="display:none;mso-hide:all;max-height:0;overflow:hidden">${wordmark(brand.logoUrlDark, C.paper)}</div><!--<![endif]-->`
    : wordmark(brand.logoUrl, C.ink);

// Dark-mode overrides. Each group is emitted under prefers-color-scheme (Apple Mail, iOS Mail,
// Outlook for Mac/iOS, …) and under Outlook.com's [data-ogsc] (text) / [data-ogsb] (background) markers.
const DARK_BG = `.g-bg{background:${D.ground} !important;background-color:${D.ground} !important}
.g-card{background:${D.card} !important;background-color:${D.card} !important}
.g-board,.g-foot{background:${D.board} !important;background-color:${D.board} !important}
.g-btn{background:${D.btn} !important;background-color:${D.btn} !important}`;
const DARK_TEXT = `.g-ink{color:${D.ink} !important}
.g-muted{color:${D.muted} !important}
.g-navy{color:${D.navy} !important}
.g-red{color:${D.red} !important}
.g-green{color:${D.green} !important}
.g-btn-a{color:${D.btnInk} !important}
.g-foot,.g-foot p,.g-foot a{color:${D.ink} !important}`;
const DARK_OTHER = `.g-rule{border-color:${D.rule} !important}
.g-line{border-color:${D.line} !important}
.g-cl-navy{border-left-color:${D.navy} !important}
.g-cl-red{border-left-color:${D.red} !important}
.g-cl-amber{border-left-color:${D.amber} !important}
.g-wrap{border:1px solid ${D.rule} !important}
.g-board{border:1px solid ${D.rule} !important}
.g-logo-light{display:none !important}
.g-logo-dark{display:block !important;max-height:none !important;overflow:visible !important}`;
const scope = (prefix, css) => css.replace(/(^|,)\./gm, `$1${prefix} .`);
const darkCss = () =>
  `:root{color-scheme:light dark;supported-color-schemes:light dark}
@media (prefers-color-scheme: dark){
${DARK_BG}
${DARK_TEXT}
${DARK_OTHER}
}`;
const outlookCss = () => `${scope('[data-ogsb]', DARK_BG)}
${scope('[data-ogsc]', DARK_TEXT)}
${scope('[data-ogsc]', DARK_OTHER)}`;

/**
 * Wraps a body (a string of <tr> rows) in the Ghumbo shell.
 * footer: { reason: string, lines?: string[], unsubscribe?: boolean }
 */
export const layout = ({ title, preheader, body, footer, brand }) => {
  const links = [
    `<a href="https://ghumbo.com/help" style="color:${C.paper};text-decoration:underline">Help</a>`,
    `<a href="https://ghumbo.com/privacy" style="color:${C.paper};text-decoration:underline">Privacy</a>`,
    footer.unsubscribe ? `<a href="${v('UNSUBSCRIBE_LINK')}" style="color:${C.paper};text-decoration:underline">Unsubscribe</a>` : '',
  ]
    .filter(Boolean)
    .join('&#160;&#160;&#160;&#160;');

  const footLines = [
    footer.reason,
    ...(footer.lines ?? []),
    `Replies go to <a href="mailto:${brand.supportEmail}" style="color:${C.paper}">${brand.supportEmail}</a>.`,
    `Ghumbo · ${brand.address}${footer.gstin && brand.gstin ? ` · GSTIN ${brand.gstin}` : ''}`,
  ]
    .map((l) => `<p style="margin:0 0 8px;font:400 14px/1.5 ${SANS};color:${C.paper}">${l}</p>`)
    .join('');

  return `<!doctype html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>${title}</title>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;600;700;800&amp;family=IBM+Plex+Mono:wght@500;600&amp;display=swap" rel="stylesheet">
<style>
body{margin:0;padding:0;-webkit-text-size-adjust:100%}
table{border-collapse:collapse}
a{color:${C.navy}}
.g-foot a{color:${C.paper} !important}
a[x-apple-data-detectors]{color:inherit !important;text-decoration:none !important;font:inherit !important}
@media (max-width:620px){.g-wrap{width:100% !important}.g-pad{padding-left:20px !important;padding-right:20px !important}}
</style>
<style>
${darkCss()}
</style>
<style>
${outlookCss()}
</style>
</head>
<body class="g-bg" style="margin:0;padding:0;background:${C.paper}">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all">${preheader}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table class="g-bg" role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.paper}" style="background:${C.paper}">
<tr><td align="center" style="padding:24px 12px">
<table role="presentation" class="g-wrap g-card" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;background:${C.white};border-collapse:collapse">
<tr><td class="g-pad g-bg g-rule" bgcolor="${C.paper}" style="padding:24px 32px;background:${C.paper};border-bottom:2px dashed ${C.dash}"><a href="https://ghumbo.com" style="text-decoration:none">${headerLogo(brand)}</a></td></tr>
<tr><td class="g-pad g-ink" style="padding:32px;font-family:${SANS};color:${C.ink}">
${table(body)}
</td></tr>
<tr><td class="g-pad g-foot" bgcolor="${C.dark}" style="padding:28px 32px 32px;background:${C.dark}">
<p style="margin:0 0 14px;padding-bottom:14px;border-bottom:2px dashed ${C.darkDash}">${wordmark(brand.logoUrlDark, C.paper)}</p>
${footLines}
<p style="margin:12px 0 0;font:600 13px/1.5 ${MONO};letter-spacing:0.04em">${links}</p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
};
