export type PublicWebResult = { title: string; url: string; excerpt: string };

function decodeXml(value: string): string {
  return value
    .replace(/<!\\[CDATA\\[([\\s\\S]*?)\\]\\]>/g, "$1")
    .replace(/&#(x[0-9a-f]+|[0-9]+);/gi, (_match, code: string) => {
      const point = code[0].toLowerCase() === "x" ? parseInt(code.slice(1), 16) : parseInt(code, 10);
      return Number.isFinite(point) && point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : "";
    })
    .replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">");
}

function tag(item: string, name: string): string {
  const match = item.match(new RegExp("<" + name + "(?:\\\\s[^>]*)?>([\\\\s\\\\S]*?)</" + name + ">", "i"));
  return match ? decodeXml(match[1]).replace(/<[^>]*>/g, " ").replace(/\\s+/g, " ").trim() : "";
}

export function parseSearchRss(xml: string): PublicWebResult[] {
  const items = [...xml.matchAll(/<item(?:\\s[^>]*)?>([\\s\\S]*?)<\\/item>/gi)];
  const results: PublicWebResult[] = [];
  for (const match of items) {
    const item = match[1];
    const title = tag(item, "title").slice(0, 240);
    const rawUrl = tag(item, "link");
    const excerpt = tag(item, "description").slice(0, 1600);
    if (!title || !rawUrl || !excerpt) continue;
    try {
      const url = new URL(rawUrl);
      if (url.protocol !== "https:" || !url.hostname || url.hostname === "www.bing.com") continue;
      results.push({ title, url: url.toString(), excerpt });
    } catch { /* Ignore malformed search results. */ }
    if (results.length >= 5) break;
  }
  return results;
}

export async function searchPublicWeb(query: string): Promise<PublicWebResult[]> {
  const params = new URLSearchParams({ format: "rss", q: query.slice(0, 400), count: "5", setlang: "en" });
  const response = await fetch("https://www.bing.com/search?" + params.toString(), {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; ZULU-AI-Research/1.0)", Accept: "application/rss+xml, application/xml, text/xml" },
    signal: AbortSignal.timeout(10000), cache: "no-store"
  });
  if (!response.ok) throw new Error("Public web search is temporarily unavailable.");
  return parseSearchRss(await response.text());
}
