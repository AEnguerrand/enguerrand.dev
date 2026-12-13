import { getCollection, getEntry } from "astro:content";
const eventNames: Record<string, string> = {
  "meetup-owasp-france-chapter-10-2025": "OWASP France",
  "aws-summit-paris-2025": "AWS Summit Paris",
  "wiz-story": "Wiz × Ledger",
  "kubecon-na-2024": "KubeCon North America",
  "kubecon-china-2024": "KubeCon China",
};
const date = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
export const talks = (await getCollection("talks"))
  .sort((a, b) => b.data.date.localeCompare(a.data.date))
  .map(({ id, data }) => ({
    ...data,
    id,
    name: data.displayTitle ?? data.title,
    city: data.location?.split(",")[0] ?? "",
    short: eventNames[id] ?? data.event,
    href: "/talks/" + id + "/",
    when: date.format(new Date(data.date)),
    year: data.date.slice(0, 4),
    video: data.resources?.some((r) => r.url.includes("youtu")) ?? false,
  }));
export const selected = talks.filter((t) =>
  ["meetup-owasp-france-chapter-10-2025", "kubecon-na-2024"].includes(t.id)
);
const home = await getEntry("pages", "home");
if (!home) throw new Error("No home content");
export const topics = home.data.currentExploring ?? [];
export const projects = (home.data.projects ?? []).map((p, i) => ({
  ...p,
  illustration: "/images/illustrations/" + ["document-to-pdf", "archive-box", "weather-map"][i] + ".webp",
  anchor: ["scanner", "archive", "weather"][i],
}));
export const number = (n: number) => String(n).padStart(2, "0");
