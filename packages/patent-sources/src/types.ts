export type NormalizedPatent = {
  patentId: string;
  title: string;
  abstract: string;
  source: "google_patents" | "espacenet" | "patentsview";
  publicationDate: string | null;
  url: string;
};

export type PatentSourceClient = {
  readonly name: NormalizedPatent["source"];
  search(query: string, limit?: number): Promise<NormalizedPatent[]>;
};

export type QueryCache = {
  get(source: string, queryText: string): Promise<NormalizedPatent[] | null>;
  set(source: string, queryText: string, data: NormalizedPatent[]): Promise<void>;
};
