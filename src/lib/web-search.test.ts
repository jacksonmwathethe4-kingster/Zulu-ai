import { describe, expect, it } from "vitest";
import { parseSearchRss } from "./web-search";

describe("parseSearchRss", () => {
  it("extracts titles, publisher links and decoded snippets", () => {
    const xml = "<?xml version=\"1.0\"?><rss><channel><item>" +
      "<title><![CDATA[Kenya's digital economy]]></title>" +
      "<link>https://example.org/report?a=1&amp;b=2</link>" +
      "<description><![CDATA[Research &amp; evidence from <b>2026</b>.]]></description>" +
      "</item></channel></rss>";
    expect(parseSearchRss(xml)).toEqual([{
      title: "Kenya's digital economy",
      url: "https://example.org/report?a=1&b=2",
      excerpt: "Research & evidence from 2026."
    }]);
  });

  it("rejects non-HTTPS and malformed links", () => {
    const xml = "<rss><item><title>Unsafe</title><link>javascript:alert(1)</link><description>Ignore</description></item>" +
      "<item><title>Malformed</title><link>not a url</link><description>Ignore</description></item></rss>";
    expect(parseSearchRss(xml)).toEqual([]);
  });

  it("limits results to five records", () => {
    const items = Array.from({ length: 8 }, (_, index) =>
      "<item><title>Result " + index + "</title><link>https://example.org/" + index +
      "</link><description>Snippet " + index + "</description></item>"
    ).join("");
    expect(parseSearchRss("<rss>" + items + "</rss>")).toHaveLength(5);
  });
});
