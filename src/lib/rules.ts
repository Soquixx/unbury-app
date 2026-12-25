import type { Category } from '../types';

/**
 * Single source of truth for all Unbury plain-rule classification
 * and extraction logic. Zero AI, zero network calls.
 */

export interface RuleExtractionResult {
  category: Category;
  title: string;
  code: string;
  dateISO: string;
  time: string;
  location: string;
  notes: string;
}

/* -------------------------------------------------------------------------- */
/*                               Rule Constants                               */
/* -------------------------------------------------------------------------- */

const MONTH_INDEX: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

const MONTH_PATTERN =
  'jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?';

const STOP_CODE_WORDS = new Set([
  'CODE',
  'COUPON',
  'PROMO',
  'OFFER',
  'ORDER',
  'TOTAL',
  'PRICE',
  'TODAY',
  'UNTIL',
  'VALID',
  'ENTER',
  'APPLY',
  'CLICK',
  'SHARE',
  'EVENT',
  'PLACE',
  'HOURS',
  'CLOSE',
  'OPENS',
  'PHONE',
  'EMAIL',
  'HTTPS',
  'LOGIN',
  'CHECK',
  'TERMS',
  'START',
  'THANK',
  'RESET',
  'HELLO',
  'SAVED',
  'ITEMS',
  'STORE',
  'CLAIM',
  'INDIA',
  'PINCODE',
  'POSTAL',
  'ADDRESS',
  'DETAILS',
  'EXPIRES',
  'EXPIRE',
  'AMOUNT',
  'RUPEES',
  'CASHBACK',
  'DISCOUNT',
  'DELIVERY',
  'MINIMUM',
  'MAXIMUM',
  'INSTANT',
  'ONLINE',
  'MOBILE',
  'NUMBER',
  'VERIFY',
  'VOLTE',
  'AIRTEL',
  'CANCEL',
  'SUBMIT',
  'SCREEN',
  'SELECT',
  'REMOVE',
  'DELETE',
  'SIGNIN',
  'SIGNUP',
  'GOOGLE',
  'SAFARI',
  'CHROME',
  'IST',
  'GMT',
  'UTC',
  'AM',
  'PM',
]);

const COUPON_KEYWORDS_RE =
  /\b(coupon|promo|promotional|voucher|discount|offer\s+code|use\s+code|apply\s+code|copy\s+code|redeem|cashback|%\s*off|flat\s*(?:₹|rs\.?|inr|\d)|(?:₹|rs\.?|inr)\s*\d+\s*off|first\s+order|checkout|free\s+delivery|gift\s*card|referral\s+code|invite\s+code)\b/i;

const OTP_KEYWORDS_RE =
  /\b(otp|one[\s-]*time\s*password|verification\s*code|verify|2fa|auth(?:entication)?\s*code|security\s*code|login\s*code|passcode|wi-?fi\s*(?:password|pass|key)|booking\s*(?:id|code|ref)|pnr|confirmation\s*(?:code|no\.?|number|#)|order\s*(?:id|no\.?|#))\b/i;

const DEADLINE_KEYWORDS_RE =
  /\b(deadline|due\s*(?:date|by|on)?|expires?(?:\s+on)?|expiry|expiration|last\s+date|last\s+day|valid\s+(?:till|until|thru|through)|offer\s+ends|ends\s+(?:on|today|tonight)|submit\s+by|pay\s+by|rsvp\s+by|apply\s+by|return\s+by|renew(?:al)?\s*(?:date|by|on)?|bill\s+due|payment\s+due|overdue|final\s+notice|invoice\s+due)\b/i;

const EVENT_KEYWORDS_RE =
  /\b(event|ticket|tickets|concert|show|meetup|workshop|webinar|conference|festival|party|dinner|reservation|booking|flight|boarding|gate|seat|platform|train|bus|doors\s+open|calendar|join\s+us|rsvp|live\s+at|screening|match|seminar|lecture|appointment|check-?in|bookmyshow|insider|luma|eventbrite)\b/i;

const PLACE_KEYWORDS_RE =
  /\b(directions|google\s+maps|open\s+now|closes\s+at|closing\s+hours|reviews?|rating|km\s+away|mins?\s+(?:drive|walk)|miles?\s+away|street|st\.?|avenue|ave\.?|boulevard|blvd\.?|road|rd\.?|marg|nagar|colony|sector|phase|layout|cross|main\s+road|enclave|block|gali|chowk|bazaar|floor|suite|flat\s+no|plot\s+no|near|opp\.?|opposite|landmark|cafe|coffee|roasters|bakery|bistro|restaurant|kitchen|bar|pub|brewery|hotel|lounge|museum|gallery|theater|theatre|studio|park|hall|library|market|pizza|ramen|sushi|biryani|chai|diner|mall)\b/i;

const INDIAN_CITY_STATE_RE =
  /\b(bengaluru|bangalore|mumbai|bombay|new\s+delhi|delhi|hyderabad|chennai|madras|kolkata|calcutta|pune|ahmedabad|jaipur|surat|lucknow|kanpur|nagpur|indore|thane|bhopal|visakhapatnam|vizag|patna|vadodara|ghaziabad|ludhiana|agra|nashik|faridabad|meerut|rajkot|varanasi|srinagar|coimbatore|kochi|cochin|noida|gurugram|gurgaon|chandigarh|mysuru|mysore|goa|karnataka|maharashtra|telangana|tamil\s+nadu|kerala|gujarat|rajasthan|uttar\s+pradesh|west\s+bengal|haryana|punjab|madhya\s+pradesh|andhra\s+pradesh|odisha|bihar|assam|india)\b/i;

const POSTAL_PIN_LABEL_RE =
  /\b(?:pin\s*code|pincode|postal\s*code|zip\s*code|pin\s*[:\-])\s*([1-9]\d{2}\s?\d{3})\b/i;

const INDIAN_PIN_TOKEN_RE = /\b([1-9]\d{2}\s?\d{3})\b/g;

const STREET_ADDRESS_RE =
  /\b(?:\d{1,5}[A-Za-z]?[,\s]+)?[A-Za-z0-9.'\s]{2,36}\b(?:St|Street|Ave|Avenue|Rd|Road|Blvd|Boulevard|Ln|Lane|Dr|Drive|Way|Pl|Place|Pkwy|Parkway|Square|Sq|Ct|Court|Hwy|Highway|Marg|Nagar|Colony|Layout|Sector|Phase|Enclave|Cross|Main)\b/i;

/* -------------------------------------------------------------------------- */
/*                               Helper Utils                                 */
/* -------------------------------------------------------------------------- */

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function isValidCalendarDate(year: number, monthIndex: number, day: number): boolean {
  if (!Number.isInteger(year) || !Number.isInteger(monthIndex) || !Number.isInteger(day)) {
    return false;
  }
  if (year < 1990 || year > 2100) return false;
  if (monthIndex < 0 || monthIndex > 11) return false;
  if (day < 1 || day > 31) return false;
  const dt = new Date(year, monthIndex, day);
  return (
    dt.getFullYear() === year &&
    dt.getMonth() === monthIndex &&
    dt.getDate() === day
  );
}

function buildValidatedISO(rawYear: string | undefined, monthIndex: number, day: number): string {
  const now = new Date();
  let year: number;

  if (rawYear) {
    const parsed = Number(rawYear);
    year = rawYear.length === 2 ? 2000 + parsed : parsed;
  } else {
    year = now.getFullYear();
    if (!isValidCalendarDate(year, monthIndex, day)) {
      return '';
    }
    const candidate = new Date(year, monthIndex, day);
    // If an explicit month/day is far in the past (> 90 days ago), assume next calendar year.
    if (candidate.getTime() < now.getTime() - 90 * 24 * 60 * 60 * 1000) {
      year += 1;
    }
  }

  if (!isValidCalendarDate(year, monthIndex, day)) {
    return '';
  }
  return `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`;
}

export function cleanLines(rawText: string): string[] {
  return rawText
    .replace(/\r/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[|~`]+/g, ' ').replace(/\s+/g, ' ').trim())
    .filter((line) => line.length >= 2 && /[a-zA-Z0-9₹]/.test(line));
}

export function deterministicTilt(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  const normalized = ((Math.abs(hash) % 44) - 22) / 10;
  return Math.abs(normalized) < 0.4 ? (normalized >= 0 ? 0.7 : -0.7) : normalized;
}

/* -------------------------------------------------------------------------- */
/*                               Date Extraction                              */
/* -------------------------------------------------------------------------- */

/**
 * Extracts explicit dates only — never invents a date from vague words like
 * "tomorrow", "soon", or "next week".
 * Numeric dates (e.g. 12/01, 12-01-2026, 12.01) follow Indian DD/MM order.
 */
function extractDateISO(text: string): string {
  // 1. ISO format: 2026-12-30 or 2026/01/12
  const isoMatch = text.match(/\b(20\d{2})[-/.](0?[1-9]|1[0-2])[-/.](0?[1-9]|[12]\d|3[01])\b/);
  if (isoMatch) {
    const iso = buildValidatedISO(isoMatch[1], Number(isoMatch[2]) - 1, Number(isoMatch[3]));
    if (iso) return iso;
  }

  // 2. Day before Month name: "12 Jan", "12th Jan 2027", "12 January, 2027", "12-Jan-26"
  const dmyTextRe = new RegExp(
    `\\b(\\d{1,2})(?:st|nd|rd|th)?[\\s\\-.,]+(${MONTH_PATTERN})\\.?` +
      `(?:[\\s\\-,]+(\\d{2}|20\\d{2}))?\\b`,
    'i'
  );
  const dmyText = text.match(dmyTextRe);
  if (dmyText) {
    const day = Number(dmyText[1]);
    const monthIndex = MONTH_INDEX[dmyText[2].toLowerCase().replace('.', '')];
    const iso = buildValidatedISO(dmyText[3], monthIndex, day);
    if (iso) return iso;
  }

  // 3. Month name before Day: "Jan 12th", "Jan 12, 2027", "January 12"
  const mdyTextRe = new RegExp(
    `\\b(${MONTH_PATTERN})\\.?[\\s\\-]+(\\d{1,2})(?:st|nd|rd|th)?` +
      `(?:[,\\s\\-]+(\\d{2}|20\\d{2}))?\\b`,
    'i'
  );
  const mdyText = text.match(mdyTextRe);
  if (mdyText) {
    const monthIndex = MONTH_INDEX[mdyText[1].toLowerCase().replace('.', '')];
    const day = Number(mdyText[2]);
    const iso = buildValidatedISO(mdyText[3], monthIndex, day);
    if (iso) return iso;
  }

  // 4. Numeric Indian DD/MM[/YYYY] (also supports DD-MM and DD.MM)
  // Avoid matching ratios/scores like "2/5" or phone fragments by checking surrounding context
  const numericMatches = text.matchAll(
    /\b(0?[1-9]|[12]\d|3[01])([/.\-])(0?[1-9]|[12]\d|3[01])(?:\2(\d{2}|20\d{2}))?\b/g
  );
  for (const match of numericMatches) {
    const first = Number(match[1]);
    const sep = match[2];
    const second = Number(match[3]);
    const rawYear = match[4];

    // Skip dot-separated numbers without a year unless preceded by date cues (avoids times like 7.30 or versions like 1.2)
    if (sep === '.' && !rawYear) {
      const idx = match.index ?? 0;
      const before = text.slice(Math.max(0, idx - 18), idx);
      if (!/\b(date|on|by|due|exp|valid|till|until|from)\b/i.test(before)) {
        continue;
      }
    }

    // Prefer Indian DD/MM order
    let day = first;
    let month = second;

    if (second > 12 && first <= 12) {
      // Unambiguous MM/DD fallback (e.g. 01/25)
      month = first;
      day = second;
    } else if (month > 12) {
      continue;
    }

    // Avoid treating small slash fractions like "1/2" or "4/5" with no year as dates unless clearly date-like
    if (!rawYear && sep === '/' && match[1].length === 1 && match[3].length === 1) {
      const idx = match.index ?? 0;
      const before = text.slice(Math.max(0, idx - 18), idx);
      if (!/\b(date|on|by|due|exp|valid|till|until|from)\b/i.test(before)) {
        continue;
      }
    }

    // Skip numbers like "10/10" ratings unless date-like context or explicit year
    if (!rawYear && first === second && second === 10) {
      const idx = match.index ?? 0;
      const before = text.slice(Math.max(0, idx - 18), idx);
      if (!/\b(date|on|by|due|exp|valid|till|until|from)\b/i.test(before)) {
        continue;
      }
    }

    const iso = buildValidatedISO(rawYear, month - 1, day);
    if (iso) return iso;
  }

  return '';
}

/* -------------------------------------------------------------------------- */
/*                               Time Extraction                              */
/* -------------------------------------------------------------------------- */

function extractTime(text: string): string {
  // Explicit 12-hour clock: "7:30 PM", "7.30pm", "7 pm", "12:00 a.m.", "12 noon"
  if (/\b12(?::00)?\s*noon\b/i.test(text)) {
    return '12:00';
  }
  if (/\b12(?::00)?\s*midnight\b/i.test(text)) {
    return '00:00';
  }

  const match12 = text.match(/\b(\d{1,2})(?:[:.]([0-5]\d))?\s*(a\.?\s*m\.?|p\.?\s*m\.?)\b/i);
  if (match12) {
    let hour = Number(match12[1]);
    const min = match12[2] ? Number(match12[2]) : 0;
    const isPm = /^p/i.test(match12[3].replace(/\s|\./g, ''));
    if (hour >= 1 && hour <= 12) {
      if (isPm && hour < 12) hour += 12;
      if (!isPm && hour === 12) hour = 0;
      return `${pad2(hour)}:${pad2(min)}`;
    }
  }

  // 24-hour clock with explicit colon: "19:30", "09:00 IST"
  const match24 = text.match(/\b([01]?\d|2[0-3]):([0-5]\d)(?:\s*(?:hrs?|ist|gmt|utc))?\b/i);
  if (match24) {
    return `${pad2(Number(match24[1]))}:${match24[2]}`;
  }

  // 24-hour clock with dot ONLY when followed by hrs/IST/hours
  const match24Dot = text.match(/\b([01]?\d|2[0-3])\.([0-5]\d)\s*(?:hrs?|hours|ist)\b/i);
  if (match24Dot) {
    return `${pad2(Number(match24Dot[1]))}:${match24Dot[2]}`;
  }

  return '';
}

/* -------------------------------------------------------------------------- */
/*                          Indian PIN Code Detection                         */
/* -------------------------------------------------------------------------- */

function extractIndianPinCodes(text: string): {
  postalPins: Set<string>;
  labeledPostalPin: string;
} {
  const postalPins = new Set<string>();
  let labeledPostalPin = '';

  const labeledMatch = text.match(POSTAL_PIN_LABEL_RE);
  if (labeledMatch) {
    const digits = labeledMatch[1].replace(/\s+/g, '');
    postalPins.add(digits);
    labeledPostalPin = digits;
  }

  const hasAddressContext = INDIAN_CITY_STATE_RE.test(text) || PLACE_KEYWORDS_RE.test(text);
  const matches = text.matchAll(INDIAN_PIN_TOKEN_RE);

  for (const m of matches) {
    const raw = m[1];
    const digits = raw.replace(/\s+/g, '');
    const idx = m.index ?? 0;
    const windowBefore = text.slice(Math.max(0, idx - 32), idx);
    const windowAfter = text.slice(idx + raw.length, idx + raw.length + 20);

    // If explicitly tagged as OTP / verification code, do NOT treat as postal PIN
    if (/\b(otp|verify|verification|code|2fa|auth|login|security|passcode)\b/i.test(windowBefore)) {
      continue;
    }

    // Postal PIN if formatted with middle space (560 001), labeled as postal, or near city/state/address
    if (
      /\s/.test(raw) ||
      /\b(pin|pincode|postal|zip|india)\b/i.test(windowBefore) ||
      hasAddressContext ||
      INDIAN_CITY_STATE_RE.test(windowBefore) ||
      /\bindia\b/i.test(windowAfter)
    ) {
      postalPins.add(digits);
      if (!labeledPostalPin) labeledPostalPin = digits;
    }
  }

  return { postalPins, labeledPostalPin };
}

/* -------------------------------------------------------------------------- */
/*                        Coupon & Code Extraction                            */
/* -------------------------------------------------------------------------- */

function isPlausibleCodeToken(token: string, postalPins: Set<string>): boolean {
  const cleaned = token.trim().replace(/^[:#\-]+|[:#\-.,;!?]+$/g, '');
  if (cleaned.length < 4 || cleaned.length > 20) return false;
  const upper = cleaned.toUpperCase();
  if (STOP_CODE_WORDS.has(upper)) return false;
  if (/^(19|20)\d{2}$/.test(cleaned)) return false; // year
  if (/^(?:RS|INR)\d+$/i.test(cleaned)) return false; // currency
  if (/^\d{1,2}(?:AM|PM)$/i.test(cleaned)) return false; // time
  if (/^\d{1,2}(?:ST|ND|RD|TH)$/i.test(cleaned)) return false; // ordinal
  if (postalPins.has(cleaned.replace(/\s+/g, ''))) return false; // postal PIN
  if (/^\d+$/.test(cleaned) && (cleaned.length < 4 || cleaned.length > 8)) return false;
  if (!/^[A-Za-z0-9][A-Za-z0-9\-_]*$/.test(cleaned)) return false;
  return true;
}

function extractCode(
  text: string,
  lines: string[],
  postalPins: Set<string>
): { code: string; kind: 'coupon' | 'otp' | '' } {
  const hasCouponCue = COUPON_KEYWORDS_RE.test(text);
  const hasOtpCue = OTP_KEYWORDS_RE.test(text);

  // 1. Explicit labeled coupon / promo / voucher / offer code
  const labeledCouponPatterns = [
    /(?:coupon|promo|voucher|offer|discount|referral|invite|claim|apply|use)\s*(?:code)?\s*[:#\-]?\s*([A-Z0-9][A-Z0-9\-_]{3,19})/i,
    /\bcode\s*[:=]\s*([A-Z0-9][A-Z0-9\-_]{3,19})/i,
    /\b([A-Z0-9]{4}-[A-Z0-9]{4}(?:-[A-Z0-9]{4})?)\b/,
  ];

  for (const pattern of labeledCouponPatterns) {
    const match = text.match(pattern);
    if (match?.[1] && isPlausibleCodeToken(match[1], postalPins)) {
      const candidate = match[1].trim();
      const hasDigitOrUpper =
        /[0-9]/.test(candidate) || candidate === candidate.toUpperCase();
      if (hasDigitOrUpper) {
        return { code: candidate, kind: 'coupon' };
      }
    }
  }

  // 2. Explicit labeled OTP / Wi-Fi / booking / PNR / confirmation code
  const labeledOtpPatterns = [
    /(?:otp|verification\s*code|auth\s*code|security\s*code|passcode|wi-?fi\s*(?:password|pass|key)|pnr|confirmation\s*(?:code|no\.?|number|#)|booking\s*(?:id|code|ref)|order\s*(?:id|no\.?|#))\s*[:#\-]?\s*([A-Za-z0-9\-_]{4,18})/i,
  ];
  for (const pattern of labeledOtpPatterns) {
    const match = text.match(pattern);
    if (match?.[1] && isPlausibleCodeToken(match[1], postalPins)) {
      return { code: match[1].trim(), kind: 'otp' };
    }
  }

  // 3. Numeric 4-8 digit OTP ONLY when strong OTP cue exists and it's not a postal PIN
  if (/\b(otp|one[\s-]*time|verification|verify|2fa|auth|login\s+code|security\s+code)\b/i.test(text)) {
    const nums = text.matchAll(/\b(\d{4,8})\b/g);
    for (const m of nums) {
      const digits = m[1];
      if (!/^(19|20)\d{2}$/.test(digits) && !postalPins.has(digits)) {
        return { code: digits, kind: 'otp' };
      }
    }
  }

  // 4. Standalone alphanumeric coupon line (e.g. "FIRST50", "FLAT200", "SAVE-20", "FREEDEL")
  for (const line of lines) {
    const trimmed = line.trim();
    if (/^[A-Z0-9]{2,12}(?:-[A-Z0-9]{2,8})?$/.test(trimmed)) {
      if (!isPlausibleCodeToken(trimmed, postalPins)) continue;
      const hasAlphaAndDigit = /[A-Z]/.test(trimmed) && /[0-9]/.test(trimmed);
      if (hasAlphaAndDigit && trimmed.length >= 5) {
        return { code: trimmed, kind: hasCouponCue ? 'coupon' : 'otp' };
      }
      if (hasCouponCue && /^[A-Z]{5,14}$/.test(trimmed)) {
        return { code: trimmed, kind: 'coupon' };
      }
    }
  }

  // 5. All-caps alphanumeric coupon token embedded in text when coupon cues exist
  if (hasCouponCue) {
    const tokens = text.matchAll(/\b([A-Z]{3,12}[0-9]{1,5}|[A-Z0-9]{2,8}-[A-Z0-9]{2,8})\b/g);
    for (const m of tokens) {
      if (isPlausibleCodeToken(m[1], postalPins)) {
        return { code: m[1], kind: 'coupon' };
      }
    }
  }

  // Fallback check if OTP cue alone without explicit match
  if (hasOtpCue) {
    return { code: '', kind: 'otp' };
  }

  return { code: '', kind: '' };
}

/* -------------------------------------------------------------------------- */
/*                             Place / Address Rules                          */
/* -------------------------------------------------------------------------- */

function extractLocation(lines: string[], labeledPostalPin: string): string {
  // 1. Explicit labeled line: "Location:", "Venue:", "Address:", "Where:"
  for (const line of lines) {
    const labeled = line.match(/(?:location|venue|address|where|directions\s+to)\s*[:\-]\s*(.+)/i);
    if (labeled && labeled[1].trim().length >= 3) {
      return labeled[1].trim().slice(0, 90);
    }
  }

  // 2. Line containing an Indian PIN code (combine with previous or next line if helpful)
  if (labeledPostalPin) {
    const pinRe = new RegExp(
      labeledPostalPin.slice(0, 3) + '\\s?' + labeledPostalPin.slice(3)
    );
    const idx = lines.findIndex((l) => pinRe.test(l));
    if (idx >= 0) {
      const current = lines[idx];
      const prev = idx > 0 ? lines[idx - 1] : '';
      const next = idx < lines.length - 1 ? lines[idx + 1] : '';
      const usePrev =
        prev.length >= 3 &&
        prev.length <= 48 &&
        !/^(open|closed|hours|directions|call|save|share|reviews?)/i.test(prev);
      const isOnlyPin = /^(?:pin\s*code|pincode|postal\s*code|zip|pin)?[\s:\-]*[1-9]\d{2}\s?\d{3}$/i.test(
        current
      );
      if (isOnlyPin && !usePrev && next.length >= 3) {
        return `${next}, ${current}`.slice(0, 100);
      }
      return (usePrev ? `${prev}, ${current}` : current).slice(0, 100);
    }
  }

  // 3. Street / Indian locality address pattern
  for (let i = 0; i < lines.length; i++) {
    if (STREET_ADDRESS_RE.test(lines[i])) {
      const prev = i > 0 ? lines[i - 1] : '';
      const usePrev =
        prev.length >= 3 &&
        prev.length <= 42 &&
        !/\d{3}[\s-]\d{3}/.test(prev) &&
        !/^(open|closed|hours|directions|call|save|share)/i.test(prev);
      return (usePrev ? `${prev}, ${lines[i]}` : lines[i]).slice(0, 100);
    }
  }

  // 4. Venue keyword line
  const venueRe =
    /\b(cafe|coffee|roasters|bakery|bistro|restaurant|kitchen|bar|pub|brewery|hotel|lounge|museum|gallery|theater|theatre|studio|park|hall|library|market|pizza|ramen|sushi|biryani|tacos|deli|diner|chai)\b/i;
  for (const line of lines) {
    if (venueRe.test(line) && line.length <= 64) {
      return line;
    }
  }

  return '';
}

/* -------------------------------------------------------------------------- */
/*                                Title Picker                                */
/* -------------------------------------------------------------------------- */

function pickTitle(lines: string[], fallback: string): string {
  const clean = lines.find(
    (line) =>
      line.length >= 4 &&
      line.length <= 64 &&
      !/^https?:\/\//i.test(line) &&
      !/^\d{1,2}[:.]\d{2}\s*(?:am|pm)?$/i.test(line) &&
      !/^(mon|tue|wed|thu|fri|sat|sun)\b/i.test(line) &&
      !/^(back|done|close|share|cancel|save)$/i.test(line)
  );
  return clean ? clean.slice(0, 56) : fallback;
}

/* -------------------------------------------------------------------------- */
/*                            Main Rule Classifier                            */
/* -------------------------------------------------------------------------- */

export function classifyByRules(rawText: string, fileName: string): RuleExtractionResult {
  const lines = cleanLines(rawText);
  const fullText = lines.join('\n');
  const fallbackTitle =
    fileName
      .replace(/\.[^.]+$/, '')
      .replace(/[_-]+/g, ' ')
      .trim() || 'Untitled screenshot';

  if (lines.length === 0) {
    return {
      category: 'Check this',
      title: fallbackTitle,
      code: '',
      dateISO: '',
      time: '',
      location: '',
      notes: 'No clear text detected. Add a quick label or note.',
    };
  }

  const { postalPins, labeledPostalPin } = extractIndianPinCodes(fullText);
  const dateISO = extractDateISO(fullText);
  const time = extractTime(fullText);
  const { code, kind: codeKind } = extractCode(fullText, lines, postalPins);
  const location = extractLocation(lines, labeledPostalPin);

  const hasCouponCue = COUPON_KEYWORDS_RE.test(fullText);
  const hasDeadlineCue = DEADLINE_KEYWORDS_RE.test(fullText);
  const hasEventCue = EVENT_KEYWORDS_RE.test(fullText);
  const hasPlaceCue =
    PLACE_KEYWORDS_RE.test(fullText) ||
    Boolean(labeledPostalPin) ||
    INDIAN_CITY_STATE_RE.test(fullText);

  const hasStrictDeadlineWord =
    /\b(deadline|overdue|final\s+notice|bill\s+due|payment\s+due|invoice\s+due)\b/i.test(fullText);

  // Conservative rule scoring — if unsure, fall back to "Check this".
  let category: Category = 'Check this';

  if (code && (codeKind === 'coupon' || codeKind === 'otp' || hasCouponCue)) {
    category = 'Code';
  } else if (hasDeadlineCue && dateISO) {
    category = 'Deadline';
  } else if (hasEventCue && (dateISO || time)) {
    category = 'Event';
  } else if (location && (labeledPostalPin || PLACE_KEYWORDS_RE.test(fullText))) {
    category = 'Place';
  } else if (hasStrictDeadlineWord && !hasEventCue && !hasPlaceCue) {
    category = 'Deadline';
  } else if (hasEventCue && !hasDeadlineCue && !hasPlaceCue) {
    category = 'Event';
  } else if (dateISO && time && !hasDeadlineCue) {
    category = 'Event';
  } else if (dateISO && hasPlaceCue && location) {
    category = 'Event';
  } else if (hasPlaceCue && location && !hasDeadlineCue && !hasCouponCue) {
    category = 'Place';
  } else {
    category = 'Check this';
  }

  let title = pickTitle(lines, fallbackTitle);
  if (category === 'Code' && code && title.toUpperCase() === code.toUpperCase()) {
    const otherLine = lines.find((l) => l.toUpperCase() !== code.toUpperCase() && l.length >= 4);
    title = otherLine ? otherLine.slice(0, 56) : `Code ${code}`;
  } else if (category === 'Place' && location) {
    title = location.split(',')[0].slice(0, 56);
  }

  const snippetLines = lines.slice(0, 4).join(' · ').slice(0, 180);

  return {
    category,
    title,
    code,
    dateISO,
    time,
    location,
    notes: snippetLines,
  };
}
