import { starsGroups, starsListName } from "../../lib/stars";

// Keep one result per GitHub repository, even when it belongs to several lists.
export function GET() {
  const entries = new Map<number, { title: string; tags: string[] }>();
  for (const group of starsGroups) {
    const topic = starsListName(group.name);
    for (const repo of group.repos) {
      const entry = entries.get(repo.id) ?? { title: repo.full_name, tags: [] };
      if (!entry.tags.includes(topic)) entry.tags.push(topic);
      entries.set(repo.id, entry);
    }
  }
  return Response.json([...entries.values()]);
}
