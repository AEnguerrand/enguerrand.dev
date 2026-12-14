import { starsGroups } from "./stars";

const signalDefinitions = [
  {
    fullName: "sigstore/cosign",
    category: "Software supply chain",
    note: "A practical standard for signing and verifying software artifacts.",
  },
  {
    fullName: "microsoft/playwright-mcp",
    category: "Agent tooling",
    note: "A useful bridge between agent workflows and real browser behaviour.",
  },
  {
    fullName: "astral-sh/uv",
    category: "Developer experience",
    note: "Fast, focused Python tooling with a simple project workflow.",
  },
];
const allRepositories = starsGroups.flatMap((group) => group.repos);
export const signals = signalDefinitions.flatMap((definition) => {
  const repository = allRepositories.find((repo) => repo.full_name === definition.fullName);
  return repository ? [{
    category: definition.category,
    href: repository.html_url,
    note: definition.note,
    title: repository.full_name,
  }] : [];
});
