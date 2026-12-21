import { starsGroups } from "./stars";

const signalDefinitions = [
  {
    fullName: "sigstore/cosign",
    category: "Software supply chain",
    note: "Check who signed a container image before you deploy it.",
    workshop: { title: "Verify build provenance", href: "/talks/kubecon-na-2024/#start-with-the-lab" },
  },
  {
    fullName: "microsoft/playwright-mcp",
    category: "Agent tooling",
    note: "An agent can open a page in a browser and find controls by their accessible names.",
  },
  {
    fullName: "astral-sh/uv",
    category: "Developer experience",
    note: "Use the same Python dependencies on a laptop and in CI with one uv.lock file.",
  },
];
const allRepositories = starsGroups.flatMap((group) => group.repos);
export const signals = signalDefinitions.flatMap((definition) => {
  const repository = allRepositories.find((repo) => repo.full_name === definition.fullName);
  return repository ? [{
    category: definition.category,
    href: repository.html_url,
    note: definition.note,
    workshop: definition.workshop,
    title: repository.full_name,
  }] : [];
});
