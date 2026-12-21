import type { SearchItem } from "./site-search";

export type Result = Pick<SearchItem, "title" | "href" | "tags" | "aliases" | "summary" | "keywords" | "event" | "content" | "date"> & { kind: string };

export function normalize(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

const words = (value: string) => value.split(/[^\p{L}\p{N}]+/u);

// Normalize once when each index loads, not on every keystroke.
export function indexItem<T extends Result>(item: T) {
  const title = normalize(item.title);
  const tags = normalize(item.tags?.join(" ") ?? "");
  const aliases = item.aliases?.map(normalize);
  const other = normalize([item.event, item.keywords, item.summary, item.content].join(" "));
  const text = [title, tags, aliases?.join(" "), other].join(" ");
  return { item, title, text, aliases, titleWords: words(title), tagWords: words(tags), terms: words(text) };
}

function score(row: ReturnType<typeof indexItem>, query: string, tokens: string[]) {
  if (row.title === query) return 100 * tokens.length;
  // A known destination outranks a partial name, while an exact repository still wins.
  if (row.aliases?.includes(query)) return 80 * tokens.length;
  let points = 0;
  for (const token of tokens) {
    if (!row.text.includes(token)) return -1;
    // Short queries can start a word, but "ai" inside "chain" is not a match.
    if (token.length <= 2 && /^[a-z0-9]+$/.test(token) && !row.terms.some(word => word.startsWith(token))) return -1;
    if (row.title === token) points += 100;
    else if (row.item.kind === "bookmark" && row.title.endsWith("/" + token)) points += 85;
    else if (row.title.startsWith(token + " ")) points += 70;
    else if (row.titleWords.includes(token)) points += row.item.kind === "bookmark" ? 30 : 55;
    else if (row.tagWords.includes(token)) points += 40;
    else if (row.titleWords.some(word => word.startsWith(token))) points += 25;
    else if (row.title.includes(token)) points += 15;
    else if (row.terms.includes(token)) points += 8;
    else points += 1;
  }
  return points;
}

export function rankResults<T extends Result>(rows: ReturnType<typeof indexItem<T>>[], query: string) {
  const tokens = normalize(query).split(/\s+/).filter(Boolean);
  const phrase = tokens.join(" ");
  return rows.map(row => ({ item: row.item, score: score(row, phrase, tokens) }))
    .filter(entry => entry.score >= 0)
    .sort((a, b) => b.score - a.score || (b.item.date ?? "").localeCompare(a.item.date ?? "") ||
      a.item.title.localeCompare(b.item.title))
    .map(entry => entry.item);
}

async function fetchRepositories() {
  const response = await fetch("/data/repositories.json");
  if (!response.ok) throw new Error("Repository search is unavailable");
  const data: Pick<SearchItem, "title" | "tags">[] = await response.json();
  return data.map(({ title, tags }) => indexItem({
    kind: "bookmark", title, tags, href: `https://github.com/${title}`,
  }));
}

// Share the pending request between the two searches and allow a retry after failure.
let repositories: ReturnType<typeof fetchRepositories> | undefined;
function loadRepositories() {
  return repositories ??= fetchRepositories().catch(error => {
    repositories = undefined;
    throw error;
  });
}

// Keep the active filter and query in the view. A slow response must never
// restore an earlier query or request the same file on each keystroke.
export function createSearchIndex(items: Result[], onChange: () => void) {
  const site = items.map(indexItem);
  let bookmarks: ReturnType<typeof indexItem>[] = [];
  let status: "idle" | "loading" | "ready" | "failed" = "idle";

  function load() {
    status = "loading";
    loadRepositories().then(rows => {
      bookmarks = rows;
      status = "ready";
      onChange();
    }, () => {
      status = "failed";
      onChange();
    });
  }

  return {
    retry() {
      if (status === "failed") status = "idle";
    },
    search(query: string, filter = "all") {
      const includeBookmarks = filter === "bookmark" || (filter === "all" && !!normalize(query));
      if (includeBookmarks && status === "idle") load();
      const rows = filter === "bookmark" ? bookmarks
        : filter !== "all" ? site.filter(row => row.item.kind === filter)
        : includeBookmarks ? site.concat(bookmarks) : site;
      return {
        matches: rankResults(rows, query),
        loading: includeBookmarks && status === "loading",
        failed: includeBookmarks && status === "failed",
      };
    },
  };
}
