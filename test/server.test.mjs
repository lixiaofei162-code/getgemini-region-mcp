// 端到端：像 Claude 桌面版那样，用标准输入输出启动服务，列出工具并调用
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const SERVER = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'server.js');

test('启动服务、列出 4 个工具、能调用', async () => {
  const client = new Client({ name: 'test', version: '0.0.0' });
  await client.connect(new StdioClientTransport({ command: process.execPath, args: [SERVER] }));
  try {
    const { tools } = await client.listTools();
    assert.deepEqual(tools.map((t) => t.name).sort(), [
      'check_network_location',
      'check_region_availability',
      'get_region_change_guide',
      'get_tools_and_links',
    ]);
    for (const t of tools) assert.ok(t.description && t.description.length > 30, `${t.name} 缺说明`);

    const r = await client.callTool({ name: 'check_region_availability', arguments: { region: '香港', lang: 'zh' } });
    const text = r.content[0].text;
    assert.match(text, /Antigravity/);
    assert.match(text, /HK/);

    const g = await client.callTool({ name: 'get_region_change_guide', arguments: {} });
    assert.match(g.content[0].text, /country-association-form/);
  } finally {
    await client.close();
  }
});
