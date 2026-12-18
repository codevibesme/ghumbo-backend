// Builds the per-row *_HTML variables for Resend templates (trip-pack, trip-departure-tomorrow,
// lifecycle-welcome, lifecycle-after-trip). Resend template variables can only be strings or
// numbers, so a list becomes numbered slots.
// Resend caps each variable value at 2,000 characters, so every row is its own slot
// (DAY_1_HTML … DAY_8_HTML); unused slots fall back to '' and render nothing.
// Keep markup and slot counts in sync with scripts/emails/templates.mjs.

// Colours and type match scripts/emails/layout.mjs (push reskin).
const MONO = "'IBM Plex Mono', Menlo, Consolas, monospace";
const SANS = "Archivo, 'Helvetica Neue', Arial, sans-serif";
const HEAD =
  "'Archivo Narrow', 'Arial Narrow', Archivo, 'Helvetica Neue', Arial, sans-serif";
const INK = '#121B26';
const MUTED = '#4B5462';
const RULE = '#DEDBD3';
const RED = '#B83A2C';
const PAPER = '#F5F4F0';
const DARK_MUTED = '#9AA3AE';
const DARK_RULE = '#222C39';
const CORAL = '#E8604E';
const MAX_VALUE_LENGTH = 2000;

export const EMAIL_ROW_SLOTS = {
  DAY: 8,
  PACK: 8,
  CHECK: 6,
  TRIP: 4,
  NEXT: 4,
} as const;
type TSlotPrefix = keyof typeof EMAIL_ROW_SLOTS;

const escapeHtml = (s: string): string =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        c
      ] as string,
  );

export type TItineraryDay = { day: string; date: string; text: string };
export type TChecklistItem = { title: string; body: string };

// Same markup as stop() in scripts/emails/layout.mjs: open ink rings, the last one a red stop.
const stop = (last: boolean): string =>
  last
    ? `<span style="display:inline-block;width:12px;height:12px;border-radius:6px;background:${RED};font-size:0;line-height:0">&#160;</span>`
    : `<span class="g-ring" style="display:inline-block;width:8px;height:8px;border-radius:6px;border:2px solid ${INK};font-size:0;line-height:0">&#160;</span>`;

// Same markup as sampleRows.itinerary() in scripts/emails/templates.mjs.
const itineraryRow = (
  { day, date, text }: TItineraryDay,
  i: number,
  all: TItineraryDay[],
): string => {
  const top = i === 0 ? 'none' : `1px solid ${RULE}`;
  return `<tr><td class="g-rule" style="width:24px;padding:16px 0 12px;border-top:${top};vertical-align:top">${stop(i === all.length - 1)}</td><td class="g-ink g-rule" style="width:92px;padding:12px 12px 12px 0;border-top:${top};vertical-align:top;font:500 13px/1.45 ${MONO};color:${INK}">Day ${escapeHtml(day)}<br><span class="g-muted" style="color:${MUTED}">${escapeHtml(date)}</span></td><td class="g-ink g-rule" style="padding:12px 0;border-top:${top};vertical-align:top;font:400 15px/1.5 ${SANS};color:${INK}">${escapeHtml(text)}</td></tr>`;
};

const checklistRow = ({ title, body }: TChecklistItem, i: number): string => {
  const top = i === 0 ? 'none' : `1px solid ${RULE}`;
  return `<tr><td class="g-ink g-rule" style="width:24px;padding:12px 0;border-top:${top};vertical-align:top;font:700 16px/1.4 ${SANS};color:${INK}">&#10003;</td><td class="g-rule" style="padding:12px 0;border-top:${top};vertical-align:top"><p class="g-ink" style="margin:0 0 2px;font:600 16px/1.4 ${SANS};color:${INK}">${escapeHtml(title)}</p><p class="g-muted" style="margin:0;font:400 14px/1.5 ${SANS};color:${MUTED}">${escapeHtml(body)}</p></td></tr>`;
};

const toSlots = (
  prefix: TSlotPrefix,
  rows: string[],
): Record<string, string> => {
  const max = EMAIL_ROW_SLOTS[prefix];
  if (rows.length > max)
    throw new Error(
      `${prefix}: ${rows.length} rows, template has ${max} slots`,
    );
  return Object.fromEntries(
    rows.map((row, i) => {
      if (row.length > MAX_VALUE_LENGTH)
        throw new Error(
          `${prefix}_${i + 1}_HTML is ${row.length} chars (max ${MAX_VALUE_LENGTH})`,
        );
      return [`${prefix}_${i + 1}_HTML`, row];
    }),
  );
};

/** trip-pack: DAY_n_HTML */
export const itineraryVariables = (days: TItineraryDay[]) =>
  toSlots(
    'DAY',
    days.map((d, i) => itineraryRow(d, i, days)),
  );

/** trip-pack: PACK_n_HTML */
export const packingVariables = (items: TChecklistItem[]) =>
  toSlots('PACK', items.map(checklistRow));

/** trip-departure-tomorrow: CHECK_n_HTML */
export const checklistVariables = (items: TChecklistItem[]) =>
  toSlots('CHECK', items.map(checklistRow));

// ---- Trip lists (pass whatever the departures lookup returns; extra trips are dropped) ----

export type TBoardTrip = {
  name: string;
  /** e.g. "Sat 07 Nov · 6D / 5N" */
  line: string;
  seatsLeft: number;
  /** e.g. "₹12,999" */
  price: string;
  url?: string;
};

export type TNextTrip = {
  name: string;
  /** e.g. "3D / 2N · Kolkata" */
  meta: string;
  /** e.g. "Sat 16 Jan" */
  date: string;
  /** e.g. "₹6,599" */
  price: string;
  url: string;
  imageUrl: string;
  imageAlt: string;
};

// Seats show only at 6 or fewer, the same rule as the site.
const FEW_SEATS = 6;

// Same markup as boardSeats() in scripts/emails/layout.mjs.
const seatsBadge = (seatsLeft: number): string =>
  seatsLeft <= FEW_SEATS
    ? `<span style="white-space:nowrap;font:600 13px/16px ${SANS};color:${PAPER}"><span style="color:${CORAL}">&#9679;</span>&#160;Only ${seatsLeft} left</span>`
    : '';

// Same markup as boardRow() in scripts/emails/layout.mjs.
const boardTripRow = (t: TBoardTrip): string => {
  const name = t.url
    ? `<a href="${escapeHtml(t.url)}" style="color:${PAPER};text-decoration:none">${escapeHtml(t.name)}</a>`
    : escapeHtml(t.name);
  const seats = seatsBadge(t.seatsLeft);
  return (
    `<tr><td colspan="2" style="padding:12px 0 4px;border-top:1px solid ${DARK_RULE};font:500 15px/1.35 ${SANS};color:${PAPER}">${name}</td></tr>` +
    `<tr><td style="padding:0 0 12px;font:500 13px/22px ${MONO};color:${DARK_MUTED}">${escapeHtml(t.line)}${seats ? `&#160;&#160;${seats}` : ''}</td><td style="padding:0 0 12px;text-align:right;font:600 15px/22px ${MONO};color:${PAPER};white-space:nowrap">${escapeHtml(t.price)}</td></tr>`
  );
};

// Same markup as tripCard() in scripts/emails/layout.mjs.
const nextTripRow = (t: TNextTrip): string => {
  const url = escapeHtml(t.url);
  return (
    `<tr><td style="padding:0 0 12px"><table class="g-card" role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;border-collapse:separate;background:#FFFFFF;border-radius:14px">` +
    `<tr><td width="140" style="width:140px;padding:8px;vertical-align:top"><a href="${url}"><img src="${escapeHtml(t.imageUrl)}" alt="${escapeHtml(t.imageAlt)}" width="140" height="132" style="display:block;width:140px;height:132px;object-fit:cover;border:0;border-radius:10px"></a></td>` +
    `<td style="padding:12px 16px 12px 8px;vertical-align:top"><p class="g-muted" style="margin:0 0 6px;font:400 13px/1.3 ${SANS};color:${MUTED}">${escapeHtml(t.meta)}</p>` +
    `<p class="g-ink" style="margin:0 0 10px;font:700 20px/1.15 ${HEAD};color:${INK}"><a class="g-ink" href="${url}" style="color:${INK};text-decoration:none">${escapeHtml(t.name)}</a></p>` +
    `<p class="g-ink" style="margin:0;font:500 13px/1.5 ${MONO};color:${INK}">Next departure ${escapeHtml(t.date)}<br><span style="font-weight:600">From ${escapeHtml(t.price)} per person</span></p></td></tr>` +
    `</table></td></tr>`
  );
};

const firstSlots = <T>(
  prefix: 'TRIP' | 'NEXT',
  items: T[],
  render: (item: T) => string,
): Record<string, string> => {
  if (!items.length) throw new Error(`${prefix}: need at least one trip`);
  return toSlots(prefix, items.slice(0, EMAIL_ROW_SLOTS[prefix]).map(render));
};

/** lifecycle-welcome "Leaving soon" board: TRIP_n_HTML (first 4 departures) */
export const departureBoardVariables = (trips: TBoardTrip[]) =>
  firstSlots('TRIP', trips, boardTripRow);

/** lifecycle-after-trip "Where next?": NEXT_n_HTML (first 4 trips) */
export const nextTripVariables = (trips: TNextTrip[]) =>
  firstSlots('NEXT', trips, nextTripRow);
