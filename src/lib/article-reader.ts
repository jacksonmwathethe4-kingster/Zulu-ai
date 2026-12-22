import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import https from "node:https";

const MAX_HTML_BYTES = 1_000_000;
const MAX_ARTICLE_CHARS = 6_000;

export type ReadArticleResult = {
  text: string;
  contentType: string;
  fetchedBytes: number;
};

export function isPublicIpv4(address: string): boolean {
  if (isIP(address) !== 4) return false;
  const parts = address.split(".").map(Number);
  if (parts.length !== 4 || parts.some(part => !Number.isInteger(part) || part < 0 || part > 255)) return false;
  const [a, b, c] = parts;
  if (a === 0 || a === 10 || a === 127 || a >= 224) return false;
  if (a === 100 && b >= 64 && b <= 127) return false;
  if (a === 169 && b === 254) return false;
  if (a === 172 && b >= 16 && b <= 31) return false;
  if (a === 192 && (b === 168 || (b === 0 && c === 0) || (b === 0 && c === 2) || (b === 88 && c === 99) || (b === 0 && c === 0))) return false;
  if (a === 198 && ((b === 18 || b === 19) || (b === 51 && c === 100))) return false;
  if (a === 203 && b === 0 && c === 113) return false;
  if (a === 255 && b === 255 && c === 255) return false;
  return true;
}

function validateArticleUrl(input: string): URL {
  const url = new URL(input);
  if (url.protocol !== "https:" || url.username || url.password || url.hash) {
    throw new Error("Only public HTTPS article links can be read.");
  }
  if (url.port && url.port !== "443") throw new Error("Non-standard web ports are not supported.");
  if (!url.hostname.includes(".") || url.hostname.endsWith(".localhost") || url.hostname.endsWith(".local")) {
    throw new Error("This host is not a public article domain.");
  }
  if (isIP(url.hostname)) throw new Error("IP-address article links are not supported.");
  return url;
}

function decodeEntities(value: string): string {
  const named: Record<string, string> = {
    amp: "&", quot: "\"", apos: "'", lt: "<", gt: ">", nbsp: " ", ndash: "–", mdash: "—",
    lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", hellip: "…", copy: "©", reg: "®"
  };
  return value
    .replace(/&#(x[0-9a-f]+|[0-9]+);/gi, (_match, code: string) => {
      const point = code[0].toLowerCase() === "x" ? parseInt(code.slice(1), 16) : parseInt(code, 10);
      try { return point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : " "; } catch { return " "; }
    })
    .replace(/&([a-z]+);/gi, (match, name: string) => named[name.toLowerCase()] ?? match);
}

export function extractArticleText(html: string): string {
  const withoutNoise = html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|svg|iframe|form|nav|footer|header|aside|button|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, " ")
    .replace(/<(script|style|noscript|svg|iframe|form|nav|footer|header|aside|button|template)\b[^>]*\/?>/gi, " ");
  const articleMatch = withoutNoise.match(/<(article|main)\b[^>]*>([\s\S]*?)<\/\1\s*>/i);
  const bodyMatch = withoutNoise.match(/<body\b[^>]*>([\s\S]*?)<\/body\s*>/i);
  const content = articleMatch?.[2] || bodyMatch?.[1] || withoutNoise;
  const paragraphs = [...content.matchAll(/<(p|h1|h2|h3|h4|li|blockquote)\b[^>]*>([\s\S]*?)<\/\1\s*>/gi)]
    .map(match => match[2]);
  const source = paragraphs.length >= 2 ? paragraphs.join("\n\n") : content;
  const text = decodeEntities(source.replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|h1|h2|h3|h4|li|blockquote)>/gi, "\n")
    .replace(/<[^>]*>/g, " "))
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s+/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return text.slice(0, MAX_ARTICLE_CHARS);
}

function fetchPinnedHttps(url: URL, address: string): Promise<{ html: string; contentType: string; bytes: number }> {
  return new Promise((resolve, reject) => {
    const request = https.request({
      protocol: "https:",
      hostname: url.hostname,
      port: 443,
      path: url.pathname + url.search,
      method: "GET",
      servername: url.hostname,
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; ZULU-AI-Research/1.0)",
        Accept: "text/html,application/xhtml+xml;q=0.9",
        "Accept-Encoding": "identity"
      },
      lookup: ((_hostname: string, _options: unknown, callback: (error: NodeJS.ErrnoException | null, address: string, family: number) => void) => {
        callback(null, address, 4);
      }) as NonNullable<https.RequestOptions["lookup"]>
    }, response => {
      const status = response.statusCode || 0;
      if (status >= 300 && status < 400) {
        response.resume();
        reject(new Error("The publisher redirected this page; the redirect was not followed for safety."));
        return;
      }
      if (status < 200 || status >= 300) {
        response.resume();
        reject(new Error("The publisher page could not be retrieved."));
        return;
      }
      const contentType = String(response.headers["content-type"] || "").toLowerCase();
      if (!contentType.includes("text/html") && !contentType.includes("application/xhtml+xml")) {
        response.resume();
        reject(new Error("The publisher did not return an HTML article."));
        return;
      }
      const chunks: Buffer[] = [];
      let bytes = 0;
      response.on("data", (chunk: Buffer | string) => {
        const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        bytes += buffer.length;
        if (bytes > MAX_HTML_BYTES) {
          request.destroy(new Error("Publisher page exceeded the 1 MB reading limit."));
          return;
        }
        chunks.push(buffer);
      });
      response.on("end", () => resolve({ html: Buffer.concat(chunks).toString("utf8"), contentType, bytes }));
      response.on("error", reject);
    });
    request.setTimeout(8_000, () => request.destroy(new Error("Publisher page timed out.")));
    request.on("error", reject);
    request.end();
  });
}

export async function readPublicArticle(input: string): Promise<ReadArticleResult> {
  const url = validateArticleUrl(input);
  const addresses = await lookup(url.hostname, { all: true, verbatim: true });
  const publicAddress = addresses.find(item => item.family === 4 && isPublicIpv4(item.address));
  if (!publicAddress) throw new Error("No safe public IPv4 route was available for this publisher.");
  const response = await fetchPinnedHttps(url, publicAddress.address);
  const text = extractArticleText(response.html);
  if (text.length < 300) throw new Error("The page did not contain enough readable article text.");
  return { text, contentType: response.contentType, fetchedBytes: response.bytes };
}
