// Email-safe building blocks for Ghumbo's Resend templates (push design: paper, ink, Route g).
// Tables + inline styles only: no flex, no SVG (Gmail strips it), no external CSS.
// Rules, same as the site: no outlined boxes, sentence case (no caps labels), mono only for
// dates, codes and amounts, red only for urgency or errors, status as a dot and text.

export const C = {
  ink: '#121B26',
  // Links and secondary text that used to be navy are ink now; the key stays for older callers.
  navy: '#121B26',
  red: '#B83A2C',
  paper: '#F5F4F0',
  sunk: '#EFEDE7', // callouts, quiet panels
  // Hairlines. `dash` was the dashed tear line; every rule is a solid hairline now.
  dash: '#DEDBD3',
  rule: '#DEDBD3',
  muted: '#4B5462',
  dark: '#0F1620', // departure board, footer
  darkRule: '#222C39',
  darkDash: '#222C39',
  darkMuted: '#9AA3AE',
  coral: '#E8604E', // the red stop on dark grounds
  white: '#FFFFFF',
  greenFg: '#2F6B4F',
  amberFg: '#8A5A00',
};

// Dark-mode palette. Inline styles always carry the light palette; these only apply through the
// class overrides in darkCss() (prefers-color-scheme: dark, plus Outlook.com's [data-ogsc]/[data-ogsb]).
export const D = {
  ground: '#0F1620', // page and sheet
  card: '#18212D', // cards, callouts
  ink: '#F5F4F0',
  muted: '#9AA3AE',
  rule: '#2A3546', // hairlines, sheet + board outline
  line: '#2A3546',
  navy: '#F5F4F0', // links
  red: '#FF9385',
  green: '#7FC8A4',
  amber: '#E8B84A',
  board: '#0F1620', // departure board + footer
  btn: '#F5F4F0', // primary button turns paper with an ink label
  btnInk: '#121B26',
};

// Text colour -> class hook, so helpers that take a colour stay themable.
const TEXT_CLASS = { [C.ink]: 'g-ink', [C.muted]: 'g-muted', [C.red]: 'g-red', [C.greenFg]: 'g-green', [C.amberFg]: 'g-amber' };
export const tc = (color) => TEXT_CLASS[color] ?? '';

const SANS = "Archivo, 'Helvetica Neue', Arial, sans-serif";
// Condensed headings. Archivo Narrow loads where the client allows web fonts; Arial Narrow and
// then Archivo/Arial keep the same weight elsewhere.
const HEAD = "'Archivo Narrow', 'Arial Narrow', Archivo, 'Helvetica Neue', Arial, sans-serif";
const MONO = "'IBM Plex Mono', Menlo, Consolas, monospace";

export const v = (key) => `{{{${key}}}}`;

const cls = (names) => (names ? ` class="${names}"` : '');

const table = (inner, style = '', className = '') =>
  `<table${cls(className)} role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;${style}">${inner}</table>`;

const row = (inner, pad = '0 0 20px') => `<tr><td style="padding:${pad}">${inner}</td></tr>`;

export const kicker = (text) =>
  row(`<p class="g-muted" style="margin:0;font:600 14px/1.3 ${SANS};color:${C.muted}">${text}</p>`, '0 0 12px');

export const h1 = (text) =>
  row(`<h1 class="g-ink" style="margin:0;font:700 40px/1.04 ${HEAD};letter-spacing:-0.01em;color:${C.ink}">${text}</h1>`);

export const h2 = (text, pad = '8px 0 10px') =>
  row(`<h2 class="g-ink" style="margin:0;font:700 26px/1.1 ${HEAD};color:${C.ink}">${text}</h2>`, pad);

export const p = (text, pad = '0 0 24px') =>
  row(`<p class="g-ink" style="margin:0;font:400 16px/1.55 ${SANS};color:${C.ink}">${text}</p>`, pad);

export const note = (text, pad = '0 0 16px') =>
  row(`<p class="g-muted" style="margin:0;font:400 14px/1.5 ${SANS};color:${C.muted}">${text}</p>`, pad);

// One dark pill per email.
export const button = (href, label, pad = '0 0 16px') =>
  row(
    `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate"><tr><td class="g-btn" bgcolor="${C.ink}" style="background:${C.ink};border-radius:999px;text-align:center"><a class="g-btn-a" href="${href}" style="display:block;padding:15px 28px;font:700 16px/20px ${SANS};color:${C.paper};text-decoration:none;white-space:nowrap">${label}</a></td></tr></table>`,
    pad,
  );

// Status as a dot and text. tone: green (done), amber (in progress), red (needs action), outline (neutral).
const DOT = { green: [C.greenFg, 'g-green'], amber: [C.amberFg, 'g-amber'], red: [C.red, 'g-red'], outline: [C.muted, 'g-muted'] };
export const badge = (text, tone = 'green') => {
  const [color, className] = DOT[tone] ?? DOT.green;
  return `<span class="g-ink" style="white-space:nowrap;font:600 14px/18px ${SANS};color:${C.ink}"><span class="${className}" style="color:${color}">&#9679;</span>&#160;${text}</span>`;
};

// Label / value rows on hairlines. rows: [label, value, { mono }]
export const kv = (rows, labelWidth = 132) =>
  table(
    rows
      .map(([label, value, opts = {}]) => {
        const top = `1px solid ${C.rule}`;
        const valueFont = opts.mono ? `font:500 14px/1.5 ${MONO}` : `font:600 15px/1.45 ${SANS}`;
        return `<tr><td class="g-muted g-rule" style="padding:11px 16px 11px 0;border-top:${top};vertical-align:top;width:${labelWidth}px;font:400 14px/1.5 ${SANS};color:${C.muted}">${label}</td><td class="g-ink g-rule" style="padding:11px 0;border-top:${top};vertical-align:top;text-align:right;color:${C.ink};${valueFont}">${value}</td></tr>`;
      })
      .join(''),
  );

// White card, no outline.
export const card = (inner, pad = '0 0 24px', innerPad = '24px') =>
  row(
    table(`<tr><td style="padding:${innerPad}">${inner}</td></tr>`, `border-collapse:separate;background:${C.white};border-radius:14px`, 'g-card'),
    pad,
  );

export const label = (text) =>
  `<p class="g-muted" style="margin:0 0 6px;font:600 13px/1.3 ${SANS};color:${C.muted}">${text}</p>`;

export const bigMono = (text, size = 26) =>
  `<p class="g-ink" style="margin:0;font:500 ${size}px/1.15 ${MONO};color:${C.ink}">${text}</p>`;

export const smallP = (text, color = C.muted, margin = '8px 0 0') =>
  `<p${cls(tc(color))} style="margin:${margin};font:400 15px/1.5 ${SANS};color:${color}">${text}</p>`;

// Quiet panel. Red ones (warnings) carry a red rule on the left; everything else is plain.
export const callout = (title, body, color = C.ink, pad = '0 0 24px') =>
  row(
    table(
      `<tr><td style="padding:16px 20px">` +
        `<p class="g-ink" style="margin:0 0 4px;font:700 16px/1.4 ${SANS};color:${C.ink}">${title}</p>` +
        `<p class="g-ink" style="margin:0;font:400 15px/1.5 ${SANS};color:${C.ink}">${body}</p></td></tr>`,
      `border-collapse:separate;background:${C.sunk};border-radius:14px${color === C.red ? `;border-left:3px solid ${C.red}` : ''}`,
      color === C.red ? 'g-card g-cl-red' : 'g-card',
    ),
    pad,
  );

// Route stops: open ink rings, the last one a solid red stop.
export const stop = (last) =>
  last
    ? `<span style="display:inline-block;width:12px;height:12px;border-radius:6px;background:${C.red};font-size:0;line-height:0">&#160;</span>`
    : `<span class="g-ring" style="display:inline-block;width:8px;height:8px;border-radius:6px;border:2px solid ${C.ink};font-size:0;line-height:0">&#160;</span>`;

// Steps on a route: [ [kicker, title, body], ... ]
export const steps = (items, pad = '0 0 24px') =>
  row(
    table(
      items
        .map(([k, title, body], i) => {
          const top = i === 0 ? 'none' : `1px solid ${C.rule}`;
          return `<tr><td class="g-rule" style="width:28px;padding:18px 0 14px;border-top:${top};vertical-align:top">${stop(i === items.length - 1)}</td><td class="g-rule" style="padding:14px 0;border-top:${top};vertical-align:top"><p class="g-muted" style="margin:0 0 4px;font:600 13px/1.3 ${SANS};color:${C.muted}">${k}</p><p class="g-ink" style="margin:0 0 4px;font:700 20px/1.2 ${HEAD};color:${C.ink}">${title}</p><p class="g-muted" style="margin:0;font:400 15px/1.5 ${SANS};color:${C.muted}">${body}</p></td></tr>`;
        })
        .join(''),
    ),
    pad,
  );

// Feature list: [ [title, body], ... ]
export const features = (items, pad = '0 0 32px') =>
  row(
    table(
      items
        .map(([title, body], i) => {
          const top = i === 0 ? 'none' : `1px solid ${C.rule}`;
          return `<tr><td class="g-rule" style="width:24px;padding:18px 0 12px;border-top:${top};vertical-align:top">${stop(false)}</td><td class="g-rule" style="padding:12px 0;border-top:${top};vertical-align:top"><p class="g-ink" style="margin:0 0 2px;font:600 16px/1.4 ${SANS};color:${C.ink}">${title}</p><p class="g-muted" style="margin:0;font:400 15px/1.5 ${SANS};color:${C.muted}">${body}</p></td></tr>`;
        })
        .join(''),
    ),
    pad,
  );

// 1–5 rating pills linking to `${base}?score=n`
export const ratingRow = (base) =>
  table(
    `<tr>${[1, 2, 3, 4, 5]
      .map(
        (n) =>
          `<td style="padding:0 4px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate"><tr><td class="g-sunk" bgcolor="${C.sunk}" style="background:${C.sunk};border-radius:999px;text-align:center"><a class="g-ink" href="${base}?score=${n}" style="display:block;padding:13px 0;font:500 20px/22px ${MONO};color:${C.ink};text-decoration:none">${n}</a></td></tr></table></td>`,
      )
      .join('')}</tr>`,
    'margin:0 -4px;width:calc(100% + 8px)',
  ) +
  table(
    `<tr><td class="g-muted" style="padding-top:10px;font:400 13px/1 ${SANS};color:${C.muted}">1 · Not for me</td><td class="g-muted" style="padding-top:10px;text-align:right;font:400 13px/1 ${SANS};color:${C.muted}">5 · Loved it</td></tr>`,
  );

// Full-width photo, rounded, caption underneath (536px = 600 - 2×32 padding)
export const photo = (src, alt, caption, pad = '0 0 24px') =>
  row(
    `<img src="${src}" alt="${alt}" width="536" style="display:block;width:100%;max-width:536px;height:auto;border:0;border-radius:14px">` +
      (caption ? `<p class="g-muted" style="margin:8px 0 0;font:400 13px/1.4 ${SANS};color:${C.muted}">${caption}</p>` : ''),
    pad,
  );

// Trip card with thumbnail left. t: { img, alt, meta, name, url, line, price }
// Must match nextTripRow() in src/utilities/email-blocks.ts.
export const tripCard = (t, pad = '0 0 12px') =>
  row(
    table(
      `<tr><td width="140" style="width:140px;padding:8px;vertical-align:top"><a href="${t.url}"><img src="${t.img}" alt="${t.alt}" width="140" height="132" style="display:block;width:140px;height:132px;object-fit:cover;border:0;border-radius:10px"></a></td>` +
        `<td style="padding:12px 16px 12px 8px;vertical-align:top"><p class="g-muted" style="margin:0 0 6px;font:400 13px/1.3 ${SANS};color:${C.muted}">${t.meta}</p>` +
        `<p class="g-ink" style="margin:0 0 10px;font:700 20px/1.15 ${HEAD};color:${C.ink}"><a class="g-ink" href="${t.url}" style="color:${C.ink};text-decoration:none">${t.name}</a></p>` +
        `<p class="g-ink" style="margin:0;font:500 13px/1.5 ${MONO};color:${C.ink}">${t.line}<br><span style="font-weight:600">${t.price}</span></p></td></tr>`,
      `border-collapse:separate;background:${C.white};border-radius:14px`,
      'g-card',
    ),
    pad,
  );

// One trip on the dark departure board (two <tr>s). t: { name, line, badge, price, url }
// Must match boardTripRow() in src/utilities/email-blocks.ts, which builds the real rows.
export const boardRow = (t) =>
  `<tr><td colspan="2" style="padding:12px 0 4px;border-top:1px solid ${C.darkRule};font:500 15px/1.35 ${SANS};color:${C.paper}">${t.url ? `<a href="${t.url}" style="color:${C.paper};text-decoration:none">${t.name}</a>` : t.name}</td></tr>` +
  `<tr><td style="padding:0 0 12px;font:500 13px/22px ${MONO};color:${C.darkMuted}">${t.line}${t.badge ? `&#160;&#160;${t.badge}` : ''}</td><td style="padding:0 0 12px;text-align:right;font:600 15px/22px ${MONO};color:${C.paper};white-space:nowrap">${t.price}</td></tr>`;

// Seats on the board: shown only at 6 or fewer, as a coral dot and "Only 3 left".
// Must match seatsBadge() in src/utilities/email-blocks.ts.
export const boardSeats = (seatsLeft) =>
  seatsLeft <= 6
    ? `<span style="white-space:nowrap;font:600 13px/16px ${SANS};color:${C.paper}"><span style="color:${C.coral}">&#9679;</span>&#160;Only ${seatsLeft} left</span>`
    : '';

// Dark "departure board". Pass trips: [{ name, line, badge, price, url }], or rowsHtml:
// a string of boardRow()s (or {{{TRIP_n_HTML}}} slots filled at send time).
export const board = ({ title, linkLabel, linkHref, headLeft, headRight, trips, rowsHtml, foot }) => {
  const head = table(
    `<tr><td style="vertical-align:middle"><h2 style="margin:0;font:700 28px/1.05 ${HEAD};color:${C.paper}">${title}</h2></td><td style="vertical-align:middle;text-align:right"><a href="${linkHref}" style="font:600 14px/18px ${SANS};color:${C.paper};text-decoration:underline">${linkLabel}</a></td></tr>`,
  );
  const rows =
    `<tr><td style="padding:18px 0 8px;font:400 13px/1 ${SANS};color:${C.darkMuted}">${headLeft}</td><td style="padding:18px 0 8px;text-align:right;font:400 13px/1 ${SANS};color:${C.darkMuted}">${headRight}</td></tr>` +
    (rowsHtml ?? trips.map(boardRow).join(''));
  const footer = foot
    ? `<p style="margin:6px 0 0;padding-top:14px;border-top:1px solid ${C.darkRule};font:400 13px/1.4 ${SANS};color:${C.darkMuted}">${foot}</p>`
    : '';
  return row(
    table(
      `<tr><td class="g-board" bgcolor="${C.dark}" style="padding:24px 28px;background:${C.dark};border-radius:20px">${head}${table(rows)}${footer}</td></tr>`,
      `border-collapse:separate;background:${C.dark};border-radius:20px`,
    ),
    '0',
  );
};

// The Route g logo (PNG: Gmail strips SVG). Without a URL, a text stand-in for previews.
const wordmark = (logoUrl, color, className = '') =>
  logoUrl
    ? `<img${cls(className)} src="${logoUrl}" width="132" alt="Ghumbo" style="display:block;border:0;width:132px;height:auto">`
    : `<span${cls(tc(color))} style="font:700 28px/1 ${SANS};letter-spacing:-0.5px;color:${color}">ghumbo</span><span style="font:700 28px/1 ${SANS};color:${color === C.paper ? C.coral : C.red}">.</span>`;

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
.g-sunk{background:${D.ground} !important;background-color:${D.ground} !important}
.g-board,.g-foot{background:${D.board} !important;background-color:${D.board} !important}
.g-btn{background:${D.btn} !important;background-color:${D.btn} !important}`;
const DARK_TEXT = `.g-ink{color:${D.ink} !important}
.g-muted{color:${D.muted} !important}
.g-navy{color:${D.navy} !important}
.g-red{color:${D.red} !important}
.g-green{color:${D.green} !important}
.g-amber{color:${D.amber} !important}
.g-btn-a{color:${D.btnInk} !important}
.g-foot p{color:${D.muted} !important}
.g-foot a{color:${D.ink} !important}`;
const DARK_OTHER = `.g-rule{border-color:${D.rule} !important}
.g-line{border-color:${D.line} !important}
.g-ring{border-color:${D.ink} !important}
.g-cl-red{border-left-color:${D.red} !important}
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
    .map((l) => `<p style="margin:0 0 8px;font:400 14px/1.5 ${SANS};color:${C.darkMuted}">${l}</p>`)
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
<link href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;600;700&amp;family=Archivo+Narrow:wght@700&amp;family=IBM+Plex+Mono:wght@500;600&amp;display=swap" rel="stylesheet">
<style>
body{margin:0;padding:0;-webkit-text-size-adjust:100%}
table{border-collapse:collapse}
a{color:${C.ink}}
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
<tr><td align="center" style="padding:16px 12px 24px">
<table role="presentation" class="g-wrap g-bg" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;background:${C.paper};border-collapse:collapse">
<tr><td class="g-pad g-bg g-rule" bgcolor="${C.paper}" style="padding:24px 32px 20px;background:${C.paper};border-bottom:1px solid ${C.rule}"><a href="https://ghumbo.com" style="text-decoration:none">${headerLogo(brand)}</a></td></tr>
<tr><td class="g-pad g-ink" style="padding:32px;font-family:${SANS};color:${C.ink}">
${table(body)}
</td></tr>
<tr><td class="g-pad g-foot" bgcolor="${C.dark}" style="padding:28px 32px 32px;background:${C.dark};border-radius:20px">
<p style="margin:0 0 18px">${wordmark(brand.logoUrlDark, C.paper)}</p>
${footLines}
<p style="margin:12px 0 0;font:600 14px/1.5 ${SANS}">${links}</p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
};
