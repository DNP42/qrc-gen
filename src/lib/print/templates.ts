/** Print templates as data: rules, inks, looks, products and preset texts. All lengths are mm. */

/** Working limits. A print shop may ask for more; change them here only. */
export const LIMITS = {
  /** Art past the cut line, on every side (paper only). */
  bleed: 3,
  /** Text to the cut line. */
  safeRound: 2.5,
  safeRect: 4,
  contrast: 4.5,
  /** Empty squares around the QR code. */
  quiet: 4,
  /** Widest ring text, degrees. */
  arc: 156,
  paper: { cap: 1.6, xHeight: 1.1, module: 0.4, qrSide: 20 },
  /** Fabric stretches and has a weave, so everything is larger. */
  fabric: { cap: 3.5, xHeight: 2, module: 2, qrSide: 60 },
  /** Caps are embroidered: thin or small letters close up. */
  thread: { cap: 5, xHeight: 4, module: 2, qrSide: 60 },
} as const;

export interface Ink {
  /** Percent, for the print PDF. */
  cmyk: [number, number, number, number];
  /** Screen colour, also used in SVG and PNG. */
  hex: string;
}

export const INKS = {
  ink: { cmyk: [50, 45, 0, 95], hex: '#0b0719' },
  space: { cmyk: [80, 72, 45, 85], hex: '#0d0b1f' },
  violet: { cmyk: [80, 84, 0, 0], hex: '#55499c' },
  lilac: { cmyk: [48, 50, 0, 0], hex: '#8f84c4' },
  paper: { cmyk: [8, 9, 0, 0], hex: '#e8e4f2' },
  white: { cmyk: [0, 0, 0, 0], hex: '#ffffff' },
  orange: { cmyk: [0, 62, 94, 0], hex: '#f47f2b' },
  green: { cmyk: [70, 0, 64, 0], hex: '#36b784' },
  hawk: { cmyk: [60, 0, 75, 0], hex: '#64c676' },
} satisfies Record<string, Ink>;
export type InkId = keyof typeof INKS;

export interface Look {
  ground: InkId;
  inner: InkId;
  text: InkId;
  logo: InkId;
  claw: InkId;
  dot: InkId;
  badge: InkId;
  /** Claw marks and second line on fabric, tried in this order. */
  accents: InkId[];
}
export const LOOKS = {
  violet: { ground: 'orange', inner: 'violet', text: 'ink', logo: 'white', claw: 'ink', dot: 'green', badge: 'violet', accents: ['orange', 'violet'] },
  night: { ground: 'space', inner: 'violet', text: 'white', logo: 'white', claw: 'ink', dot: 'orange', badge: 'violet', accents: ['lilac', 'violet'] },
  day: { ground: 'paper', inner: 'ink', text: 'ink', logo: 'white', claw: 'violet', dot: 'orange', badge: 'ink', accents: ['violet', 'paper'] },
  hawk: { ground: 'ink', inner: 'hawk', text: 'hawk', logo: 'ink', claw: 'white', dot: 'hawk', badge: 'ink', accents: ['hawk', 'ink'] },
} satisfies Record<string, Look>;
export type LookId = keyof typeof LOOKS;
export const LOOK_IDS = Object.keys(LOOKS) as LookId[];

/** Fabric colours are for the mock-up and the contrast check. They are never printed. */
export const FABRICS = {
  black: '#17171b',
  white: '#f5f5f2',
  navy: '#1e2b4d',
  sand: '#dccdb2',
  forest: '#1f4a39',
  orange: '#ea6f27',
} as const;
export type FabricId = keyof typeof FABRICS;
export const FABRIC_IDS = Object.keys(FABRICS) as FabricId[];

export const LANG_SETS = ['en', 'es-en', 'sl-en'] as const;
export type LangSet = (typeof LANG_SETS)[number];
export type Texts = [string, string, string];
export type FieldId = 'ringTop' | 'ringBottom' | 'underLogo' | 'headline' | 'second' | 'venue' | 'service' | 'address';
export type Size = readonly [number, number];
export type PlaceId = 'front' | 'back' | 'chest';
export type ArtId = 'badge' | 'stack' | 'qr' | 'line';

/** What a design is made of: its text fields and starting texts per language set. */
interface Layout {
  qr: boolean;
  fields: [FieldId, FieldId | null, FieldId | null];
  text: Record<LangSet, Texts>;
}

const SITE = 'donotpanic.space';
const BADGE_TEXT: Record<LangSet, Texts> = {
  en: ['DON’T PANIC', SITE, ''],
  'es-en': ['QUE NO CUNDA EL PÁNICO', 'DON’T PANIC', SITE],
  'sl-en': ['BREZ PANIKE', 'DON’T PANIC', SITE],
};

export const ARTS: Record<ArtId, Layout> = {
  badge: { qr: false, fields: ['ringTop', 'ringBottom', 'underLogo'], text: BADGE_TEXT },
  stack: {
    qr: false,
    fields: ['headline', 'second', 'address'],
    text: { ...BADGE_TEXT, en: ['DON’T PANIC', '', SITE] },
  },
  qr: {
    qr: true,
    fields: ['headline', 'second', 'address'],
    text: { en: ['SCAN ME', '', SITE], 'es-en': ['ESCANÉAME', 'SCAN ME', SITE], 'sl-en': ['SKENIRAJ ME', 'SCAN ME', SITE] },
  },
  line: {
    qr: false,
    fields: ['headline', null, null],
    text: { en: ['DON’T PANIC', '', ''], 'es-en': ['SIN PÁNICO', '', ''], 'sl-en': ['BREZ PANIKE', '', ''] },
  },
};

interface PaperTemplate extends Layout {
  kind: 'paper';
  round: boolean;
  sizes: readonly Size[];
}
export interface Placement {
  sizes: readonly Size[];
  arts: readonly ArtId[];
  /** Centre line and top of the print area on the garment, from the middle of the neck. */
  x: number;
  y: number;
}
interface WearTemplate {
  kind: 'wear';
  limits: 'fabric' | 'thread';
  places: Partial<Record<PlaceId, Placement>>;
}

export const TEMPLATES = {
  'round-logo': {
    kind: 'paper', round: true, qr: false,
    sizes: [[50, 50], [40, 40], [60, 60], [70, 70]],
    fields: ['ringTop', 'ringBottom', 'underLogo'],
    text: BADGE_TEXT,
  },
  'round-qr': {
    kind: 'paper', round: true, qr: true,
    sizes: [[60, 60], [50, 50], [70, 70], [80, 80]],
    fields: ['ringTop', 'ringBottom', null],
    text: { en: ['SCAN ME', SITE, ''], 'es-en': ['ESCANÉAME', 'SCAN ME', ''], 'sl-en': ['SKENIRAJ ME', 'SCAN ME', ''] },
  },
  'table-card': {
    kind: 'paper', round: false, qr: true,
    sizes: [[105, 148], [74, 105]],
    fields: ['headline', 'second', 'venue'],
    text: { en: ['Scan the menu', '', 'Your venue'], 'es-en': ['Escanea la carta', 'Scan the menu', 'Tu local'], 'sl-en': ['Skeniraj meni', 'Scan the menu', 'Tvoj lokal'] },
  },
  'card-side': {
    kind: 'paper', round: false, qr: true,
    sizes: [[85, 55]],
    fields: ['service', 'second', 'address'],
    text: { en: ['Websites and menus', '', SITE], 'es-en': ['Webs y cartas digitales', 'Websites and menus', SITE], 'sl-en': ['Spletne strani in meniji', 'Websites and menus', SITE] },
  },
  tee: {
    kind: 'wear', limits: 'fabric',
    places: {
      front: { sizes: [[280, 350], [240, 300]], arts: ['stack', 'badge', 'qr'], x: 0, y: 85 },
      back: { sizes: [[300, 380], [240, 300]], arts: ['stack', 'badge', 'qr'], x: 0, y: 70 },
      chest: { sizes: [[90, 90], [100, 100]], arts: ['badge', 'stack'], x: 100, y: 120 },
    },
  },
  hoodie: {
    kind: 'wear', limits: 'fabric',
    places: {
      // Stays above the pocket and below the cords.
      front: { sizes: [[260, 260], [220, 220]], arts: ['stack', 'badge', 'qr'], x: 0, y: 120 },
      // Starts below the hood.
      back: { sizes: [[300, 380], [240, 300]], arts: ['stack', 'badge', 'qr'], x: 0, y: 150 },
      chest: { sizes: [[90, 90], [100, 100]], arts: ['badge', 'stack'], x: 105, y: 135 },
    },
  },
  tote: {
    kind: 'wear', limits: 'fabric',
    places: { front: { sizes: [[250, 300], [200, 240]], arts: ['stack', 'badge', 'qr'], x: 0, y: 65 } },
  },
  cap: {
    kind: 'wear', limits: 'thread',
    places: { front: { sizes: [[100, 50], [110, 55]], arts: ['line'], x: 0, y: 42 } },
  },
} satisfies Record<string, PaperTemplate | WearTemplate>;
export type TemplateId = keyof typeof TEMPLATES;
export const TEMPLATE_IDS = Object.keys(TEMPLATES) as TemplateId[];
export const template = (id: TemplateId): PaperTemplate | WearTemplate => TEMPLATES[id];
export const isWear = (id: TemplateId) => template(id).kind === 'wear';

export interface PrintSettings {
  template: TemplateId;
  place: PlaceId;
  art: ArtId;
  size: Size;
  look: LookId;
  fabric: FabricId;
  lang: LangSet;
  /** Large letters, one or two rows. */
  mark: [string, string];
  text: Texts;
  url: string;
  claws: boolean;
  /** Put the mark in the middle of the QR code. */
  qrMark: boolean;
}

export const TEXT_MAX = 60;
export const MARK_MAX = 8;
export const URL_MAX = 300;

/** The active layout and sizes for a template, placement and design. */
export function resolve(id: TemplateId, place: PlaceId, art: ArtId) {
  const t = template(id);
  if (t.kind === 'paper') {
    return { layout: t as Layout, sizes: t.sizes, places: [] as PlaceId[], arts: [] as ArtId[], place, art, spot: null };
  }
  const places = Object.keys(t.places) as PlaceId[];
  const p = places.includes(place) ? place : places[0];
  const spot = t.places[p] as Placement;
  const a = spot.arts.includes(art) ? art : spot.arts[0];
  return { layout: ARTS[a], sizes: spot.sizes, places, arts: [...spot.arts], place: p, art: a, spot };
}

export const DEFAULT_SETTINGS: PrintSettings = {
  template: 'round-logo', place: 'front', art: 'stack', size: [50, 50], look: 'violet', fabric: 'black',
  lang: 'en', mark: ['DNP', '42'], text: [...BADGE_TEXT.en], url: `https://${SITE}`, claws: true, qrMark: true,
};

/**
 * Apply a change and keep the result valid: a new product, placement or design
 * brings its own size, and new starting texts when its text fields differ.
 */
export function change(s: PrintSettings, patch: Partial<PrintSettings>): PrintSettings {
  const next = { ...s, ...patch };
  const before = resolve(s.template, s.place, s.art);
  const now = resolve(next.template, next.place, next.art);
  next.place = now.place;
  next.art = now.art;
  if (!now.sizes.some(([w, h]) => w === next.size[0] && h === next.size[1])) next.size = now.sizes[0];
  if (!patch.text && (next.lang !== s.lang || before.layout.text !== now.layout.text)) {
    next.text = [...now.layout.text[next.lang]];
  }
  return next;
}

const pick = <T extends string>(v: unknown, all: readonly T[], fallback: T): T =>
  all.includes(v as T) ? (v as T) : fallback;
const str = (v: unknown, max: number, fallback: string) => (typeof v === 'string' ? v.slice(0, max) : fallback);

/** Read pasted settings. Anything unknown falls back to a default, so a bad paste cannot break the page. */
export function parseSettings(json: string): PrintSettings | null {
  let o: Record<string, unknown>;
  try {
    const v: unknown = JSON.parse(json);
    if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
    o = v as Record<string, unknown>;
  } catch {
    return null;
  }
  const d = DEFAULT_SETTINGS;
  const id = pick(o.template, TEMPLATE_IDS, d.template);
  const r = resolve(id, pick(o.place, ['front', 'back', 'chest'], d.place), pick(o.art, Object.keys(ARTS) as ArtId[], d.art));
  const lang = pick(o.lang, LANG_SETS, d.lang);
  const size = Array.isArray(o.size) ? o.size : [];
  const mark = Array.isArray(o.mark) ? o.mark : d.mark;
  const text = Array.isArray(o.text) ? o.text : r.layout.text[lang];
  return {
    template: id, place: r.place, art: r.art, lang,
    size: r.sizes.find(([w, h]) => w === size[0] && h === size[1]) ?? r.sizes[0],
    look: pick(o.look, LOOK_IDS, d.look),
    fabric: pick(o.fabric, FABRIC_IDS, d.fabric),
    mark: [str(mark[0], MARK_MAX, ''), str(mark[1], MARK_MAX, '')],
    text: [str(text[0], TEXT_MAX, ''), str(text[1], TEXT_MAX, ''), str(text[2], TEXT_MAX, '')],
    url: str(o.url, URL_MAX, d.url),
    claws: typeof o.claws === 'boolean' ? o.claws : d.claws,
    qrMark: typeof o.qrMark === 'boolean' ? o.qrMark : d.qrMark,
  };
}
