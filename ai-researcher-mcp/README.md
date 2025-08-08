# AI Researcher MCP

A plug-and-play MCP server that turns any AI agent into a powerful research assistant. It adds tools for:

- Readable article extraction (to Markdown)
- Web scraping via CSS selectors
- DuckDuckGo web search (no API key)
- YouTube transcript fetching
- PDF-to-text from URL

Built for hackathon demos: clean output, zero API keys, and easy integration with any MCP-compatible client (Puch, Claude Desktop, Cline, OpenRouter MCP, etc.).

## Quick start

```bash
# install
npm install

# build
npm run build

# run (stdio MCP server)
npm start
```

## Use with Puch AI (MCP)

Add this server to your MCP configuration. Many clients accept a JSON block like the following (adjust path if needed):

```json
{
  "mcpServers": {
    "ai-researcher-mcp": {
      "command": "node",
      "args": ["/workspace/ai-researcher-mcp/dist/server.js"],
      "env": {}
    }
  }
}
```

Restart the client and enable the tools. You’ll see the following tool names:

- readable_page
- scrape
- web_search
- youtube_transcript
- pdf_to_text

## Tool reference

### readable_page
- Input: `{ "url": string }`
- Output: Markdown of the main article content. Great for summarization and note-taking.

### scrape
- Input: `{ "url": string, "selectors": string[] }`
- Output: JSON mapping each selector to an array of text matches.

### web_search
- Input: `{ "q": string, "max?": number }`
- Output: Array of `{ title, url, snippet }`.

### youtube_transcript
- Input: `{ "idOrUrl": string }`
- Output: Full transcript text when available.

### pdf_to_text
- Input: `{ "url": string }`
- Output: Extracted text of the PDF.

## Why this wins hackathons

- Zero-config web research stack that works out of the box in any MCP client
- Clean, Markdown-first outputs ideal for LLM summarization
- Covers 90% of real research tasks: search → open → extract → cite
- No paid APIs required; all demos run offline/edge-friendly

## Dev

```bash
npm run dev
```

## License

MIT