// Ghumbo Resend templates, ported from the Ticket canvas (journey emails 1–11, plus the Transactions row
// of the event-based notifications page), restyled in the push reskin (canvas page `reskin`).
// Each variable: { sample, fallback? }. No fallback = required at send time.
// *_n_HTML variables each take one pre-built <tr> row; src/utilities/email-blocks.ts builds and escapes them.

import {
  C, v, kicker, h1, h2, p, note, button, badge, kv, card, label, bigMono, smallP,
  callout, steps, features, ratingRow, board, boardRow, boardSeats, photo, tripCard, stop,
} from './layout.mjs';

// Replies go to support. Same env as the footer line (sync.mjs); `node --env-file=.env` loads it for emails:sync.
const REPLY_TO = process.env.GHUMBO_SUPPORT_EMAIL?.trim() || 'support@ghumbo.com';
export const SENDERS = {
  security: 'Ghumbo <security@mail.ghumbo.com>',
  trips: 'Ghumbo <trips@mail.ghumbo.com>',
  billing: 'Ghumbo Billing <billing@mail.ghumbo.com>',
  hello: 'Ghumbo <hello@updates.ghumbo.com>',
};

// ---- helpers used for previews (production rows come from src/utilities/email-blocks.ts)
const MONO = "'IBM Plex Mono', Menlo, Consolas, monospace";
const SANS = "Archivo, 'Helvetica Neue', Arial, sans-serif";
const HEAD = "'Archivo Narrow', 'Arial Narrow', Archivo, 'Helvetica Neue', Arial, sans-serif";
export const sampleRows = {
  itinerary: (days) =>
    days
      .map(([day, date, text], i) => {
        const top = i === 0 ? 'none' : `1px solid ${C.rule}`;
        return `<tr><td class="g-rule" style="width:24px;padding:16px 0 12px;border-top:${top};vertical-align:top">${stop(i === days.length - 1)}</td><td class="g-ink g-rule" style="width:92px;padding:12px 12px 12px 0;border-top:${top};vertical-align:top;font:500 13px/1.45 ${MONO};color:${C.ink}">Day ${day}<br><span class="g-muted" style="color:${C.muted}">${date}</span></td><td class="g-ink g-rule" style="padding:12px 0;border-top:${top};vertical-align:top;font:400 15px/1.5 ${SANS};color:${C.ink}">${text}</td></tr>`;
      }),
  checklist: (items) =>
    items
      .map(([title, body], i) => {
        const top = i === 0 ? 'none' : `1px solid ${C.rule}`;
        return `<tr><td class="g-ink g-rule" style="width:24px;padding:12px 0;border-top:${top};vertical-align:top;font:700 16px/1.4 ${SANS};color:${C.ink}">&#10003;</td><td class="g-rule" style="padding:12px 0;border-top:${top};vertical-align:top"><p class="g-ink" style="margin:0 0 2px;font:600 16px/1.4 ${SANS};color:${C.ink}">${title}</p><p class="g-muted" style="margin:0;font:400 14px/1.5 ${SANS};color:${C.muted}">${body}</p></td></tr>`;
      }),
};

// One variable per row (Resend caps a value at 2,000 chars, and template variables can only be
// strings or numbers, so lists become numbered slots). Must match EMAIL_ROW_SLOTS in src/utilities/email-blocks.ts.
const ROW_SLOTS = { DAY: 8, PACK: 8, CHECK: 6, TRIP: 4, NEXT: 4 };
const slotKeys = (prefix) => Array.from({ length: ROW_SLOTS[prefix] }, (_, i) => v(`${prefix}_${i + 1}_HTML`)).join('');
const rowVars = (prefix, sampleRowList) =>
  Object.fromEntries(
    Array.from({ length: ROW_SLOTS[prefix] }, (_, i) => [`${prefix}_${i + 1}_HTML`, { sample: sampleRowList[i] ?? '', fallback: '' }]),
  );
const rowSlots = (prefix, pad) =>
  `<tr><td style="padding:0 0 ${pad}"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse">${Array.from({ length: ROW_SLOTS[prefix] }, (_, i) => v(`${prefix}_${i + 1}_HTML`)).join('')}</table></td></tr>`;


// The pass: a white card with a station route across the top (from ○──● to), then the details.
const route = (from, to) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse"><tr>` +
  `<td class="g-ink" style="white-space:nowrap;padding-right:10px;font:700 22px/1.1 ${HEAD};color:${C.ink}">${from}</td>` +
  `<td width="12" style="width:12px;vertical-align:middle">${stop(false)}</td>` +
  `<td width="100%" style="width:100%;vertical-align:middle"><div class="g-ring" style="height:0;border-top:2px solid ${C.ink};font-size:0;line-height:0">&#160;</div></td>` +
  `<td width="12" style="width:12px;vertical-align:middle">${stop(true)}</td>` +
  `<td class="g-ink" style="white-space:nowrap;padding-left:10px;text-align:right;font:700 22px/1.1 ${HEAD};color:${C.ink}">${to}</td>` +
  `</tr></table>`;

const ticket = (headLeft, headRight, inner, pad = '0 0 32px') =>
  `<tr><td style="padding:${pad}"><table class="g-card" role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:separate;background:${C.white};border-radius:14px">` +
  `<tr><td style="padding:20px 24px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse"><tr><td class="g-muted" style="font:600 13px/1.2 ${SANS};color:${C.muted}">${headLeft}</td><td class="g-ink" style="text-align:right;font:500 13px/1.2 ${MONO};color:${C.ink}">${headRight}</td></tr></table></td></tr>` +
  `<tr><td style="padding:16px 24px 24px">${inner}</td></tr></table></td></tr>`;

// Big amount (or time) with a status badge, then a gap before the kv rows.
const amountHead = (labelText, value, badgeHtml) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse"><tr><td style="vertical-align:top">${label(labelText)}${bigMono(value, 30)}</td><td style="vertical-align:top;text-align:right">${badgeHtml}</td></tr></table>` +
  `<div style="height:20px;line-height:20px">&#160;</div>`;

// Money lines: [label, amount, isTotal]. Hairlines, total row ruled in ink.
const sums = (rows, pad = '0 0 24px') =>
  `<tr><td style="padding:${pad}"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse">${rows
    .map(([l, val, total]) => {
      const top = total ? `1.5px solid ${C.ink}` : `1px solid ${C.rule}`;
      const edge = total ? 'g-line' : 'g-rule';
      return `<tr><td class="g-ink ${edge}" style="padding:10px 16px 10px 0;border-top:${top};font:${total ? 700 : 400} ${total ? 16 : 15}px/1.5 ${SANS};color:${C.ink}">${l}</td><td class="g-ink ${edge}" style="padding:10px 0;border-top:${top};text-align:right;white-space:nowrap;font:${total ? 600 : 500} ${total ? 16 : 15}px/1.5 ${MONO};color:${C.ink}">${val}</td></tr>`;
    })
    .join('')}</table></td></tr>`;

// The cancellation schedule (same tiers as src/utilities/calculate-refund-amount.ts).
const cancellationPolicy = () =>
  h2('Cancellation policy') +
  sums([
    ['30+ days before departure', '90% back'],
    ['15–29 days', '50% back'],
    ['7–14 days', '25% back'],
    ['Under 7 days or no-show', 'No refund'],
  ], '0 0 12px') +
  note('If we cancel a departure, you choose a full refund or a free move to another date.', '0 0 24px');

const SAMPLE_TRIPS = [
  { NAME: 'Darjeeling, Kalimpong &amp; Mirik Hill Circuit', DATE: 'Sat 07 Nov · 6D / 5N', SEATS: 11, PRICE: '₹12,999' },
  { NAME: 'Darjeeling: Queen of the Hills', DATE: 'Fri 13 Nov · 4D / 3N', SEATS: 14, PRICE: '₹7,799' },
  { NAME: 'Kolkata: City of Joy Heritage Trail', DATE: 'Sat 14 Nov · 3D / 2N', SEATS: 3, PRICE: '₹5,499' },
];
const NEXT_TRIPS = [
  { NAME: 'Sundarbans: Mangrove &amp; Tiger Safari', META: '3D / 2N · Kolkata', DATE: 'Sat 16 Jan', PRICE: '₹6,599', URL: 'https://ghumbo.com/sundarbans', IMAGE_URL: 'https://placehold.co/280x264/121B26/F5F4F0/png?text=Sundarbans', IMAGE_ALT: 'Royal Bengal tiger in the Sundarbans' },
  { NAME: 'Dooars Wildlife: Gorumara &amp; Jaldapara', META: '4D / 3N · NJP / Bagdogra', DATE: 'Fri 22 Jan', PRICE: '₹11,499', URL: 'https://ghumbo.com/dooars', IMAGE_URL: 'https://placehold.co/280x264/121B26/F5F4F0/png?text=Dooars', IMAGE_ALT: 'Elephant safari in Jaldapara, Dooars' },
  { NAME: 'Sandakphu: Singalila Ridge Trek', META: '6D / 5N · NJP / Bagdogra', DATE: 'Fri 12 Mar', PRICE: '₹12,999', URL: 'https://ghumbo.com/sandakphu', IMAGE_URL: 'https://placehold.co/280x264/121B26/F5F4F0/png?text=Sandakphu', IMAGE_ALT: 'Kanchenjunga from Sandakphu' },
];

const user = { USER_NAME: { sample: 'Riya', fallback: 'there' } };
const unsub = { UNSUBSCRIBE_LINK: { sample: 'https://ghumbo.com/unsubscribe?t=sample' } };

export const templates = [
  // 10b · verify:auth codes (event-based notifications). Same variables for both.
  ...[
    {
      alias: 'auth-verify-sign-in',
      name: 'Auth · Verify code · sign-in',
      subject: `${v('CODE')} is your Ghumbo sign-in code`,
      preheader: `Expires at ${v('EXPIRES_AT')}. Never share it with anyone.`,
      reason: `You're getting this because someone asked to sign in to Ghumbo with ${v('ACCOUNT_EMAIL')}.`,
      kick: 'Sign-in code',
      title: `Here’s your code, ${v('USER_NAME')}`,
      intro: 'Type this on the Ghumbo sign-in screen. It works once and expires in 5 minutes.',
      warnTitle: 'Not you?',
      warn: 'Someone typed your email on Ghumbo. Ignore this and nothing happens: nobody gets in without this code. Ghumbo will never call or message you asking for it.',
    },
    {
      alias: 'auth-verify-sign-up',
      name: 'Auth · Verify code · sign-up',
      subject: `${v('CODE')} is your code to finish signing up`,
      preheader: 'One code and your Ghumbo account is ready.',
      reason: `You're getting this because someone started a Ghumbo account with ${v('ACCOUNT_EMAIL')}.`,
      kick: 'Confirm your email',
      title: `One code and you’re in, ${v('USER_NAME')}`,
      intro: 'Type this on Ghumbo to finish creating your account. It works once and expires in 5 minutes.',
      warnTitle: 'Didn’t sign up?',
      warn: 'Ignore this email. No account gets created without this code. Ghumbo will never call or message you asking for it.',
    },
  ].map((t) => ({
    alias: t.alias,
    name: t.name,
    from: SENDERS.security,
    subject: t.subject,
    preheader: t.preheader,
    variables: {
      USER_NAME: { sample: 'Riya' },
      CODE: { sample: '482 913' },
      EXPIRES_AT: { sample: '14:21 IST' },
      REQUESTED_AT: { sample: 'Sun 29 Nov · 14:16 IST' },
      DEVICE: { sample: 'Chrome on Android', fallback: 'Not available' },
      LOCATION: { sample: 'Kolkata, West Bengal, India', fallback: 'Not available' },
      ACCOUNT_EMAIL: { sample: 'riya.sen@example.com' },
    },
    footer: { reason: t.reason, lines: ["Security emails can't be turned off."] },
    body: () =>
      kicker(t.kick) +
      h1(t.title) +
      p(t.intro) +
      card(
        `<div style="text-align:center">${label('Your 6-digit code')}<p class="g-ink" style="margin:4px 0 16px;font:500 44px/1 ${MONO};letter-spacing:0.14em;color:${C.ink}">${v('CODE')}</p><p class="g-muted g-rule" style="margin:0;padding-top:12px;border-top:1px solid ${C.rule};font:400 14px/1.4 ${SANS};color:${C.muted}">Expires <span style="font-family:${MONO}">${v('EXPIRES_AT')}</span> · single use</p></div>`,
      ) +
      `<tr><td style="padding:0 0 24px">${kv([
        ['Requested', v('REQUESTED_AT'), { mono: true }],
        ['Device', v('DEVICE')],
        ['Near', v('LOCATION')],
      ])}</td></tr>` +
      callout(t.warnTitle, t.warn, C.red, '0'),
  })),

  // security:new-sign-in (security@). A device this account hasn't used before.
  {
    alias: 'security-new-sign-in',
    name: 'Security · New sign-in',
    from: SENDERS.security,
    subject: 'New sign-in to your Ghumbo account',
    preheader: `${v('SIGNED_IN_AT')} on ${v('DEVICE')}. Was this you?`,
    variables: {
      USER_NAME: { sample: 'Riya', fallback: 'there' },
      SIGNED_IN_AT: { sample: 'Sun 29 Nov · 14:18 IST' },
      DEVICE: { sample: 'Chrome on Android', fallback: 'a new device' },
      LOCATION: { sample: 'Kolkata, West Bengal, India', fallback: 'Not available' },
    },
    footer: {
      reason: "You're getting this because your Ghumbo account was signed in on a new device.",
      lines: ["Security emails can't be turned off."],
    },
    body: () =>
      kicker('New sign-in') +
      h1(`New sign-in, ${v('USER_NAME')}`) +
      p('Your Ghumbo account was just signed in on a device we haven’t seen before. If that was you, you’re all set. Nothing to do.') +
      `<tr><td style="padding:0 0 24px">${kv([
        ['When', v('SIGNED_IN_AT'), { mono: true }],
        ['Device', v('DEVICE')],
        ['Near', v('LOCATION')],
      ], 150)}</td></tr>` +
      callout(
        'Wasn’t you?',
        'Reply to this email and we’ll sign out every device on your account straight away. Nobody can sign in without a code sent to you, and Ghumbo will never ask for it.',
        C.red,
        '0',
      ),
  },

  // 1 · Welcome
  {
    alias: 'lifecycle-welcome',
    name: 'Lifecycle · 1 Welcome',
    from: SENDERS.hello,
    subject: `Welcome aboard, ${v('USER_NAME')}`,
    preheader: 'Your Ghumbo account is ready. No password to remember.',
    variables: {
      ...user,
      ACCOUNT_EMAIL: { sample: 'riya.sen@example.com' },
      ...rowVars('TRIP', SAMPLE_TRIPS.map((t) => boardRow({ name: t.NAME, line: t.DATE, badge: boardSeats(t.SEATS), price: t.PRICE }))),
      ...unsub,
    },
    footer: { reason: "You're getting this because you created a Ghumbo account.", unsubscribe: true },
    body: () =>
      kicker('Account created') +
      h1(`Welcome aboard, ${v('USER_NAME')}`) +
      p('Your Ghumbo account is ready. There’s no password to remember: each time you sign in, we email a 6-digit code to this address, or text one to your mobile.', '0 0 20px') +
      `<tr><td style="padding:0 0 24px">${kv([
        ['Account', v('ACCOUNT_EMAIL')],
        ['Email', badge('Verified')],
      ])}</td></tr>` +
      button('https://ghumbo.com/my-trips', 'Go to My trips →') +
      note('Didn’t create this account? Reply to this email and we’ll close it.', '0 0 40px') +
      h2('What your account does') +
      features([
        ['Track every booking', 'Your seats, payment, pickup point and countdown to the trip, all in My trips.'],
        ['Save trips for later', 'Keep a departure on your list now and decide after payday.'],
        ['Skip the retyping', 'Save your travellers once and tick them at checkout next time.'],
      ]) +
      board({
        title: 'Leaving soon',
        linkLabel: 'All trips',
        linkHref: 'https://ghumbo.com/trips',
        headLeft: 'Trip · departure',
        headRight: 'Per person',
        rowsHtml: slotKeys('TRIP'),
        foot: 'Twin sharing · taxes included',
      }),
  },

  // 4 · Seat confirmed (booking:confirmed, trips@). The receipt goes separately from billing@.
  {
    alias: 'trip-seat-confirmed',
    name: 'Trips · 4 Seat confirmed',
    from: SENDERS.trips,
    subject: `You’re going to ${v('TRIP_SHORT')}, ${v('USER_NAME')}`,
    preheader: `${v('AMOUNT_PAID')} paid. Where to meet and what happens next are inside.`,
    variables: {
      ...user,
      TRIP_SHORT: { sample: 'Darjeeling' },
      DEPARTURE_DATE: { sample: 'Sat 26 Dec' },
      BOOKING_REF: { sample: 'GH-K7Q4MX' },
      SEATS_TEXT: { sample: '2 seats' },
      FROM_POINT: { sample: 'NJP or IXB' },
      DURATION_PAX: { sample: '4D / 3N · 2 travellers' },
      DEPARTURE_DATES: { sample: 'Sat 26 Dec → Tue 29 Dec 2026' },
      MEET_AT: { sample: 'New Jalpaiguri Junction or Bagdogra Airport' },
      AMOUNT_PAID: { sample: '₹18,998' },
      PAYMENT_METHOD: { sample: 'UPI' },
      PAID_DATE: { sample: '21 Nov' },
      TRIP_URL: { sample: 'https://ghumbo.com/my-trips/01JDX7Q4MXK2' },
      TRIP_PACK_NOTE: { sample: 'Your trip pack, with where to meet and a packing list, arrives on Sat 19 Dec.' },
    },
    footer: {
      reason: "You're getting this because your seat on a Ghumbo trip is confirmed.",
      lines: ["Trip updates can't be turned off before your trip ends."],
    },
    body: () =>
      kicker('Paid in full') +
      h1(`You’re going to ${v('TRIP_SHORT')}`) +
      p(`Pack your bags, ${v('USER_NAME')}. You have ${v('SEATS_TEXT')} on the ${v('DEPARTURE_DATE')} departure. Here’s what happens next.`) +
      ticket(
        'Your pass',
        v('BOOKING_REF'),
        route(v('FROM_POINT'), v('TRIP_SHORT')) +
          `<p class="g-muted" style="margin:12px 0 16px;font:400 14px/1.4 ${SANS};color:${C.muted}">${v('DURATION_PAX')}</p>` +
          kv([
            ['Dates', v('DEPARTURE_DATES'), { mono: true }],
            ['Meet at', v('MEET_AT')],
          ]),
      ) +
      h2('Payment') +
      `<tr><td style="padding:0 0 24px">${kv([
        ['Paid', `${v('AMOUNT_PAID')} · ${v('PAYMENT_METHOD')} · ${v('PAID_DATE')}`, { mono: true }],
        ['Receipt', 'Sent separately from billing@'],
      ])}</td></tr>` +
      button(v('TRIP_URL'), 'View my trip →') +
      note(v('TRIP_PACK_NOTE'), '0'),
  },

  // 5 · Trip pack
  {
    alias: 'trip-pack',
    name: 'Trips · 5 Trip pack (7 days before)',
    from: SENDERS.trips,
    subject: `Your ${v('TRIP_SHORT')} trip pack: ${v('DAYS_TO_GO')} to go`,
    preheader: 'Where to meet, day by day and what to pack.',
    variables: {
      ...user,
      TRIP_SHORT: { sample: 'Darjeeling' },
      DAYS_TO_GO: { sample: '7 days' },
      DEPARTURE_DATE: { sample: 'Sat 26 Dec' },
      HERO_IMAGE_URL: { sample: 'https://placehold.co/1072x480/1F3A5F/F2F4EC/png?text=Trip+hero+photo' },
      HERO_IMAGE_ALT: { sample: 'Kanchenjunga at sunrise from Tiger Hill' },
      FROM_POINT: { sample: 'NJP or IXB' },
      MEET_AT: { sample: 'New Jalpaiguri Junction or Bagdogra Airport' },
      COORDINATOR_NAME: { sample: 'Pemba Sherpa' },
      COORDINATOR_PHONE: { sample: '+91 98000 00000' },
      ...rowVars('DAY', sampleRows.itinerary([
          ['01', 'Sat 26 Dec', 'Pickup at 11:00, drive up via Kurseong, evening walk on the Mall.'],
          ['02', 'Sun 27 Dec', 'Tiger Hill sunrise at 04:00, Ghum Monastery, Batasia Loop and the optional toy train.'],
          ['03', 'Mon 28 Dec', 'Mountaineering Institute, red pandas at the zoo, Happy Valley tea, Peace Pagoda.'],
          ['04', 'Tue 29 Dec', 'Slow breakfast, drive down, drop at NJP / Bagdogra by 13:00.'],
        ])),
      HEADS_UP_TITLE: { sample: 'December nights are near freezing at Tiger Hill' },
      HEADS_UP_BODY: { sample: 'Wear every layer you packed for the 04:00 sunrise, then peel off by lunch.' },
      ...rowVars('PACK', sampleRows.checklist([
          ['Warm layers', 'Jacket, cap and gloves'],
          ['Walking shoes', 'Steps, slopes, tea terraces'],
          ['Photo ID', 'For homestay check-in'],
          ['Cash for meals', 'About ₹600–700 a day'],
          ['Power bank', 'Cold drains batteries fast'],
          ['Daypack and bottle', 'For the jeep days'],
        ])),
      TRIP_URL: { sample: 'https://ghumbo.com/my-trips/GH-26DEC-4821' },
    },
    footer: {
      reason: "You're getting this because your seat on a Ghumbo trip is confirmed.",
      lines: ["Trip updates can't be turned off before your trip ends."],
    },
    body: () =>
      kicker(`Trip pack · ${v('DAYS_TO_GO')} to go`) +
      h1(`${v('DAYS_TO_GO')} to ${v('TRIP_SHORT')}`) +
      p(`Everything for ${v('DEPARTURE_DATE')} in one place, ${v('USER_NAME')}. Screenshot the meeting point.`) +
      photo(v('HERO_IMAGE_URL'), v('HERO_IMAGE_ALT'), v('HERO_IMAGE_ALT'), '0 0 32px') +
      h2('Where to meet') +
      `<tr><td style="padding:0 0 32px">${kv([
        ['From', v('FROM_POINT'), { mono: true }],
        ['Meet at', v('MEET_AT')],
        ['Coordinator', v('COORDINATOR_NAME')],
        ['Phone', `<a class="g-ink" href="tel:${v('COORDINATOR_PHONE')}" style="color:${C.ink}">${v('COORDINATOR_PHONE')}</a>`, { mono: true }],
      ])}</td></tr>` +
      h2('Day by day') +
      rowSlots('DAY', '24px') +
      callout(v('HEADS_UP_TITLE'), v('HEADS_UP_BODY'), C.red, '0 0 32px') +
      h2('What to pack') +
      rowSlots('PACK', '32px') +
      button(v('TRIP_URL'), 'View my trip →') +
      note('Want an add-on like the toy train? Reply to this email and we’ll sort it.', '0'),
  },

  // 6 · See you tomorrow
  {
    alias: 'trip-departure-tomorrow',
    name: 'Trips · 6 See you tomorrow',
    from: SENDERS.trips,
    subject: `Your ${v('TRIP_SHORT')} trip starts tomorrow, ${v('USER_NAME')}`,
    preheader: `Meet at ${v('MEET_AT')}. Everything for tomorrow on one screen.`,
    variables: {
      ...user,
      TRIP_SHORT: { sample: 'Darjeeling: Queen of the Hills' },
      DEPARTURE_DATE: { sample: 'Sat 26 Dec' },
      BOOKING_REF: { sample: 'GH-26DEC-4821' },
      FROM_POINT: { sample: 'NJP or IXB' },
      MEET_AT: { sample: 'New Jalpaiguri Junction or Bagdogra Airport' },
      COORDINATOR_NAME: { sample: 'Pemba Sherpa' },
      COORDINATOR_PHONE: { sample: '+91 98000 00000' },
      HEADS_UP_TITLE: { sample: 'Set a 4 am alarm for Sunday' },
      HEADS_UP_BODY: { sample: 'Jeeps leave for Tiger Hill at 04:00 on Sun 27 Dec. Sunrise over Kanchenjunga waits for no one.' },
      ...rowVars('CHECK', sampleRows.checklist([
          ['Photo ID', 'Aadhaar, passport or driving licence'],
          ['Warm layers', 'Jacket, cap, gloves and wool socks'],
          ['Cash for lunches and dinners', 'About ₹600–700 a day; small notes help'],
          ['Charged phone and power bank', 'Long drive, longer photo days'],
        ])),
      TRIP_URL: { sample: 'https://ghumbo.com/my-trips/GH-26DEC-4821' },
    },
    footer: {
      reason: "You're getting this because your seat on a Ghumbo trip is confirmed.",
      lines: ["Trip updates can't be turned off before your trip ends."],
    },
    body: () =>
      kicker('Leaves tomorrow') +
      h1(`See you tomorrow, ${v('USER_NAME')}`) +
      p('Bags packed? Here’s tomorrow on one screen.') +
      `<tr><td style="padding:0 0 24px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;background:${C.dark};border-radius:20px"><tr><td class="g-board" bgcolor="${C.dark}" style="padding:24px 28px;background:${C.dark};border-radius:20px">` +
      `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse"><tr><td style="font:400 13px/1.2 ${SANS};color:${C.darkMuted}">Tomorrow · <span style="font-family:${MONO}">${v('DEPARTURE_DATE')}</span></td><td style="text-align:right;font:500 13px/1.2 ${MONO};color:${C.darkMuted}">${v('BOOKING_REF')}</td></tr></table>` +
      `<p style="margin:16px 0 4px;font:400 13px/1.2 ${SANS};color:${C.darkMuted}">From</p><p style="margin:0 0 16px;font:700 44px/1.05 ${HEAD};color:${C.paper}">${v('FROM_POINT')}</p>` +
      `<p style="margin:0;padding-top:12px;border-top:1px solid ${C.darkRule};font:500 15px/1.5 ${SANS};color:${C.paper}">Meet at ${v('MEET_AT')}</p>` +
      `</td></tr></table></td></tr>` +
      callout(
        `Your coordinator: ${v('COORDINATOR_NAME')}`,
        `Train running late? Call <a class="g-ink" href="tel:${v('COORDINATOR_PHONE')}" style="color:${C.ink};font-weight:600">${v('COORDINATOR_PHONE')}</a>, not the office.`,
        C.ink,
        '0 0 16px',
      ) +
      callout(v('HEADS_UP_TITLE'), v('HEADS_UP_BODY'), C.red, '0 0 32px') +
      h2('Last-minute checklist') +
      rowSlots('CHECK', '24px') +
      button(v('TRIP_URL'), 'View my trip →', '0'),
  },

  // 7 · After the trip
  {
    alias: 'lifecycle-after-trip',
    name: 'Lifecycle · 7 After the trip',
    from: SENDERS.hello,
    subject: `Welcome back from ${v('TRIP_SHORT')}, ${v('USER_NAME')}`,
    preheader: 'How was it? One tap tells us. Plus a few trips for what’s next.',
    variables: {
      ...user,
      TRIP_SHORT: { sample: 'Darjeeling' },
      TRIP_END_DATE: { sample: '29 Dec 2026' },
      REVIEW_URL: { sample: 'https://ghumbo.com/trips/darjeeling-queen-of-the-hills-budget/review' },
      REVIEWER_DISPLAY: { sample: 'Riya S.' },
      ...rowVars('NEXT', NEXT_TRIPS.map((t) => tripCard({ img: t.IMAGE_URL, alt: t.IMAGE_ALT, meta: t.META, name: t.NAME, url: t.URL, line: `Next departure ${t.DATE}`, price: `From ${t.PRICE} per person` }))),
      ...unsub,
    },
    footer: { reason: "You're getting this because you travelled with Ghumbo.", unsubscribe: true },
    body: () =>
      kicker(`Trip complete · ${v('TRIP_END_DATE')}`) +
      h1('Welcome back from the&#160;hills') +
      p(`Thanks for travelling with us, ${v('USER_NAME')}. We hope ${v('TRIP_SHORT')} was everything you wanted.`) +
      card(
        `<h2 class="g-ink" style="margin:0 0 8px;font:700 26px/1.1 ${HEAD};color:${C.ink}">How was ${v('TRIP_SHORT')}?</h2>` +
          smallP(`One tap starts your review with the score filled in. It shows on the trip page as ${v('REVIEWER_DISPLAY')} and words and photos are optional.`, C.muted, '0 0 16px') +
          ratingRow(v('REVIEW_URL')),
        '0 0 32px',
      ) +
      h2('Where next?', '0 0 4px') +
      note('Fresh dates coming up. Per person, twin sharing, taxes included.', '0 0 16px') +
      slotKeys('NEXT') +
      button('https://ghumbo.com/trips', 'See next trips →', '12px 0 0'),
  },

  // 8 · Waitlist open
  {
    alias: 'lifecycle-waitlist-open',
    name: 'Lifecycle · 8 Waitlist open',
    from: SENDERS.hello,
    subject: `${v('DESTINATION')} is open. You’re first in line.`,
    preheader: `The waitlist gets first access until ${v('ACCESS_END_DATE')}, then seats go public.`,
    variables: {
      DESTINATION: { sample: 'Sikkim' },
      DESTINATION_BLURB: { sample: 'Monasteries, high lakes and mountain roads, right next door to Darjeeling.' },
      DEPARTURE_DATES: { sample: '06 Mar · 13 Mar · 20 Mar' },
      PRICE_FROM: { sample: '₹14,999' },
      GROUP_SIZE: { sample: 'Up to 12' },
      ACCESS_END_DATE: { sample: 'Fri 15 Jan, 10:00' },
      DESTINATION_URL: { sample: 'https://ghumbo.com/sikkim' },
      ...unsub,
    },
    footer: { reason: `You're getting this because you joined the ${v('DESTINATION')} waitlist.`, unsubscribe: true },
    body: () =>
      kicker(`Waitlist · ${v('DESTINATION')}`) +
      h1(`${v('DESTINATION')} is open`) +
      p(`You asked us to tell you first, so we are. ${v('DESTINATION_BLURB')}`) +
      card(
        `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse"><tr><td class="g-muted" style="font:600 13px/1.2 ${SANS};color:${C.muted}">New on the board</td><td style="text-align:right">${badge('Waitlist first', 'outline')}</td></tr></table>` +
          `<p class="g-ink" style="margin:12px 0 16px;font:700 34px/1.05 ${HEAD};color:${C.ink}">${v('DESTINATION')}</p>` +
          kv([
            ['Departures', v('DEPARTURE_DATES'), { mono: true }],
            ['From, per person', v('PRICE_FROM'), { mono: true }],
            ['Group', v('GROUP_SIZE')],
          ], 150),
      ) +
      callout(
        'You get first access',
        `The waitlist gets first pick until ${v('ACCESS_END_DATE')}. After that, seats go public. Seats are limited, so book early for the best dates.`,
        C.ink,
      ) +
      button(v('DESTINATION_URL'), `See ${v('DESTINATION')} trips →`) +
      note('Book online in a couple of minutes. Pay in full and your seat is locked.', '0'),
  },

  // 9 · Review reminder
  {
    alias: 'lifecycle-review-reminder',
    name: 'Lifecycle · 9 Review reminder',
    from: SENDERS.hello,
    subject: 'Two minutes for the next group?',
    preheader: `Your ${v('TRIP_SHORT')} rating helps them pick a date.`,
    variables: {
      ...user,
      TRIP_SHORT: { sample: 'Darjeeling' },
      TRIP_END_DATE: { sample: '29 Dec 2026' },
      DAYS_SINCE: { sample: 'five' },
      REVIEW_URL: { sample: 'https://ghumbo.com/trips/darjeeling-queen-of-the-hills-budget/review' },
      REVIEWER_DISPLAY: { sample: 'Riya S.' },
      ...unsub,
    },
    footer: { reason: "You're getting this because you travelled with Ghumbo.", unsubscribe: true },
    body: () =>
      kicker(`Trip complete · ${v('TRIP_END_DATE')}`) +
      h1('Two minutes for the next group?') +
      p(`Hi ${v('USER_NAME')}, it’s been ${v('DAYS_SINCE')} days since you got back. Your rating helps the next group pick their dates.`) +
      card(
        `<h2 class="g-ink" style="margin:0 0 8px;font:700 26px/1.1 ${HEAD};color:${C.ink}">How was ${v('TRIP_SHORT')}?</h2>` +
          smallP(`One tap starts your review with the score filled in. It shows on the trip page as ${v('REVIEWER_DISPLAY')} and words and photos are optional.`, C.muted, '0 0 16px') +
          ratingRow(v('REVIEW_URL')),
      ) +
      button(v('REVIEW_URL'), 'Write my review →', '0 0 20px') +
      note(`Only travellers can write a review, so every review on Ghumbo is from someone who went.`, '0 0 12px') +
      note('This is the only reminder we’ll send.', '0'),
  },

  // 11 · Payment receipt (booking:confirmed, billing@). No PDF yet: this email is the receipt.
  {
    alias: 'billing-payment-receipt',
    name: 'Billing · 11 Payment receipt',
    from: SENDERS.billing,
    subject: `Receipt: ${v('AMOUNT_PAID')} · ${v('TRIP_SHORT')}, ${v('DEPARTURE_DATE')}`,
    preheader: 'Paid in full. Keep this email as your receipt.',
    variables: {
      ...user,
      TRIP_SHORT: { sample: 'Darjeeling' },
      DEPARTURE_DATE: { sample: 'Fri 19 Mar' },
      AMOUNT_PAID: { sample: '₹23,397' },
      PAID_AT: { sample: 'Sat 21 Nov 2026 · 18:42 IST' },
      PAYMENT_METHOD: { sample: 'UPI' },
      BOOKING_REF: { sample: 'GH-K7Q4MX' },
      TRIP_NAME: { sample: 'Darjeeling: Queen of the Hills' },
      DEPARTURE_DATES: { sample: 'Fri 19 Mar → Mon 22 Mar 2027' },
      FARE_LINE: { sample: '₹7,799 × 3 travellers' },
      CANCEL_POLICY: { sample: '90% back until Wed 17 Feb, 50% until Thu 4 Mar, 25% until Fri 12 Mar' },
      BOOKING_URL: { sample: 'https://ghumbo.com/my-trips/01JDX7Q4MXK2' },
    },
    footer: {
      reason: "You're getting this because you made a payment to Ghumbo.",
      lines: ["Billing emails can't be turned off."],
      gstin: true,
    },
    body: () =>
      kicker('Payment receipt') +
      h1('Paid in full. Here’s your receipt.') +
      p(`Hi ${v('USER_NAME')}, thanks for booking with Ghumbo. Keep this email as your receipt. There’s nothing else to pay for this trip.`) +
      card(
        amountHead('Amount paid', v('AMOUNT_PAID'), badge('Paid')) +
          kv([
            ['Paid on', v('PAID_AT'), { mono: true }],
            ['Method', v('PAYMENT_METHOD')],
            ['Booking', v('BOOKING_REF'), { mono: true }],
            ['Trip', v('TRIP_NAME')],
            ['Dates', v('DEPARTURE_DATES'), { mono: true }],
          ], 150),
      ) +
      h2('What you paid for') +
      sums([
        [v('FARE_LINE'), v('AMOUNT_PAID')],
        ['Taxes', 'Included'],
        ['Booking fee', '₹0'],
        ['Total paid', v('AMOUNT_PAID'), true],
      ]) +
      button(v('BOOKING_URL'), 'View booking →') +
      note(`Plans change? Cancel from My trips: ${v('CANCEL_POLICY')}. Something look off? Reply with your booking code.`, '0'),
  },

  // booking:payment:failed (trips@). Seats stay held until the 10-minute hold ends.
  {
    alias: 'trip-payment-failed',
    name: 'Trips · Payment failed',
    from: SENDERS.trips,
    subject: `Payment didn’t go through · seats held till ${v('HOLD_UNTIL')}`,
    preheader: `Retry before ${v('HOLD_UNTIL')} and the seats are yours.`,
    variables: {
      ...user,
      TRIP_SHORT: { sample: 'Darjeeling' },
      SEATS_TEXT: { sample: '3 seats' },
      HOLD_UNTIL: { sample: '18:45 IST' },
      BOOKING_REF: { sample: 'GH-K7Q4MX' },
      TRIP_NAME: { sample: 'Darjeeling: Queen of the Hills' },
      DEPARTURE_DATE: { sample: 'Fri 19 Mar 2027' },
      TRAVELLER_NAMES: { sample: 'Riya, Arjun, Meera' },
      AMOUNT_DUE: { sample: '₹23,397' },
      RETRY_URL: { sample: 'https://ghumbo.com/my-trips/01JDX7Q4MXK2' },
    },
    footer: {
      reason: "You're getting this because a payment on Ghumbo didn't go through.",
      lines: ['We send this once per failed attempt.'],
    },
    body: () =>
      kicker('Payment pending') +
      h1('That payment didn’t go through.') +
      p(`Hi ${v('USER_NAME')}, your payment for ${v('TRIP_SHORT')} didn’t make it, but we’re still holding your ${v('SEATS_TEXT')} until ${v('HOLD_UNTIL')} today. Retry from Ghumbo and Razorpay’s checkout opens again. A different UPI app or card is fine.`) +
      card(
        amountHead('Seats held until', v('HOLD_UNTIL'), badge('Payment pending', 'amber')) +
          kv([
            ['Booking', v('BOOKING_REF'), { mono: true }],
            ['Trip', v('TRIP_NAME')],
            ['Date', v('DEPARTURE_DATE'), { mono: true }],
            ['Travellers', v('TRAVELLER_NAMES')],
            ['To pay', v('AMOUNT_DUE'), { mono: true }],
          ]),
      ) +
      button(v('RETRY_URL'), 'Retry payment →') +
      note('Miss the window? The seats go back on sale and you can start a new booking in two taps. If money left your account, it comes back in 5–7 working days.', '0'),
  },

  // booking:cancelled (billing@). Traveller cancelled; refund per the cancellation schedule.
  {
    alias: 'billing-booking-cancelled',
    name: 'Billing · Booking cancelled',
    from: SENDERS.billing,
    subject: `Cancelled. ${v('REFUND_AMOUNT')} is on its way back`,
    preheader: `Your ${v('TRIP_SHORT')} booking ${v('BOOKING_REF')} is cancelled. Banks usually take 5–7 working days to show a refund.`,
    variables: {
      ...user,
      TRIP_SHORT: { sample: 'Darjeeling' },
      BOOKING_REF: { sample: 'GH-K7Q4MX' },
      TRIP_NAME: { sample: 'Darjeeling: Queen of the Hills' },
      DAYS_BEFORE: { sample: '109 days' },
      REFUND_PERCENT: { sample: '90%' },
      REFUND_AMOUNT: { sample: '₹21,057' },
      CANCELLED_AT: { sample: 'Mon 30 Nov 2026 · 09:10 IST' },
      PAYMENT_METHOD: { sample: 'UPI' },
      AMOUNT_PAID: { sample: '₹23,397' },
      CHARGE_LABEL: { sample: 'Cancellation charge · 10%' },
      CHARGE_AMOUNT: { sample: '−₹2,340' },
      TRIP_PAGE_URL: { sample: 'https://ghumbo.com/trips/darjeeling-queen-of-the-hills' },
    },
    footer: {
      reason: "You're getting this because you cancelled a Ghumbo booking.",
      lines: ["Billing emails can't be turned off."],
      gstin: true,
    },
    body: () =>
      kicker('Booking cancelled') +
      h1(`Cancelled. ${v('REFUND_AMOUNT')} is on its way back.`) +
      p(`Hi ${v('USER_NAME')}, your ${v('TRIP_SHORT')} trip is cancelled and the seats are back on sale. You cancelled ${v('DAYS_BEFORE')} before departure, so you get ${v('REFUND_PERCENT')} back.`) +
      card(
        amountHead('Refund', v('REFUND_AMOUNT'), badge('Refund started', 'amber')) +
          kv([
            ['Booking', v('BOOKING_REF'), { mono: true }],
            ['Trip', v('TRIP_NAME')],
            ['Cancelled on', v('CANCELLED_AT'), { mono: true }],
            ['Refund to', v('PAYMENT_METHOD')],
          ]),
      ) +
      h2('How we worked it out') +
      sums([
        ['You paid', v('AMOUNT_PAID')],
        [v('CHARGE_LABEL'), v('CHARGE_AMOUNT')],
        ['You get back', v('REFUND_AMOUNT'), true],
      ]) +
      cancellationPolicy() +
      button(v('TRIP_PAGE_URL'), 'Find another date →') +
      note(`Banks usually take 5–7 working days to show a refund. Not there after that? Reply with ${v('BOOKING_REF')} and we’ll chase it.`, '0'),
  },

  // booking:cancelled with no refund (under 7 days before departure) (billing@).
  {
    alias: 'billing-booking-cancelled-no-refund',
    name: 'Billing · Booking cancelled (no refund)',
    from: SENDERS.billing,
    subject: `Your ${v('TRIP_SHORT')} booking ${v('BOOKING_REF')} is cancelled`,
    preheader: 'Cancelled inside 7 days of departure, so there’s no refund. The policy is inside.',
    variables: {
      ...user,
      TRIP_SHORT: { sample: 'Darjeeling' },
      BOOKING_REF: { sample: 'GH-K7Q4MX' },
      TRIP_NAME: { sample: 'Darjeeling: Queen of the Hills' },
      DAYS_BEFORE: { sample: '4 days' },
      CANCELLED_AT: { sample: 'Tue 22 Dec 2026 · 09:10 IST' },
      AMOUNT_PAID: { sample: '₹18,998' },
      CHARGE_LABEL: { sample: 'Cancellation charge · 100%' },
      CHARGE_AMOUNT: { sample: '−₹18,998' },
      TRIP_PAGE_URL: { sample: 'https://ghumbo.com/trips/darjeeling-queen-of-the-hills' },
    },
    footer: {
      reason: "You're getting this because you cancelled a Ghumbo booking.",
      lines: ["Billing emails can't be turned off."],
      gstin: true,
    },
    body: () =>
      kicker('Booking cancelled') +
      h1('Your booking is cancelled') +
      p(`Hi ${v('USER_NAME')}, your ${v('TRIP_SHORT')} trip is cancelled and the seats are back on sale. You cancelled ${v('DAYS_BEFORE')} before departure, which is inside the 7-day window, so there’s no refund this time.`) +
      card(
        amountHead('Refund', '₹0', badge('No refund', 'outline')) +
          kv([
            ['Booking', v('BOOKING_REF'), { mono: true }],
            ['Trip', v('TRIP_NAME')],
            ['Cancelled on', v('CANCELLED_AT'), { mono: true }],
          ]),
      ) +
      h2('How we worked it out') +
      sums([
        ['You paid', v('AMOUNT_PAID')],
        [v('CHARGE_LABEL'), v('CHARGE_AMOUNT')],
        ['You get back', '₹0', true],
      ]) +
      cancellationPolicy() +
      button(v('TRIP_PAGE_URL'), 'Find another date →') +
      note(`Think something’s off? Reply with ${v('BOOKING_REF')} and we’ll take a look.`, '0'),
  },

  // booking:refund:initiated, late payment only (billing@). Paid after the hold ended and the seats had gone.
  {
    alias: 'billing-refund-late-payment',
    name: 'Billing · Late payment refunded',
    from: SENDERS.billing,
    subject: `Those seats had gone, so ${v('REFUND_AMOUNT')} is coming back`,
    preheader: 'Your payment reached us after the 10-minute hold ended. Full refund started.',
    variables: {
      ...user,
      TRIP_SHORT: { sample: 'Darjeeling' },
      DEPARTURE_DATE: { sample: 'Sat 26 Dec' },
      REFUND_AMOUNT: { sample: '₹18,998' },
      BOOKING_REF: { sample: 'GH-K7Q4MX' },
      TRIP_NAME: { sample: 'Darjeeling: Queen of the Hills' },
      PAID_AT: { sample: 'Sat 21 Nov 2026 · 18:52 IST' },
      PAYMENT_METHOD: { sample: 'UPI' },
      TRIP_PAGE_URL: { sample: 'https://ghumbo.com/trips/darjeeling-queen-of-the-hills' },
    },
    footer: {
      reason: "You're getting this because you made a payment to Ghumbo.",
      lines: ["Billing emails can't be turned off."],
      gstin: true,
    },
    body: () =>
      kicker('Full refund started') +
      h1('Those seats had gone. Your money’s coming back.') +
      p(`Hi ${v('USER_NAME')}, your payment for ${v('TRIP_SHORT')} on ${v('DEPARTURE_DATE')} reached us after your 10-minute hold ended, and the last seats had already been booked. We’ve started a full refund. Sorry about this one.`) +
      card(
        amountHead('Refund', v('REFUND_AMOUNT'), badge('Refund started', 'amber')) +
          kv([
            ['Booking', v('BOOKING_REF'), { mono: true }],
            ['Trip', v('TRIP_NAME')],
            ['Paid at', v('PAID_AT'), { mono: true }],
            ['Refund to', v('PAYMENT_METHOD')],
          ]),
      ) +
      button(v('TRIP_PAGE_URL'), 'See other dates →') +
      note(`Banks usually take 5–7 working days to show a refund. Not there after that? Reply with ${v('BOOKING_REF')} and we’ll chase it.`, '0'),
  },

  // booking:refund:processed (billing@).
  {
    alias: 'billing-refund-sent',
    name: 'Billing · Refund sent',
    from: SENDERS.billing,
    subject: `${v('REFUND_AMOUNT')} refunded · ${v('BOOKING_REF')}`,
    preheader: 'Sent from our side. Banks take up to 5–7 working days to show it.',
    variables: {
      ...user,
      REFUND_AMOUNT: { sample: '₹21,057' },
      BOOKING_REF: { sample: 'GH-K7Q4MX' },
      REFUNDED_AT: { sample: 'Wed 2 Dec 2026 · 16:04 IST' },
      PAYMENT_METHOD: { sample: 'UPI' },
      BOOKING_URL: { sample: 'https://ghumbo.com/my-trips/01JDX7Q4MXK2' },
    },
    footer: {
      reason: "You're getting this because Ghumbo sent you a refund.",
      lines: ["Billing emails can't be turned off."],
      gstin: true,
    },
    body: () =>
      kicker('Refund sent') +
      h1('Your refund is on its way to you') +
      p(`Hi ${v('USER_NAME')}, we’ve sent ${v('REFUND_AMOUNT')} back to the account you paid from. It’s with your bank now, and most banks show it within 5–7 working days.`) +
      card(
        amountHead('Refunded', v('REFUND_AMOUNT'), badge('Refund sent')) +
          kv([
            ['Booking', v('BOOKING_REF'), { mono: true }],
            ['Sent on', v('REFUNDED_AT'), { mono: true }],
            ['Refund to', v('PAYMENT_METHOD')],
          ]),
      ) +
      button(v('BOOKING_URL'), 'View booking →') +
      note(`Still not there after 7 working days? Reply with ${v('BOOKING_REF')} and we’ll chase it with the bank.`, '0'),
  },

  // booking:refund:failed (billing@). Also alert the team.
  {
    alias: 'billing-refund-failed',
    name: 'Billing · Refund failed',
    from: SENDERS.billing,
    subject: `We couldn’t send your ${v('REFUND_AMOUNT')} refund`,
    preheader: 'Your bank turned it down. Your money is safe with us. Reply and we’ll sort it.',
    variables: {
      ...user,
      REFUND_AMOUNT: { sample: '₹21,057' },
      BOOKING_REF: { sample: 'GH-K7Q4MX' },
      TRIED_AT: { sample: 'Wed 2 Dec 2026 · 16:04 IST' },
      PAYMENT_METHOD: { sample: 'UPI' },
      SUPPORT_PHONE: { sample: '+91 98000 00000' },
    },
    footer: {
      reason: "You're getting this because a Ghumbo refund to you didn't go through.",
      lines: ["Billing emails can't be turned off."],
      gstin: true,
    },
    body: () =>
      kicker('Refund needs your help') +
      h1('Your bank turned the refund down') +
      p(`Hi ${v('USER_NAME')}, we tried to send ${v('REFUND_AMOUNT')} back to the account you paid from for ${v('BOOKING_REF')}, but it bounced. Your money is safe with us. Reply to this email and we’ll pay it another way, usually within 2 working days.`) +
      card(
        amountHead('Refund', v('REFUND_AMOUNT'), badge('On hold', 'amber')) +
          kv([
            ['Booking', v('BOOKING_REF'), { mono: true }],
            ['Tried on', v('TRIED_AT'), { mono: true }],
            ['Tried to', v('PAYMENT_METHOD')],
          ]),
      ) +
      callout('Don’t send bank details by email', `We’ll call you from ${v('SUPPORT_PHONE')} to sort out where the money goes.`, C.red) +
      button(`mailto:${REPLY_TO}?subject=Refund%20${v('BOOKING_REF')}`, 'Reply to us →', '0'),
  },
].map((t) => ({ ...t, replyTo: REPLY_TO }));
