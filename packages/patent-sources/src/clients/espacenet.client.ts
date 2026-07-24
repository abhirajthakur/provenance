import { withSpan } from "@provenance/observability";
import { extractKeywords } from "../keyword-utils.js";
import { cacheLookupCounter } from "@provenance/observability/metrics";

import type { NormalizedPatent, PatentSourceClient, QueryCache } from "../types.js";

export type EspacenetConfig = {
  consumerKey: string;
  consumerSecret: string;
};

const TOKEN_URL = "https://ops.epo.org/3.2/auth/accesstoken";
const SEARCH_URL = "https://ops.epo.org/3.2/rest-services/published-data/search/biblio";

type TokenState = { token: string; expiresAt: number } | null;

// EPO's JSON responses are inconsistent: a field with one value comes back as
// a single object, but the same field with multiple values comes back as an
// array. This normalizes either case into a real array, always.
function toArray<T>(value: T | T[] | undefined | null): T[] {
  if (value == null) return [];
  return Array.isArray(value) ? value : [value];
}

// EPO wraps actual text content in a "$" key (e.g. { "$": "some text", "@lang": "en" }).
function getText(node: any): string {
  if (!node) return "";
  if (typeof node === "string") return node;
  if (typeof node.$ === "string") return node.$;
  if (Array.isArray(node)) return node.map(getText).join(" ");
  return "";
}

// Prefer English when multiple language versions exist, otherwise take whatever's there.
function pickByLang(node: any, preferredLang = "en"): any {
  const arr = toArray(node);
  return arr.find((entry) => entry?.["@lang"] === preferredLang) ?? arr[0] ?? null;
}

function getPublicationDate(bib: any): string | null {
  const docIds = toArray(bib?.["publication-reference"]?.["document-id"]);
  const docdb = docIds.find((d: any) => d?.["@document-id-type"] === "docdb");
  return docdb?.date?.$ ?? null;
}

function parseResults(data: any): NormalizedPatent[] {
  const searchResult =
    data?.["ops:world-patent-data"]?.["ops:biblio-search"]?.["ops:search-result"];
  const docs = toArray(searchResult?.["exchange-documents"]);

  return docs.map((entry: any): NormalizedPatent => {
    const doc = entry["exchange-document"];
    const patentId = `${doc?.["@country"]}-${doc?.["@doc-number"]}-${doc?.["@kind"]}`;
    const bib = doc?.["bibliographic-data"];

    const titleNode = pickByLang(bib?.["invention-title"]);
    const title = getText(titleNode) || "(no title)";

    const abstractNode = pickByLang(doc?.abstract);
    const abstractText = getText(abstractNode?.p) || "";

    return {
      patentId,
      title,
      abstract: abstractText,
      source: "espacenet",
      publicationDate: getPublicationDate(bib),
      url: `https://worldwide.espacenet.com/patent/search/family/${doc?.["@family-id"]}/publication/${patentId}`,
    };
  });
}

export function createEspacenetClient(
  config: EspacenetConfig,
  cache: QueryCache,
): PatentSourceClient {
  let tokenState: TokenState = null;

  async function getAccessToken(): Promise<string> {
    if (tokenState && tokenState.expiresAt > Date.now() + 5000) {
      return tokenState.token;
    }

    const credentials = Buffer.from(`${config.consumerKey}:${config.consumerSecret}`).toString(
      "base64",
    );

    const res = await fetch(TOKEN_URL, {
      method: "POST",
      headers: {
        Authorization: `Basic ${credentials}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: "grant_type=client_credentials",
    });

    if (!res.ok) {
      throw new Error(`EPO token request failed: ${res.status} ${await res.text()}`);
    }

    const data = (await res.json()) as { access_token: string; expires_in: string };
    tokenState = {
      token: data.access_token,
      expiresAt: Date.now() + Number(data.expires_in) * 1000,
    };
    return tokenState.token;
  }

  return {
    name: "espacenet",
    async search(query: string, limit = 10): Promise<NormalizedPatent[]> {
      return withSpan("patent_sources.espacenet_search", async (setAttributes) => {
        const normalizedQuery = query.trim().toLowerCase();
        setAttributes({ "search.query": normalizedQuery, "search.limit": limit });

        const cached = await cache.get("espacenet", normalizedQuery);
        if (cached) {
          setAttributes({ "search.cache_hit": true, "search.result_count": cached.length });
          cacheLookupCounter.add(1, { source: "espacenet", hit: "true" });
          return cached;
        }
        cacheLookupCounter.add(1, { source: "espacenet", hit: "false" });

        const token = await getAccessToken();

        // OR individual keywords together instead of one exact phrase —
        // same fix as BigQuery's LIKE-phrase problem, applied to CQL syntax
        const keywords = extractKeywords(normalizedQuery);
        const cql = keywords.map((kw) => `txt="${kw}"`).join(" OR ");

        const res = await fetch(`${SEARCH_URL}?q=${encodeURIComponent(cql)}&Range=1-${limit}`, {
          headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
        });

        if (res.status === 404) {
          setAttributes({ "search.result_count": 0 });
          return [];
        }

        if (!res.ok) {
          throw new Error(`EPO search failed: ${res.status} ${await res.text()}`);
        }

        const data = await res.json();
        const results = parseResults(data);

        setAttributes({ "search.result_count": results.length });
        await cache.set("espacenet", normalizedQuery, results);

        return results;
      });
    },
  };
}
