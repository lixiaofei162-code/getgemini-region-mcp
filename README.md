# Gemini & Antigravity Region Checker (MCP server)

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-lixiaofei162-code-getgemini-region-mcp-1707fccb/badge.svg)](https://www.tensorblock.co/mcp/servers/github-lixiaofei162-code-getgemini-region-mcp-1707fccb)

An MCP server that answers one question for your AI assistant: **can my Google account use Gemini and Google Antigravity in my country, and if the country on my account is wrong, how do I correct it?**

Made by [getgemini.net](https://getgemini.net/).

## Tools

| Tool | What it does |
|---|---|
| `check_region_availability` | Checks a country or region (code like `US`, English name like `Hong Kong`, or Chinese name like `香港`) against Google's official lists for the Gemini app and Google Antigravity. |
| `check_network_location` | Shows which country your network connection appears to be in, and whether that country is on the lists. Only the country code is used; your IP address is not returned or stored. |
| `get_region_change_guide` | Step-by-step instructions for checking your Google account's associated country and requesting a correction through Google's official form, plus what to expect after submitting. |
| `get_tools_and_links` | Links to our free Chrome extension that checks your signed-in account's country in one click, and to the full illustrated guides. |

Every tool accepts `lang`: `en` (default) or `zh` (Simplified Chinese).

**Good to know:** Google decides Gemini and Antigravity access by the **country associated with your Google account**, not by your network location. An MCP server cannot read your Google account, so to see your account's country use the [Chrome extension](https://chromewebstore.google.com/detail/fgjofeeiinikkfcigbbfabdkdojoehjl) or open https://policies.google.com/country-association-form while signed in.

## Install

Requires Node.js 18 or later.

### Claude Desktop

Add this to `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "getgemini-region": {
      "command": "npx",
      "args": ["-y", "github:lixiaofei162-code/getgemini-region-mcp"]
    }
  }
}
```

### Claude Code

```bash
claude mcp add getgemini-region -- npx -y github:lixiaofei162-code/getgemini-region-mcp
```

### Cursor, Windsurf, VS Code and other MCP clients

Use the same command: `npx -y github:lixiaofei162-code/getgemini-region-mcp` (stdio transport).

## Glama

<a href="https://glama.ai/mcp/servers/lixiaofei162-code/getgemini-region-mcp">
  <img width="380" height="200" src="https://glama.ai/mcp/servers/lixiaofei162-code/getgemini-region-mcp/badges/card.svg" alt="getgemini-region-mcp MCP server" />
</a>

You can browse the server's tools and check its quality score on [Glama](https://glama.ai/mcp/servers/lixiaofei162-code/getgemini-region-mcp), and try it online with [MCP Inspector](https://glama.ai/mcp/inspector).

## Example prompts

- "Can I use Antigravity if my Google account is in Hong Kong?"
- "Which country does my network show up in, and can I use Gemini there?"
- "I moved to Japan but my Google account still shows my old country. How do I fix it?"

## Data and privacy

- No account, API key or sign-in needed.
- Nothing is sent to getgemini.net.
- Only `check_network_location` makes a network request, to Cloudflare's public endpoint `https://1.1.1.1/cdn-cgi/trace`, and keeps only the 2-letter country code.
- The availability lists are bundled in the package (sources: [Antigravity FAQ](https://antigravity.google/docs/faq), [Gemini app availability](https://support.google.com/gemini/answer/13575153)). Google may update them; the date they were last checked is shown in every answer.

## Development

```bash
npm install
npm test
```

## 中文说明

这是一个 MCP 工具，装进 Claude、Cursor 等 AI 工具后，可以直接在对话里问：

- 某个国家或地区的谷歌账号能不能用 Gemini 网页版和 Antigravity（按谷歌官方名单）；
- 现在的网络显示在哪个国家；
- 谷歌账号关联地区不对时，怎样按谷歌官方表单申请更正。

谷歌按「谷歌账号关联的国家或地区」判断能不能用，不看网络所在地。查自己账号关联的地区，可以用我们的免费 Chrome 插件：https://chromewebstore.google.com/detail/fgjofeeiinikkfcigbbfabdkdojoehjl

完整图文攻略：https://getgemini.net/chongzhi/zhanghao-diqu/

## License

MIT
