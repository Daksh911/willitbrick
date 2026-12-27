export interface Source {
  url: string;
  title: string;
  publisher: string;
  scope?: string;
  mustContain: string[];
}

export interface Answer<V extends string = string> {
  value: V;
  summary: string;
  basis: "stated" | "inferred" | "none";
  sources: Source[];
  lastVerified: string;
}

export interface SupportAnswer extends Answer<"date" | "unknown"> {
  date?: string;
  atLeast?: boolean;
}

export interface Answers {
  worksOffline: Answer<"yes" | "partly" | "no" | "unknown">;
  accountRequired: Answer<"yes" | "no" | "unknown">;
  subscription: Answer<"no" | "optional" | "required" | "unknown">;
  supportEnd: SupportAnswer;
  afterShutdown: Answer<"most" | "some" | "none" | "unknown">;
}

/** Each inner list is a set of phrases that must all be present. */
export type PhraseSets = string[][];

export interface Product {
  id: string;
  name: string;
  brand: string;
  category: "camera" | "plug";
  match: {
    brands: string[];
    exact: PhraseSets;
    possible: PhraseSets;
    /** Phrases that prove it is a different product. */
    exclude: string[];
    /** Phrases that turn an exact match into a possible one. */
    doubt: string[];
  };
  answers: Answers;
}

export interface PageInfo {
  title: string;
  /** Brand and manufacturer values from the page. */
  brands: string[];
  /** Model name, model number and part number values from the page. */
  models: string[];
}

export type Match =
  | { kind: "exact"; product: Product }
  | { kind: "possible"; products: Product[] };

export type Risk = "Low" | "Medium" | "High" | "Unknown";
