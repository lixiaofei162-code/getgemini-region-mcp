import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  resolveRegion,
  checkAvailability,
  networkLocation,
  regionChangeGuide,
  aboutGetgemini,
} from '../src/tools.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

test('识别国家码、英文名、中文名', () => {
  assert.equal(resolveRegion('US'), 'US');
  assert.equal(resolveRegion('us'), 'US');
  assert.equal(resolveRegion('United States'), 'US');
  assert.equal(resolveRegion('美国'), 'US');
  assert.equal(resolveRegion('香港'), 'HK');
  assert.equal(resolveRegion('Hong Kong'), 'HK');
  assert.equal(resolveRegion('日本'), 'JP');
  assert.equal(resolveRegion('台湾'), 'TW');
  assert.equal(resolveRegion('not a country'), null);
  assert.equal(resolveRegion(''), null);
});

test('香港：Gemini 网页版能用，Antigravity 不能用', () => {
  const r = checkAvailability('HK');
  assert.equal(r.code, 'HK');
  assert.equal(r.antigravity, 'no');
  assert.equal(r.gemini_app, 'yes');
});

test('美国两边都能用', () => {
  const r = checkAvailability('United States');
  assert.equal(r.antigravity, 'yes');
  assert.equal(r.gemini_app, 'yes');
});

test('中国大陆 Gemini 只限企业版，乌克兰 Antigravity 只部分地区', () => {
  assert.equal(checkAvailability('CN').gemini_app, 'workspace');
  assert.equal(checkAvailability('UA').antigravity, 'partial');
});

test('认不出的地区返回 unknown，不报错', () => {
  const r = checkAvailability('Atlantis');
  assert.equal(r.code, null);
  assert.equal(r.antigravity, 'unknown');
  assert.match(r.text, /Atlantis/);
});

test('结果文字带官方来源和名单核对日期', () => {
  const r = checkAvailability('JP', 'en');
  assert.match(r.text, /antigravity\.google\/docs\/faq/);
  assert.match(r.text, /support\.google\.com\/gemini\/answer\/13575153/);
  assert.match(r.text, /2026-12-02/);
});

test('网络所在地：读 Cloudflare trace', async () => {
  const fakeFetch = async () => ({ ok: true, text: async () => 'ip=1.2.3.4\nloc=JP\ncolo=NRT\n' });
  const r = await networkLocation({ fetchImpl: fakeFetch, lang: 'en' });
  assert.equal(r.code, 'JP');
  assert.equal(r.antigravity, 'yes');
  // 不把 IP 原样回显
  assert.doesNotMatch(r.text, /1\.2\.3\.4/);
  // 要提醒：判断以账号地区为准，不是网络地区
  assert.match(r.text, /account/i);
});

test('网络所在地：未知或出错不崩', async () => {
  const unknown = await networkLocation({ fetchImpl: async () => ({ ok: true, text: async () => 'loc=XX\n' }) });
  assert.equal(unknown.code, null);
  const failed = await networkLocation({ fetchImpl: async () => { throw new Error('offline'); } });
  assert.equal(failed.code, null);
  assert.ok(failed.text.length > 0);
});

test('切换地区攻略：官方表单、按实际居住地、链到攻略页', () => {
  for (const lang of ['zh', 'en']) {
    const t = regionChangeGuide(lang);
    assert.match(t, /policies\.google\.com\/country-association-form/);
    assert.match(t, /getgemini\.net\/chongzhi\/zhanghao-diqu\//);
  }
  assert.match(regionChangeGuide('zh'), /实际居住/);
  assert.match(regionChangeGuide('en'), /actually live/i);
});

test('介绍：插件商店链接和网站', () => {
  for (const lang of ['zh', 'en']) {
    const t = aboutGetgemini(lang);
    assert.match(t, /chromewebstore\.google\.com\/detail\/fgjofeeiinikkfcigbbfabdkdojoehjl/);
    assert.match(t, /https:\/\/getgemini\.net\//);
  }
});

// 对外文字红线 + 不泄漏隐私：扫所有自己写的文件
function ownFiles(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    if (['node_modules', '.git', 'package-lock.json'].includes(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...ownFiles(p));
    else out.push(p);
  }
  return out;
}

test('对外文字没有禁用词，也没有个人信息', () => {
  const banned = [/vpn/i, /翻墙/, /梯子/, /国内/, /崇祯/, /\/Users\//, /kaze/i, /li1320/i, /lixiaofei/i, /lawjsph/i, /@gmail\.com/i, /陈小饭/];
  for (const f of ownFiles(ROOT)) {
    if (f.endsWith('tools.test.mjs')) continue;
    // 老板 12-07 定仓库放在这个 GitHub 账号，只放行这一个仓库地址
    const t = readFileSync(f, 'utf8').replaceAll('github.com/lixiaofei162-code/getgemini-region-mcp', 'github.com/REPO')
      .replaceAll('github:lixiaofei162-code/getgemini-region-mcp', 'github:REPO')
      .replaceAll('servers/lixiaofei162-code/getgemini-region-mcp', 'servers/REPO');
    for (const b of banned) assert.doesNotMatch(t, b, `${f} 含有 ${b}`);
  }
});

test('中文里网址后面不能紧跟中文标点（会被当成网址的一部分）', () => {
  const texts = [checkAvailability('HK', 'zh').text, regionChangeGuide('zh'), aboutGetgemini('zh')];
  for (const t of texts) assert.doesNotMatch(t, /https?:\/\/[^\s]*[，。；）、]/);
});
