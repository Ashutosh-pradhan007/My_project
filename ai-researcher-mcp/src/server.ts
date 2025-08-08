import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { JSDOM } from "jsdom";
import TurndownService from "turndown";
import { Readability } from "@mozilla/readability";
import { load } from "cheerio";
import pdf from "pdf-parse/lib/pdf-parse.js";
import { z } from "zod";

const turndown = new TurndownService({ headingStyle: "atx" });

async function fetchBuffer(url: string): Promise<Buffer> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status} ${res.statusText}`);
  const arrayBuf = await res.arrayBuffer();
  return Buffer.from(arrayBuf);
}

async function fetchText(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status} ${res.statusText}`);
  return await res.text();
}

const server = new McpServer({ name: "ai-researcher-mcp", version: "1.0.0" });

// Readable page tool
server.registerTool(
  "readable_page",
  {
    title: "Readable Page Extractor",
    description: "Extract clean article-like content from any URL and return Markdown.",
    inputSchema: { url: z.string().url() }
  },
  async ({ url }) => {
    const html = await fetchText(url);
    const dom = new JSDOM(html, { url });
    const reader = new Readability(dom.window.document);
    const article = reader.parse();
    const contentHtml = article?.content ?? dom.window.document.body.innerHTML;
    const markdown = turndown.turndown(contentHtml);
    const title = article?.title || dom.window.document.title || url;
    const text = `# ${title}\n\n${markdown}`;
    return { content: [{ type: "text", text }] };
  }
);

// Scrape tool
server.registerTool(
  "scrape",
  {
    title: "CSS Selector Scraper",
    description: "Scrape a page using CSS selectors and return text matches per selector.",
    inputSchema: { url: z.string().url(), selectors: z.array(z.string()).min(1) }
  },
  async ({ url, selectors }) => {
    const html = await fetchText(url);
    const $ = load(html);
    const result: Record<string, string[]> = {};
    for (const sel of selectors) {
      result[sel] = $(sel).map((_, el) => $(el).text().trim()).get();
    }
    return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
  }
);

// YouTube transcript tool
server.registerTool(
  "youtube_transcript",
  {
    title: "YouTube Transcript",
    description: "Fetch the transcript for a YouTube video by ID or URL.",
    inputSchema: { idOrUrl: z.string() }
  },
  async ({ idOrUrl }) => {
    const idMatch = idOrUrl.match(/[?&]v=([^&]+)/) || idOrUrl.match(/[\/:]([A-Za-z0-9_-]{11})(?:\?|$)/);
    const videoId = (idMatch ? idMatch[1] : idOrUrl) as string;
    const { YoutubeTranscript } = await import("youtube-transcript");
    const transcript = await YoutubeTranscript.fetchTranscript(videoId);
    const lines = transcript.map((t: any) => t.text).join(" ");
    return { content: [{ type: "text", text: lines }] };
  }
);

// PDF to text tool
server.registerTool(
  "pdf_to_text",
  {
    title: "PDF to Text",
    description: "Download a PDF from a URL and extract text.",
    inputSchema: { url: z.string().url() }
  },
  async ({ url }) => {
    const buf = await fetchBuffer(url);
    const data: any = await pdf(buf as any);
    return { content: [{ type: "text", text: data.text || "" }] };
  }
);

// DuckDuckGo web search
server.registerTool(
  "web_search",
  {
    title: "Web Search (DuckDuckGo)",
    description: "Search the web and return top results (title, url, snippet).",
    inputSchema: { q: z.string().min(1), max: z.number().int().min(1).max(25).optional() }
  },
  async ({ q, max = 8 }) => {
    const params = new URLSearchParams({ q });
    const res = await fetch(`https://duckduckgo.com/html?${params.toString()}`);
    const html = await res.text();
    const $ = load(html);
    const items: Array<{ title: string; url: string; snippet: string }> = [];
    $("a.result__a").each((_, el) => {
      const title = $(el).text();
      const url = $(el).attr("href") || "";
      const snippet = $(el).parent().find(".result__snippet").text();
      if (title && url) items.push({ title, url, snippet });
    });
    const text = JSON.stringify(items.slice(0, max), null, 2);
    return { content: [{ type: "text", text }] };
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
