// 纯函数：解析谷歌页面、判断能不能用。浏览器和测试共用。

// 去掉标签、还原实体（含 &#231; &#xE7; 这种数字实体）
function textOf(s) {
  return s
    .replace(/<[^>]*>/g, '')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

// 读谷歌「关联地区」页（policies.google.com/country-association-form?hl=en），只认这一个页面。
// 不再用服务条款页兜底：没登录时那里显示的是网络所在地，会把网络地区当成账号地区。
export function parseAccountRegion(html) {
  if (!html) return null;
  const m = html.match(/associated with:\s*<div[^>]*>([\s\S]*?)<\/div>/i);
  if (!m) return null;
  const country = textOf(m[1]);
  if (!country || country.length > 80) return null;
  const e = html.match(/signed in as\s*<b[^>]*>([\s\S]*?)<\/b>/i);
  return { email: e ? textOf(e[1]) : null, country };
}

// 'ok'：读得出；'format'：拿到页面但读不出（谷歌改版等），不能当成「没登录」
export function classifyPage(html) {
  return parseAccountRegion(html) ? 'ok' : 'format';
}

// 不是具体国家的码：未知、Tor、欧盟、联合国、伪地区等
const UNKNOWN = new Set(['XX', 'ZZ', 'T1', 'EU', 'EZ', 'UN', 'QO', 'XA', 'XB', 'AC', 'CP', 'DG', 'EA', 'IC', 'TA', 'CQ']);

// 读 Cloudflare trace 里的 loc=XX；XX、T1 这类「未知 / Tor」算查不到
export function parseTrace(text) {
  const m = (text || '').match(/^loc=([A-Z0-9]{2})$/m);
  return m && !UNKNOWN.has(m[1]) ? m[1] : null;
}

// region：{ codes, partial?: {code: 说明}, workspace?: [code] }
// 返回 'yes' 在名单 / 'partial' 只部分地区 / 'workspace' 只限企业版 / 'no' 不在 / 'unknown' 认不出
export function statusFor(code, region) {
  if (!code || UNKNOWN.has(code)) return 'unknown';
  if (region.codes.includes(code)) return 'yes';
  if (region.partial && code in region.partial) return 'partial';
  if (region.workspace && region.workspace.includes(code)) return 'workspace';
  return 'no';
}

// 统一写法：去重音、& → and、St. → saint、去掉开头的 The、结尾的 SAR / SAR China，只留字母
const norm = (s) => (s || '')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/&/g, ' and ')
  .replace(/\bst\.?\s+/g, 'saint ')
  .replace(/^\s*the\s+/, '')
  .replace(/\s+sar(\s+china)?\s*$/, '')
  .replace(/[^a-z]/g, '');

// 去掉括号说明，例如「Ukraine (supported territories)」
const stripParen = (s) => (s || '').replace(/\(.*?\)/g, '').trim();

// 「Korea, South」这种逗号倒装 → 「South Korea」
const unComma = (s) => {
  const m = (s || '').match(/^([^,]+),\s*(.+)$/);
  return m ? m[2] + ' ' + m[1] : s;
};

// 谷歌页面和 Intl 写法不一致的常见别名（键是 norm 之后的写法）
const ALIASES = {
  macau: 'MO', macao: 'MO', turkey: 'TR', turkiye: 'TR', southkorea: 'KR', northkorea: 'KP',
  republicofkorea: 'KR', democraticpeoplesrepublicofkorea: 'KP',
  czechia: 'CZ', czechrepublic: 'CZ', ivorycoast: 'CI', cotedivoire: 'CI',
  capeverde: 'CV', caboverde: 'CV', burma: 'MM', myanmarburma: 'MM',
  eswatini: 'SZ', swaziland: 'SZ', vatican: 'VA', vaticancity: 'VA', holysee: 'VA',
  russia: 'RU', russianfederation: 'RU', syrianarabrepublic: 'SY',
  palestine: 'PS', palestinianterritories: 'PS', palestinianterritory: 'PS', stateofpalestine: 'PS',
  congobrazzaville: 'CG', congokinshasa: 'CD', democraticrepublicofthecongo: 'CD', congodrc: 'CD',
  republicofthecongo: 'CG', congorepublic: 'CG', usvirginislands: 'VI', virginislandsus: 'VI',
  britishvirginislands: 'VG', virginislandsbritish: 'VG', easttimor: 'TL',
  macedonia: 'MK', macedoniafyrom: 'MK', northmacedonia: 'MK',
  hongkong: 'HK', taiwan: 'TW', unitedstatesofamerica: 'US', usa: 'US', uk: 'GB',
  mainlandchina: 'CN', republicofcyprus: 'CY', southgeorgia: 'GS', heardisland: 'HM',
  heardislandandmcdonaldislands: 'HM', falklandislands: 'FK',
  saintvincentandthegrenadines: 'VC', sainthelena: 'SH',
  southgeorgiaandthesouthsandwichislands: 'GS', unitedstatesminoroutlyingislands: 'UM',
  bonairesinteustatiusandsaba: 'BQ',
};

let TABLE = null;
function table() {
  if (TABLE) return TABLE;
  // 用没有原型的对象，避免 constructor、toString 这类词查出怪结果
  TABLE = Object.assign(Object.create(null), ALIASES);
  const dn = new Intl.DisplayNames(['en'], { type: 'region' });
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (const x of A) for (const y of A) {
    const code = x + y;
    if (UNKNOWN.has(code)) continue;
    let name;
    try { name = dn.of(code); } catch { continue; }
    if (!name || name === code) continue;
    // 作废的旧码（DD、YU、FX…）换成现行码
    let canon = code;
    try { canon = new Intl.Locale('und-' + code).region || code; } catch { /* 保持原样 */ }
    if (canon !== code) continue;
    const n = norm(name);
    if (!(n in TABLE)) TABLE[n] = code;
    const short = norm(stripParen(name));
    if (short && !(short in TABLE)) TABLE[short] = code;
  }
  return TABLE;
}

export function nameToCode(name) {
  const t = table();
  for (const v of [name, stripParen(name), unComma(name), unComma(stripParen(name)), (name || '').replace(/[()]/g, ' ')]) {
    const n = norm(v);
    if (n && t[n] && !UNKNOWN.has(t[n])) return t[n];
  }
  return null;
}
