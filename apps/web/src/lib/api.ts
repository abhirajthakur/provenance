import type { SearchRequest, SearchResponse } from "@provenance/shared";

const BASE_URL = import.meta.env.VITE_API_BASE_URL;

export async function searchInvention(input: SearchRequest): Promise<SearchResponse> {
  const res = await fetch(`${BASE_URL}/api/search`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  const body = await res.json();

  if (!body.success) {
    throw new Error(body.message ?? "Search failed");
  }

  return body.data as SearchResponse;
}
