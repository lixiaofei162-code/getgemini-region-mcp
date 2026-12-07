// 4 个工具的实际逻辑（纯函数为主，方便测试）。服务入口在 server.js。
import { REGIONS } from './regions.js';
import { nameToCode, parseTrace, statusFor } from './lib.js';

const SITE = 'https://getgemini.net/';
const GUIDE_URL = 'https://getgemini.net/chongzhi/zhanghao-diqu/';
const ERROR_URL = 'https://getgemini.net/chongzhi/diqu-buzhichi/';
const PRO_URL = 'https://getgemini.net/chongzhi/google-ai-pro-kaitong/';
const PLANS_URL = 'https://getgemini.net/dingyue/';
const EXTENSION_URL = 'https://chromewebstore.google.com/detail/fgjofeeiinikkfcigbbfabdkdojoehjl';
const FORM_URL = 'https://policies.google.com/country-association-form';
const TERMS_URL = 'https://policies.google.com/terms';
const PLAY_URL = 'https://support.google.com/googleplay/answer/7431675';
const FAMILY_URL = 'https://support.google.com/googleone/answer/9004015';
const TRACE_URL = 'https://1.1.1.1/cdn-cgi/trace';

const PRODUCTS = {
  antigravity: { label: 'Google Antigravity', source: 'https://antigravity.google/docs/faq' },
  gemini_app: { label: 'Gemini app (gemini.google.com)', source: 'https://support.google.com/gemini/answer/13575153' },
};

const isZh = (lang) => String(lang || '').toLowerCase().startsWith('zh');

// 中文常用叫法（Intl 的中文名有些是全称，例如「中国香港特别行政区」）
const ZH_ALIASES = {
  香港: 'HK', 中国香港: 'HK', 澳门: 'MO', 中国澳门: 'MO', 台湾: 'TW', 中国台湾: 'TW',
  中国: 'CN', 中国大陆: 'CN', 大陆: 'CN', 内地: 'CN', 美国: 'US', 英国: 'GB', 韩国: 'KR', 南韩: 'KR',
  朝鲜: 'KP', 北韩: 'KP', 俄罗斯: 'RU', 越南: 'VN', 新加坡: 'SG', 马来西亚: 'MY', 日本: 'JP',
};

let ZH_TABLE = null;
function zhTable() {
  if (ZH_TABLE) return ZH_TABLE;
  ZH_TABLE = Object.assign(Object.create(null), ZH_ALIASES);
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (const loc of ['zh-Hans', 'zh-Hant']) {
    const dn = new Intl.DisplayNames([loc], { type: 'region' });
    for (const x of A) for (const y of A) {
      const code = x + y;
      let name;
      try { name = dn.of(code); } catch { continue; }
      if (!name || name === code) continue;
      const key = name.replace(/\s+/g, '');
      if (!(key in ZH_TABLE)) ZH_TABLE[key] = code;
    }
  }
  return ZH_TABLE;
}

// 国家码、英文名、中文名 → 两位国家码；认不出返回 null
export function resolveRegion(input) {
  const s = String(input || '').trim();
  if (!s) return null;
  if (/^[A-Za-z]{2}$/.test(s)) {
    const code = s.toUpperCase();
    return displayName(code, 'en') !== code ? code : null;
  }
  if (/[一-鿿]/.test(s)) {
    const t = zhTable();
    const key = s.replace(/\s+/g, '');
    return t[key] || null;
  }
  return nameToCode(s);
}

function displayName(code, lang) {
  try {
    return new Intl.DisplayNames([isZh(lang) ? 'zh-Hans' : 'en'], { type: 'region' }).of(code) || code;
  } catch {
    return code;
  }
}

const STATUS_TEXT = {
  en: {
    yes: 'Available',
    partial: 'Partly available (only some territories)',
    workspace: 'Only for Google Workspace (business/school) accounts',
    no: 'Not available',
    unknown: 'Unknown region',
  },
  zh: {
    yes: '能用',
    partial: '部分地区能用',
    workspace: '只限企业或学校账号（Google Workspace）',
    no: '不能用',
    unknown: '认不出这个地区',
  },
};

function statusLines(code, lang) {
  const zh = isZh(lang);
  const words = zh ? STATUS_TEXT.zh : STATUS_TEXT.en;
  const out = {};
  const lines = [];
  for (const [key, p] of Object.entries(PRODUCTS)) {
    const st = code ? statusFor(code, REGIONS[key]) : 'unknown';
    out[key] = st;
    let line = `- ${p.label}: ${words[st]}`;
    if (st === 'partial' && REGIONS[key].partial[code]) line += ` (${REGIONS[key].partial[code]})`;
    lines.push(line);
  }
  return { statuses: out, lines };
}

function sourcesBlock(lang) {
  const zh = isZh(lang);
  return [
    zh ? `名单来源（核对日期 ${REGIONS.checked}，以谷歌最新公布为准）：` : `Official lists (last checked ${REGIONS.checked}; Google may update them):`,
    ...Object.values(PRODUCTS).map((p) => `- ${p.label}: ${p.source}`),
  ].join('\n');
}

// 某个地区能不能用 Gemini 网页版、Antigravity
export function checkAvailability(region, lang = 'en') {
  const zh = isZh(lang);
  const code = resolveRegion(region);
  const { statuses, lines } = statusLines(code, lang);
  const head = code
    ? (zh ? `地区：${displayName(code, lang)}（${code}）` : `Region: ${displayName(code, lang)} (${code})`)
    : (zh ? `认不出「${region}」，请换成国家或地区的英文名或两位代码（例如 US、JP）。` : `Could not recognize "${region}". Try an English country name or a 2-letter code such as US or JP.`);
  const note = zh
    ? `谷歌按「谷歌账号关联的国家或地区」判断能不能用，不是按网络所在地。不知道账号关联的是哪里：打开 ${FORM_URL} 查看，或装我们的免费 Chrome 插件一键检测：${EXTENSION_URL}`
    : `Google decides access by the country associated with your Google account, not by your network location. To see your account's country, open ${FORM_URL} while signed in, or use our free Chrome extension: ${EXTENSION_URL}`;
  const text = [head, ...lines, '', note, '', sourcesBlock(lang)].join('\n');
  return { code, ...statuses, text };
}

// 网络所在地（Cloudflare 公共 trace，只取国家码，不回显 IP）
export async function networkLocation({ fetchImpl = globalThis.fetch, lang = 'en' } = {}) {
  const zh = isZh(lang);
  let code = null;
  let failed = false;
  try {
    const res = await fetchImpl(TRACE_URL, { signal: AbortSignal.timeout(8000) });
    if (res.ok) code = parseTrace(await res.text());
    else failed = true;
  } catch {
    failed = true;
  }
  const reminder = zh
    ? `提醒：这只是网络所在地。谷歌判断 Gemini 和 Antigravity 能不能用，看的是谷歌账号关联的国家或地区。查账号地区：${FORM_URL} ，或用 Chrome 插件 ${EXTENSION_URL}`
    : `Note: this is only your network location. Google decides Gemini and Antigravity access by the country associated with your Google account. Check your account country at ${FORM_URL} or with our Chrome extension: ${EXTENSION_URL}`;
  if (!code) {
    const msg = failed
      ? (zh ? '暂时查不到网络所在地（网络请求失败），请稍后再试。' : 'Could not reach the location service right now. Please try again later.')
      : (zh ? '查不出网络所在地（服务没有返回具体国家）。' : 'The location service did not return a specific country.');
    return { code: null, antigravity: 'unknown', gemini_app: 'unknown', text: [msg, '', reminder].join('\n') };
  }
  const { statuses, lines } = statusLines(code, lang);
  const head = zh
    ? `你的网络目前显示在：${displayName(code, lang)}（${code}）。如果账号关联的也是这里：`
    : `Your network currently appears to be in: ${displayName(code, lang)} (${code}). If your Google account is associated with the same country:`;
  return { code, ...statuses, text: [head, ...lines, '', reminder, '', sourcesBlock(lang)].join('\n') };
}

// 谷歌账号地区不对时，怎么按官方流程申请更正（内容与 getgemini.net 攻略页一致）
export function regionChangeGuide(lang = 'en') {
  if (isZh(lang)) {
    return `# 谷歌账号关联地区不对，怎样申请更正

适用情况：搬了家，或者账号记录的地区和你实际居住的地方不一致。如果记录是对的、只是当地暂未开放，请以当地能用的方案为准。

1. 确认邮箱：登录要用的谷歌个人账号，点右上角头像核对完整邮箱。同时登录多个账号时要特别注意。
2. 查当前地区：登录状态下打开 ${FORM_URL} 或 ${TERMS_URL} 查看。网页显示中文、结算显示美元，都不能说明账号归属地。也可以用我们的 Chrome 插件一键检测：${EXTENSION_URL}
3. 对照名单：用 check_region_availability 工具查这个地区能不能用 Gemini 和 Antigravity。
4. 提交更正：打开 ${FORM_URL} ，核对登录邮箱，选择你实际居住的国家或地区；页面要求选州或填写原因时，按自己的真实情况填写，再提交。
5. 提交以后：页面会显示已收到申请和你申请的地区，之后等谷歌的审核邮件。批准邮件会分别列出之前和当前的地区。谷歌负责审核，处理时间以谷歌为准。
6. 核对结果：收到结果后，用同一个邮箱回到 ${TERMS_URL} 核对，再重新打开 Gemini 或 Antigravity。收到拒绝或补充资料的邮件，按邮件要求处理。

注意：
- Google Play 商店的国家是另一项设置，和谷歌账号关联地区分开；Play 的国家按谷歌说明一年只能改一次：${PLAY_URL}
- 谷歌家庭共享要求成员和管理员住在同一个国家或地区：${FAMILY_URL}
- 打开 Gemini 直接提示地区不支持，先看排查步骤：${ERROR_URL}

完整图文攻略（含提交页和批准邮件截图）：${GUIDE_URL}`;
  }
  return `# How to correct the country associated with your Google account

Use this when you have moved, or when the country on your account does not match where you actually live. If the record is correct and the service is simply not offered there yet, use the options available in your country.

1. Confirm the account: sign in to the personal Google account you want to use and check the full email under your profile picture, especially if several accounts are signed in.
2. See the current country: while signed in, open ${FORM_URL} or ${TERMS_URL}. The page language or a USD price does not tell you the account country. Our Chrome extension can check it in one click: ${EXTENSION_URL}
3. Compare with the official lists: use the check_region_availability tool to see whether that country can use Gemini and Antigravity.
4. Submit the correction: open ${FORM_URL}, confirm the signed-in email, choose the country where you actually live, fill in the state or reason if asked, and submit.
5. After submitting: the page confirms the request and the country you asked for. Wait for Google's email; an approval lists the previous and the current country. Google reviews each request and sets the timing.
6. Verify: once you hear back, check ${TERMS_URL} again with the same email, then reopen Gemini or Antigravity. If Google rejects the request or asks for more information, follow the email.

Notes:
- The Google Play country is a separate setting from the account country. Google says the Play country can be changed only once every 12 months: ${PLAY_URL}
- Google One family sharing requires members and the family manager to live in the same country: ${FAMILY_URL}
- If Gemini shows a "not available in your country" message, see the troubleshooting steps: ${ERROR_URL}

Full illustrated guide (Chinese, with screenshots of the request page and approval email): ${GUIDE_URL}`;
}

// 我们的插件和网站
export function aboutGetgemini(lang = 'en') {
  if (isZh(lang)) {
    return `# getgemini.net 的工具和链接

- 免费 Chrome 插件「Region Checker for Antigravity & Gemini」：一键查看浏览器里登录的谷歌账号关联哪个地区，对照官方名单判断能不能用 Antigravity 和 Gemini。账号信息只在你自己的浏览器里读，不发给我们。${EXTENSION_URL}
- 谷歌账号地区查询与更正攻略：${GUIDE_URL}
- Gemini 提示「不支持你所在的地区」怎么排查：${ERROR_URL}
- Google AI Pro 怎么开通：${PRO_URL}
- getgemini.net：Google 个人账号会员开通服务，会员方案见 ${PLANS_URL}
- 网站首页：${SITE}`;
  }
  return `# Tools and links from getgemini.net

- Free Chrome extension "Region Checker for Antigravity & Gemini": checks which country your signed-in Google account is associated with and compares it with Google's official lists for Antigravity and Gemini. Your account details are read only in your own browser and are not sent to us. ${EXTENSION_URL}
- Guide to checking and correcting your Google account country (Chinese): ${GUIDE_URL}
- Troubleshooting "Gemini isn't available in your country" (Chinese): ${ERROR_URL}
- How to get Google AI Pro (Chinese): ${PRO_URL}
- getgemini.net: Google AI membership activation for your own personal Google account. Plans: ${PLANS_URL}
- Website: ${SITE}`;
}
