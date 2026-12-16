// Builds the per-row *_HTML variables for Resend templates (trip-pack, trip-departure-tomorrow,
// lifecycle-welcome, lifecycle-after-trip). Resend template variables can only be strings or
// numbers, so a list becomes numbered slots.
// Resend caps each variable value at 2,000 characters, so every row is its own slot
// (DAY_1_HTML … DAY_8_HTML); unused slots fall back to '' and render nothing.
// Keep markup and slot counts in sync with scripts/emails/templates.mjs.

const MONO = "'IBM Plex Mono', Menlo, Consolas, monospace";
const SANS = "Archivo, 'Helvetica Neue', Arial, sans-serif";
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

const itineraryRow = (
  { day, date, text }: TItineraryDay,
  i: number,
): string => {
  const top = i === 0 ? '2px dashed #B9C0AE' : '1px solid #E2E5DC';
  return `<tr><td class="g-navy g-rule" style="width:96px;padding:12px 12px 12px 0;border-top:${top};vertical-align:top;font:600 13px/1.4 ${MONO};letter-spacing:0.04em;color:#1F3A5F">DAY ${escapeHtml(day)}<br><span class="g-muted" style="font-weight:500;color:#4B5563">${escapeHtml(date)}</span></td><td class="g-ink g-rule" style="padding:12px 0;border-top:${top};vertical-align:top;font:400 15px/1.5 ${SANS};color:#1A2230">${escapeHtml(text)}</td></tr>`;
};

const checklistRow = ({ title, body }: TChecklistItem, i: number): string => {
  const top = i === 0 ? 'none' : '1px solid #E2E5DC';
  return `<tr><td class="g-green g-rule" style="width:24px;padding:12px 0;border-top:${top};vertical-align:top;font:700 16px/1.4 ${SANS};color:#1C6247">&#10003;</td><td class="g-rule" style="padding:12px 0;border-top:${top};vertical-align:top"><p class="g-ink" style="margin:0 0 2px;font:600 16px/1.4 ${SANS};color:#1A2230">${escapeHtml(title)}</p><p class="g-muted" style="margin:0;font:400 14px/1.5 ${SANS};color:#4B5563">${escapeHtml(body)}</p></td></tr>`;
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
  toSlots('DAY', days.map(itineraryRow));

/** trip-pack: PACK_n_HTML */
export const packingVariables = (items: TChecklistItem[]) =>
  toSlots('PACK', items.map(checklistRow));

/** trip-departure-tomorrow: CHECK_n_HTML */
export const checklistVariables = (items: TChecklistItem[]) =>
  toSlots('CHECK', items.map(checklistRow));

// ---- Trip lists (pass whatever the departures lookup returns; extra trips are dropped) ----

export type TBoardTrip = {
  name: string;
  /** e.g. "SAT 07 NOV · 6D / 5N" */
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
  /** e.g. "SAT 16 JAN" */
  date: string;
  /** e.g. "₹6,599" */
  price: string;
  url: string;
  imageUrl: string;
  imageAlt: string;
};

const LOW_SEATS = 3;

// Same markup as badge() in scripts/emails/layout.mjs.
const seatsBadge = (seatsLeft: number): string => {
  const low = seatsLeft <= LOW_SEATS;
  const [bg, fg] = low ? ['#FBEBC4', '#7A5200'] : ['#DCEFE6', '#1C6247'];
  const text = low ? `Only ${seatsLeft} left` : `${seatsLeft} seats left`;
  return `<span style="display:inline-block;padding:5px 8px;border-radius:4px;background:${bg};color:${fg};font:600 12px/14px ${MONO};letter-spacing:0.04em;text-transform:uppercase;white-space:nowrap">${text}</span>`;
};

// Same markup as boardRow() in scripts/emails/layout.mjs.
const boardTripRow = (t: TBoardTrip): string => {
  const name = t.url
    ? `<a href="${escapeHtml(t.url)}" style="color:#F2F4EC;text-decoration:none">${escapeHtml(t.name)}</a>`
    : escapeHtml(t.name);
  return (
    `<tr><td colspan="2" style="padding:12px 0 6px;border-top:1px solid #2A3342;font:500 15px/1.35 ${MONO};color:#F2F4EC">${name}</td></tr>` +
    `<tr><td style="padding:0 0 12px;font:500 14px/24px ${MONO};color:#F4D35E">${escapeHtml(t.line)}&#160;&#160;${seatsBadge(t.seatsLeft)}</td><td style="padding:0 0 12px;text-align:right;font:500 15px/24px ${MONO};color:#F4D35E;white-space:nowrap">${escapeHtml(t.price)}</td></tr>`
  );
};

// Same markup as tripCard() in scripts/emails/layout.mjs.
const nextTripRow = (t: TNextTrip): string => {
  const url = escapeHtml(t.url);
  return (
    `<tr><td style="padding:0 0 12px"><table class="g-card g-line" role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;border-collapse:separate;background:#FFFFFF;border:1.5px solid #1A2230;border-radius:6px">` +
    `<tr><td width="140" style="width:140px;padding:8px;vertical-align:top"><a href="${url}"><img src="${escapeHtml(t.imageUrl)}" alt="${escapeHtml(t.imageAlt)}" width="140" height="132" style="display:block;width:140px;height:132px;object-fit:cover;border:0;border-radius:4px"></a></td>` +
    `<td style="padding:12px 16px 12px 8px;vertical-align:top"><p class="g-muted" style="margin:0 0 6px;font:500 12px/1.3 ${MONO};letter-spacing:0.06em;text-transform:uppercase;color:#4B5563">${escapeHtml(t.meta)}</p>` +
    `<p class="g-ink" style="margin:0 0 10px;font:700 17px/1.3 ${SANS};color:#1A2230"><a class="g-ink" href="${url}" style="color:#1A2230;text-decoration:none">${escapeHtml(t.name)}</a></p>` +
    `<p class="g-ink" style="margin:0;font:500 13px/1.5 ${MONO};color:#1A2230">Next departure ${escapeHtml(t.date)}<br><span style="font-weight:600">From ${escapeHtml(t.price)} per person</span></p></td></tr>` +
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
