# Install getgemini-region-mcp (instructions for AI agents)

This MCP server needs no API key, account or environment variables. It uses stdio transport and requires Node.js 18 or later.

## Option 1: run straight from GitHub (works today)

Add this to the MCP settings file (for Cline: `cline_mcp_settings.json`):

```json
{
  "mcpServers": {
    "getgemini-region": {
      "command": "npx",
      "args": ["-y", "git+https://github.com/lixiaofei162-code/getgemini-region-mcp.git"]
    }
  }
}
```

## Option 2: clone and run locally

```bash
git clone https://github.com/lixiaofei162-code/getgemini-region-mcp.git
cd getgemini-region-mcp
npm install
```

Then configure the server with the absolute path to `src/server.js`:

```json
{
  "mcpServers": {
    "getgemini-region": {
      "command": "node",
      "args": ["/absolute/path/to/getgemini-region-mcp/src/server.js"]
    }
  }
}
```

## Check that it works

Ask: "Can a Google account in Hong Kong use Antigravity?" The `check_region_availability` tool should answer from Google's official lists.

Tools: `check_region_availability`, `check_network_location`, `get_region_change_guide`, `get_tools_and_links`. Every tool accepts `lang` (`en` or `zh`).
