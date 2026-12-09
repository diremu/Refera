import type { Result, SearchForm, EraObject, OpenAlexResult, OpenAlexResponse } from "./types.js";
import { disciplines } from "./disciplines.js";
import { requireEnv, toParams, PAGE_SIZE, safePage } from "./shared.js";

const pad = (y: number) => String(y).padStart(4, "0");

function rebuildAbstract(index: Record<string, number[]> | null): string {
  if (!index) return "";
  const words = [];
  for (const [word, positions] of Object.entries(index)) {
    for (const p of positions) words[p] = word;
  }
  return words.filter(Boolean).join(" ");
}

function truncate(text: string, max = 300): string {
  if (text.length <= max) return text;
  return text.slice(0, max).replace(/\s+\S*$/, "") + "…";
}

function parseEra(
  eraObject: EraObject,
): { from: number | null; to: number | null } | null {
  if (!eraObject) return null;
  const now = new Date().getFullYear();
  const from = Number.isInteger(eraObject.yearStart)
    ? eraObject.yearStart
    : null;
  const to =
    eraObject.yearEnd !== null && typeof eraObject.yearEnd === "number"
      ? Math.min(eraObject.yearEnd, now)
      : from !== null
        ? now
        : null;

  if (from === null && to === null) return null;
  if (from !== null && to !== null && from > to) return { from: to, to: from };
  return { from, to };
}

export async function openAlexSearch({
  searchStr,
  eraObject,
  arOnly,
  page,
  discipline,
}: SearchForm): Promise<Result[]> {
  const apiKey = requireEnv("OPENALEX_KEY");
  if (apiKey === '') throw new Error("OpenAlex API key is not set in environment variables.");

  const filters: string[] = [];
  const range = parseEra(eraObject);
  if (range?.from != null)
    filters.push(`from_publication_date:${pad(range.from)}-01-01`);
  if (range?.to != null)
    filters.push(`to_publication_date:${pad(range.to)}-12-31`);

  if (arOnly === true) filters.push("type:article");

  const fieldId = Object.hasOwn(disciplines, discipline)
    ? disciplines[discipline]
    : undefined;
  if (Number.isInteger(fieldId)) filters.push(`topics.field.id:${fieldId}`);
  const params = toParams({
    search: searchStr.trim(),
    per_page: PAGE_SIZE,
    page: safePage(page),
    select: [
      "id",
      "doi",
      "title",
      "display_name",
      "authorships",
      "publication_year",
      "publication_date",
      "cited_by_count",
      "abstract_inverted_index",
      "primary_location",
      "type",
    ].join(","),
    api_key: apiKey,
  });
  if (filters.length) params.set("filter", filters.join(","));
  const res = await fetch(`${process.env.OPENALEX_API}/works?${params}`, {
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) {
    throw new Error(`OpenAlex request failed with status ${res.status}`);
  }

  const data: OpenAlexResponse = (await res.json()) as OpenAlexResponse
  return (data.results ?? []).map((re) => {
    const year = re.publication_year ?? null;
    const venue = re.primary_location?.source?.display_name;
    const authors = (re.authorships ?? [])
      .map((a: any) => a.author?.display_name ?? a.raw_author_name)
      .filter((name): name is string => Boolean(name));
    const byline = authors.slice(0, 3).join(", ");
    const where = [venue, year].filter(Boolean).join(", ");

    return {
      id: re.id.split("/").pop() ?? re.id,
      source: "OpenAlex",
      title: re.title ?? re.display_name ?? "Untitled",
      url: re.doi ?? re.primary_location?.landing_page_url ?? re.id,
      snippet: truncate(rebuildAbstract(re.abstract_inverted_index)),
      authors,
      summary: [byline, where].filter(Boolean).join(" - "),
      citedBy: re.cited_by_count ?? 0,
      date: {
        date: re.publication_date ?? (year ? String(year) : null),
        yearStart: year,
        yearEnd: year,
        approximate: false,
      },
      doi: re.doi?.replace("https://doi.org/", "") ?? undefined,
      type: re.type ?? undefined,
    };
  });
}
