#!/usr/bin/env node
// getgemini-region-mcp：MCP 服务入口（标准输入输出）
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { checkAvailability, networkLocation, regionChangeGuide, aboutGetgemini } from './tools.js';

const VERSION = '0.1.0';
const lang = z.enum(['en', 'zh']).optional()
  .describe('Reply language: "en" (default) or "zh" for Simplified Chinese. Use "zh" when the user writes in Chinese.');
const reply = (text) => ({ content: [{ type: 'text', text }] });

const server = new McpServer({ name: 'getgemini-region', version: VERSION });

server.registerTool('check_region_availability', {
  title: 'Can this country use Gemini and Antigravity?',
  description: 'Check whether a Google account associated with a given country or region can use the Gemini app (gemini.google.com) and Google Antigravity, based on Google\'s official availability lists. Accepts a 2-letter code (US), an English name (Hong Kong) or a Chinese name (香港).',
  inputSchema: { region: z.string().min(1).describe('Country or region: 2-letter code, English name or Chinese name'), lang },
  annotations: { readOnlyHint: true, openWorldHint: false },
}, async ({ region, lang }) => reply(checkAvailability(region, lang).text));

server.registerTool('check_network_location', {
  title: 'Where does my network appear to be?',
  description: 'Look up which country the current network connection appears to be in (via Cloudflare\'s public trace endpoint) and whether that country is on Google\'s lists for Gemini and Antigravity. Only the country code is used; the IP address is not returned or stored. Note: Google decides access by the Google account\'s associated country, not by network location.',
  inputSchema: { lang },
  annotations: { readOnlyHint: true, openWorldHint: true },
}, async ({ lang }) => reply((await networkLocation({ lang })).text));

server.registerTool('get_region_change_guide', {
  title: 'How to correct your Google account country',
  description: 'Step-by-step instructions, based on Google\'s official country association form, for checking the country associated with a Google account and requesting a correction after a move or when the record is wrong. Includes what to expect after submitting and related rules (Google Play country, family sharing).',
  inputSchema: { lang },
  annotations: { readOnlyHint: true, openWorldHint: false },
}, async ({ lang }) => reply(regionChangeGuide(lang)));

server.registerTool('get_tools_and_links', {
  title: 'Region checker extension and guides from getgemini.net',
  description: 'Links to the free "Region Checker for Antigravity & Gemini" Chrome extension (checks the signed-in Google account\'s country in one click), the full illustrated region guides, and getgemini.net Google AI membership plans.',
  inputSchema: { lang },
  annotations: { readOnlyHint: true, openWorldHint: false },
}, async ({ lang }) => reply(aboutGetgemini(lang)));

await server.connect(new StdioServerTransport());
