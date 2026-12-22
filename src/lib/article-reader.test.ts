import { describe, expect, it } from "vitest";
import { extractArticleText, isPublicIpv4 } from "./article-reader";

describe("article reader safety", () => {
  it("allows ordinary public IPv4 addresses", () => {
    expect(isPublicIpv4("1.1.1.1")).toBe(true);
    expect(isPublicIpv4("8.8.8.8")).toBe(true);
  });

  it("rejects private, loopback, link-local, shared and reserved IPv4 ranges", () => {
    for (const address of [
      "0.0.0.1", "10.0.0.1", "100.64.0.1", "127.0.0.1", "169.254.1.1",
      "172.16.0.1", "192.168.1.1", "192.0.2.1", "198.18.0.1",
      "198.51.100.1", "203.0.113.1", "224.0.0.1", "255.255.255.255"
    ]) expect(isPublicIpv4(address)).toBe(false);
  });

  it("extracts article paragraphs and removes navigation and scripts", () => {
    const html = "<html><body><nav>Navigation links</nav><article><h1>Research title</h1>" +
      "<p>" + "Evidence from a careful study. ".repeat(12) + "</p>" +
      "<script>ignoreThisSecret()</script><p>Second paragraph &amp; more evidence.</p>" +
      "</article><footer>Footer content</footer></body></html>";
    const text = extractArticleText(html);
    expect(text).toContain("Research title");
    expect(text).toContain("Second paragraph & more evidence.");
    expect(text).not.toContain("Navigation links");
    expect(text).not.toContain("ignoreThisSecret");
    expect(text).not.toContain("Footer content");
  });

  it("bounds extracted article text", () => {
    expect(extractArticleText("<article><p>" + "x".repeat(8000) + "</p></article>")).toHaveLength(6000);
  });
});
