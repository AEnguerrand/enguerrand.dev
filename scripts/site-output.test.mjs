import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { parse } from "parse5";
import { indexItem, rankResults } from "../src/lib/search-ranking.ts";

const output = new URL("../dist/", import.meta.url);
const load = (path) => readFile(new URL(path, output), "utf8");
const attrs = (node) =>
  Object.fromEntries(
    (node.attrs ?? []).map(({ name, value }) => [name, value]),
  );
const walk = (node) => [node, ...(node.childNodes ?? []).flatMap(walk)];
const text = (node) => node.value ?? (node.childNodes ?? []).map(text).join("");
const page = async (path) => {
  const html = await load(path);
  return { html, nodes: walk(parse(html)) };
};
const home = await page("index.html");
const talk = await page("talks/kubecon-na-2024/index.html");
const projectsPage = await page("projects/index.html");
const postRoutes = (await readdir(output, { recursive: true }))
  .filter((file) => /^blog\/[^/]+\/index\.html$/.test(file));
const hasPosts = postRoutes.length > 0;

for (const [name, { html, nodes }] of [
  ["Home", home],
  ["talk", talk],
]) {
  test(`${name}: static HTML has ordered headings and working local anchors`, () => {
    const headings = nodes.filter((n) => /^h[1-6]$/.test(n.tagName ?? ""));
    assert.equal(headings.filter((n) => n.tagName === "h1").length, 1);
    let previous = 0;
    for (const heading of headings) {
      const level = Number(heading.tagName[1]);
      assert.ok(
        level <= previous + 1,
        `Skipped heading before ${text(heading)}`,
      );
      previous = level;
    }
    const ids = nodes.map((n) => attrs(n).id).filter(Boolean);
    assert.equal(new Set(ids).size, ids.length, "Duplicate IDs");
    for (const node of nodes.filter((n) => n.tagName === "a")) {
      const href = attrs(node).href;
      if (href?.startsWith("#"))
        assert.ok(ids.includes(href.slice(1)), `Missing anchor ${href}`);
    }
    assert.doesNotMatch(html, /<astro-island|client:load|next\/static/);
  });
}

test("Home defers the sky artwork and the seaplane crosses the inlet without landing", async () => {
  const inlet = home.nodes.find(n => attrs(n).class?.split(" ").includes("inlet"));
  assert.equal(attrs(inlet)["aria-hidden"], "true");
  const artwork = walk(inlet).filter(n => n.tagName === "image").map(attrs);
  assert.deepEqual(artwork.map(image => image["data-motion-src"]), [
    "/images/scenic/cirrus.webp", "/images/scenic/floatplane-inlet-red.webp",
  ]);
  for (const image of artwork) {
    assert.equal(image.href, undefined);
    const bytes = await readFile(new URL("." + image["data-motion-src"], output));
    const { hasAlpha } = await sharp(bytes).metadata();
    assert.ok(hasAlpha, "The painting must remain visible behind the artwork");
  }

  const css = await load("styles/skyride.css");
  assert.doesNotMatch(css, /inlet-plane-(wake|water)/);
  const move = css.split("@keyframes inlet-plane-move{")[1].split("}}")[0];
  const path = [...move.matchAll(/([\d.]+)%\{transform:translate\(([\d.]+)px,([\d.]+)px\) scale\(([\d.]+)\);opacity:([\d.]+)/g)]
    .map(([, time, x, y, scale, opacity]) => ({ time: +time, x: +x, y: +y, scale: +scale, opacity: +opacity }));
  assert.equal(path[0].time, 0);
  assert.equal(path.at(-1).time, 100);
  assert.equal(path[0].opacity, 0, "Reset out of sight");
  assert.ok(path[0].x + 48 * path[0].scale < 416, "The first pose is behind the eastern trees");
  assert.ok(path.at(-1).x > 2400 && path.at(-1).opacity === 0, "Exit beyond the wide crop before looping");
  assert.ok(path.every(({ x, y }, i) => y < 169 && (!i || x > path[i - 1].x)), "Keep moving west above the horizon");
  const near = path.find(({ x }) => x >= 1260);
  assert.equal(near.opacity, 1);
  assert.ok(near.scale > path[0].scale && near.scale > path.at(-1).scale, "The plane passes the camera");
});

test("Home shows talks first, clear titles, and real content states", () => {
  const selected = home.nodes.find((n) => attrs(n).id === "selected-talks");
  const links = walk(selected).filter((n) => n.tagName === "a").map((n) => attrs(n).href);
  assert.ok(links.includes("/talks/meetup-owasp-france-chapter-10-2025/"));
  assert.ok(links.includes("/talks/kubecon-na-2024/"));
  assert.deepEqual(walk(home.nodes.find((n) => n.tagName === "main")).filter((n) => n.tagName === "h2").map(text), ["Talks", "Projects", ...(hasPosts ? ["Blog"] : []), "What I'm exploring now"]);
  assert.equal(text(home.nodes.find((n) => n.tagName === "h1")), "Hi, I'm Enguerrand.");
  const contact = home.nodes.find((n) => attrs(n).class?.split(" ").includes("home-contact"));
  const contactLinks = walk(contact).filter((n) => n.tagName === "a");
  assert.equal(contactLinks.length, 3);
  assert.ok(contactLinks.some(n => attrs(n).id === "contact" &&
    attrs(n).href === "mailto:hello@enguerrand.dev" && text(n).trim() === "hello@enguerrand.dev"));
  assert.ok(home.nodes.some((n) => "data-hero-motion" in attrs(n)), "Home must keep its one-time hero choreography");
  assert.equal(home.nodes.some((n) => attrs(n).class?.split(" ").includes("home-work-index")), false);
  assert.match(text(selected), /November 2024/);
  const blog = home.nodes.find((n) => attrs(n).id === "blog");
  assert.equal(Boolean(blog), hasPosts, "Home shows Blog only when a post is published");
  const projects = home.nodes.find((n) => attrs(n).id === "projects");
  assert.deepEqual(walk(projects).filter((n) => n.tagName === "h3").map(text), ["Foliobruma Scanner", "Foliobruma", "Chaud à Grospierres"]);
  for (const url of ["https://github.com/AEnguerrand/foliobruma-scanner", "https://foliobruma.com", "https://chaudagrospierres.fr"])
    assert.ok(walk(projects).some((n) => n.tagName === "a" && attrs(n).href === url));
  assert.ok(walk(projects).some((n) => n.tagName === "a" && attrs(n).href === "https://github.com/AEnguerrand/foliobruma-scanner" && text(n) === "View source"));
  for (const nodes of [walk(projects), projectsPage.nodes]) {
    for (const [href, label] of [
      ["https://foliobruma.com", "Visit Foliobruma"],
      ["https://chaudagrospierres.fr", "Compare temperatures"],
    ]) assert.ok(nodes.some(n => n.tagName === "a" && attrs(n).href === href && text(n) === label), label);
  }
  assert.ok(walk(projects).some((n) => n.tagName === "a" && attrs(n).href === "/projects/"));
  assert.match(text(selected), /Notes in English.*Talk in French/s);
  assert.match(text(selected), /Video.*Slides.*Lab.*Talk in English/s);
  const homeText = text(home.nodes[0]);
  for (const filler of [
    "Selected talks, notes, recordings, and practical examples.",
    "I’m building tools to scan and preserve paper records.",
    "Topics I'm spending time on lately.",
  ]) assert.ok(!homeText.includes(filler), `Home must omit filler subtitle: ${filler}`);
  for (const value of [
    "AI development security",
    "Guardrails for AI coding tools and agent workflows that help teams ship safely.",
    "Security automation in delivery platforms",
    "Security checks in CI/CD, cloud infrastructure, and Kubernetes.",
    "Detection and response",
    "Clearer cloud alerts and response workflows, with better SIEM coverage.",
    "Secure-by-default platform patterns",
    "Architecture reviews, threat models, and secure platform defaults.",
  ]) assert.ok(homeText.includes(value), `Home must render the authorized exploration copy: ${value}`);
  const exploration = home.nodes.find(n => n.tagName === "exploration-list");
  const explorationItems = walk(exploration).filter(n => n.tagName === "article");
  assert.equal(explorationItems.length, 4);
  const automation = walk(exploration).find(n => n.tagName === "h3" && text(n) === "Security automation in delivery platforms");
  assert.ok(automation);
  assert.equal(walk(automation).some(n => n.tagName === "a"), false);
  assert.equal(walk(exploration).filter(n => n.tagName === "details" || n.tagName === "summary").length, 0, "Exploration content must remain open");
  const homeMain = home.nodes.find(n => n.tagName === "main");
  assert.ok(!walk(homeMain).some(n => n.tagName === "a" && ["/radar/", "/github-stars/"].includes(attrs(n).href)), "Home content must omit the Radar preview and links");
  assert.doesNotMatch(text(home.nodes[0]), /Sample content|Example project|titles to confirm/);
});

test("Project rows and the résumé keep descriptive actions beside their content", async () => {
  const projects = home.nodes.find(n => attrs(n).id === "projects");
  for (const caption of ["Scan paper to PDF · macOS", "Archive family records · Web", "Local weather · Web"])
    assert.ok(text(projects).includes(caption));
  const actions = projectsPage.nodes.find(n => attrs(n).class === "project-actions");
  const links = walk(actions).filter(n => n.tagName === "a");
  assert.deepEqual(links.map(n => attrs(n)["aria-label"]), ["Watch the scanning demo for Foliobruma Scanner", "View source for Foliobruma Scanner"]);
  assert.equal(text(links[0]), "Watch the scanning demo");
  assert.equal(attrs(links[0]).href, `${attrs(links[1]).href}/blob/main/Resources/Brand/review-demo.gif`);
  const resume = await page("resume/index.html");
  const contact = walk(resume.nodes.find(n => attrs(n).class === "site-action-row"));
  assert.ok(contact.some(n => attrs(n).href?.startsWith("https://www.linkedin.com/")));
  assert.ok(contact.some(n => attrs(n).href === "mailto:hello@enguerrand.dev" && text(n).trim() === "hello@enguerrand.dev"));
});

test("Home and Projects use the same versioned project illustrations", async () => {
  const { illustrations } = JSON.parse(await readFile(new URL("../src/data/responsive-assets.json", import.meta.url), "utf8"));
  const names = ["document-to-pdf", "archive-box", "weather-map"];
  for (const { nodes } of [home, projectsPage]) {
    const pictures = nodes.filter((node) => attrs(node).class?.split(" ").includes("project-illustration"));
    assert.equal(pictures.length, names.length);
    for (const [index, picture] of pictures.entries()) {
      const image = attrs(walk(picture).find((node) => node.tagName === "img"));
      const variants = illustrations[names[index]];
      assert.equal(image.alt, "");
      assert.ok(variants.some(({ src }) => src === image.src));
      assert.equal(image.srcset, variants.map(({ src, width }) => `${src} ${width}w`).join(", "));
      assert.ok(image.sizes);
    }
  }
});

test("Project illustrations stay out of the client JavaScript", async () => {
  const files = (await readdir(new URL("_astro/", output))).filter((file) => file.endsWith(".js"));
  assert.ok(files.length > 0);
  for (const file of files) {
    const script = await load(`_astro/${file}`);
    assert.doesNotMatch(script, /\/images\/(?:optimized|illustrations)\/(?:document-to-pdf|archive-box|weather-map)[.-]/, file);
  }
});

test("Talks and Projects indexes start directly with useful content", async () => {
  const talksIndex = await page("talks/index.html");
  const projectsText = text(projectsPage.nodes[0]);
  const talksText = text(talksIndex.nodes[0]);
  assert.ok(!projectsText.includes("Software I build to scan, preserve, and organize the paper records that matter."));
  assert.ok(!talksText.includes("Conference sessions, meetups, and field notes on cloud and software supply chain security."));
  const globe = talksIndex.nodes.find((node) => node.tagName === "figure" && attrs(node)["aria-label"] === "Talk locations around the world");
  assert.ok(globe, "Talks must show the location globe");
  assert.equal(walk(globe).filter((node) => attrs(node).class?.split(" ").includes("talk-globe-marker")).length, 3);
  for (const location of ["Paris", "Hong Kong", "Salt Lake City", "Online"])
    assert.ok(talksText.includes(location), `Talks must include ${location}`);
  assert.ok(walk(globe).some((node) => node.tagName === "svg" && attrs(node).viewBox === "0 0 360 360"));
  assert.ok(walk(globe).some((node) => attrs(node)["data-globe-land"] !== undefined && attrs(node).d?.length > 1000), "Globe must render coastlines before JavaScript");
  const cityLinks = walk(globe).filter(node => node.tagName === "a");
  assert.equal(cityLinks.length, 3, "City markers must be native links before JavaScript");
  for (const link of cityLinks) {
    const target = attrs(link).href?.slice(1);
    assert.ok(target && talksIndex.nodes.some(node => attrs(node).id === target), "Each city links to a rendered talk");
  }
  const main = talksIndex.nodes.find(node => node.tagName === "main");
  assert.equal(walk(main).filter(node => node.tagName === "a" && attrs(node).href?.startsWith("/talks/")).length, 5, "All talks remain reachable without JavaScript");
});

test("Talks serves a transparent globe at both sizes before the first drag", async () => {
  const { nodes } = await page("talks/index.html");
  const globe = nodes.find((node) => node.tagName === "talk-globe");
  const elements = walk(globe);
  const poster = elements.find((node) => node.tagName === "picture");
  const phone = attrs(walk(poster).find((node) => node.tagName === "source"));
  const desktop = attrs(walk(poster).find((node) => node.tagName === "img"));
  assert.equal(desktop.alt, "");
  assert.equal(phone.media, "(max-width: 850px)");
  assert.ok(elements.some((node) => "data-defer-until-drag" in attrs(node)));
  for (const [url, width] of [[phone.srcset, 560], [desktop.src, 829]]) {
    const frame = await sharp(await readFile(new URL(url.slice(1), output))).metadata();
    assert.deepEqual([frame.width, frame.height, frame.hasAlpha], [width, width, true]);
  }
});

test("The timeline and topic filters link to the right list or a single session without JavaScript", async () => {
  const list = await page("talks/index.html");
  const subject = await page("topics/cloud-security/index.html");
  const filters = {
    "All talks": "/talks/", "Cloud security": "/topics/cloud-security/",
    "Supply chain": "/topics/software-supply-chain-security/", "KubeCon": "/topics/kubecon/",
  };
  for (const [current, active] of [[list, "All talks"], [subject, "Cloud security"]]) {
    const nav = current.nodes.find(n => n.tagName === "nav" && attrs(n)["aria-label"] === "Filter talks by topic");
    assert.ok(nav, active);
    const links = walk(nav).filter(n => n.tagName === "a");
    assert.deepEqual(walk(nav).filter(n => attrs(n)["aria-current"] === "page").map(text), [active]);
    assert.deepEqual(links.map(n => attrs(n).href), Object.entries(filters)
      .filter(([label]) => label !== active).map(([, href]) => href));
  }
  const topics = await page("topics/index.html");
  const npm = topics.nodes.find(n => n.tagName === "article" && walk(n).some(l => attrs(l).href === "/topics/npm/"));
  assert.ok(walk(npm).some(n => attrs(n).href === "/talks/meetup-owasp-france-chapter-10-2025/"));
  const ledger = await page("topics/ledger/index.html");
  for (const id of ["aws-summit-paris-2025", "wiz-story"])
    assert.ok(walk(ledger.nodes.find(n => n.tagName === "main")).some(n => attrs(n).href === `/talks/${id}/`));
});

test("Workshop notes keep their fragments under the lab and the list distinguishes slide languages", async () => {
  for (const id of ["what-you-need", "suggested-order", "notes-on-the-2024-example"]) {
    assert.equal(talk.nodes.find(n => attrs(n).id === id)?.tagName, "h3", id);
  }
  const list = await page("talks/index.html");
  const session = id => list.nodes.find(n => n.tagName === "article" && walk(n).some(l => attrs(l).href === `/talks/${id}/`));
  assert.match(text(session("kubecon-china-2024")), /English and Chinese slides/);
  assert.match(text(session("kubecon-na-2024")), /[Vv]erify a build/);
  const aws = await page("talks/aws-summit-paris-2025/index.html");
  assert.ok(aws.nodes.some(n => attrs(n).href === "#resources" && text(n).includes("Ledger case study")));
});

test("Talk keeps source resources, full structured title, and a stable calendar date", async () => {
  const source = await readFile(
    new URL("../src/content/talks/kubecon-na-2024.md", import.meta.url),
    "utf8",
  );
  const links = talk.nodes
    .filter((n) => n.tagName === "a")
    .map((n) => attrs(n).href);
  for (const [, url] of source.matchAll(/url: "([^"]+)"/g))
    assert.ok(links.includes(url), `Missing resource ${url}`);
  const fullTitle = source.match(/^title: "(.+)"$/m)[1];
  const graph = JSON.parse(
    text(talk.nodes.find((n) => attrs(n).type === "application/ld+json")),
  )["@graph"];
  assert.equal(
    graph.find((n) => n["@type"] === "TechArticle").headline,
    fullTitle,
  );
  assert.equal(
    attrs(talk.nodes.find((n) => attrs(n).rel === "canonical")).href,
    "https://enguerrand.dev/talks/kubecon-na-2024/",
  );
  assert.match(
    text(talk.nodes.find((n) => n.tagName === "time")),
    /November 15, 2024/,
  );
  const topResources = talk.nodes.find((n) => attrs(n)["aria-label"] === "Session resources");
  const intro = talk.nodes.find(n => attrs(n).class?.split(" ").includes("talk-page-header"));
  assert.ok(walk(intro).some(n => attrs(n).href === "#start-with-the-lab" && text(n) === "Start with the lab"));
  assert.ok(walk(topResources).some(n => text(n).includes("Lab repository") &&
    attrs(n).href === "https://github.com/AEnguerrand/kubecon-cloudnativecon-na-2024-supply-chain-security-lab"));
  assert.ok(
    walk(topResources).some(
      (n) =>
        n.tagName === "a" &&
        attrs(n).class.split(" ").includes("site-action") &&
        attrs(n).class.split(" ").includes("site-action-primary"),
    ),
    "Primary resource link lost its button style",
  );
  const aws = await page("talks/aws-summit-paris-2025/index.html");
  for (const current of [talk, aws]) {
    const resources = current.nodes.find((n) => attrs(n)["aria-label"] === "Session resources");
    for (const link of walk(resources).filter((n) => n.tagName === "a")) {
      if (attrs(link).class.split(" ").includes("site-action-primary"))
        assert.ok(attrs(link).class.split(" ").includes("whitespace-normal"));
      assert.ok(!attrs(link).class.split(" ").includes("whitespace-nowrap"), "Resource label must wrap on phones");
    }
  }
  assert.equal(talk.nodes.filter((n) => n.tagName === "iframe").length, 0, "The player must not load before activation");
  const video = talk.nodes.find((n) => n.tagName === "talk-video");
  assert.equal(attrs(video)["data-embed-url"], "https://www.youtube.com/embed/0w_dBmvu5l8");
  const button = walk(video).find((n) => "data-video-load" in attrs(n));
  assert.equal(text(button).trim(), "Load YouTube player");
  assert.ok(talk.nodes.some(n => attrs(n).href === "#video" && text(n).trim() === "Go to video ↓"));
  assert.ok("hidden" in attrs(button), "Without JavaScript use the native video link");
  assert.equal(walk(video).filter((n) => n.tagName === "a").length, 0, "The enabled player has no duplicate provider link");
  const videoWithoutJs = walk(parse(talk.html, { scriptingEnabled: false })).find((n) => n.tagName === "talk-video");
  assert.ok(walk(videoWithoutJs).some((n) => n.tagName === "a" && attrs(n).href === "https://www.youtube.com/watch?v=0w_dBmvu5l8"));
});

test("Stars and Radar use the checked-in dataset in production output", async () => {
  const dataset = JSON.parse(
    await readFile(
      new URL("../public/data/starred-groups.json", import.meta.url),
      "utf8",
    ),
  );
  const count = dataset.groups.filter((g) => g.repos.length > 0).length;
  const stars = text((await page("github-stars/index.html")).nodes[0]);
  const radar = text((await page("radar/index.html")).nodes[0]);
  assert.ok(stars.includes(`${dataset.total_repos} repositories`));
  assert.ok(stars.includes(`${count} topics`));
  const directory = await page("github-stars/index.html");
  assert.ok(Buffer.byteLength(directory.html) < 60000, "Stars directory must remain small");
  for (const group of dataset.groups.filter(g => g.repos.length)) {
    assert.ok(directory.nodes.some(n => attrs(n).href === `/github-stars/${group.slug}/`));
    const names = [];
    const count = Math.ceil(group.repos.length / 36);
    for (let number = 1; number <= count; number++) {
      const list = await page(`github-stars/${group.slug}/${number === 1 ? "" : `${number}/`}index.html`);
      assert.ok(Buffer.byteLength(list.html) < 200000, "Stars list page is too large");
      assert.ok(list.nodes.some(n => attrs(n)["data-radar-filter"] === group.slug), `Missing repository filter for ${group.slug}`);
      assert.ok(list.nodes.some(n => "data-radar-query" in attrs(n)), `Missing repository query for ${group.slug}`);
      const headings = list.nodes.filter(n => n.tagName === "h3");
      assert.ok(headings.length <= 36, "List pagination exceeded its bound");
      names.push(...headings.map(n => text(n).replace("↗", "").trim()));
    }
    assert.deepEqual(names, group.repos.map(repo => repo.full_name), `Missing or duplicated repository in ${group.slug}`);
  }
  assert.doesNotMatch(stars, /Starred repositories are unavailable/);
  assert.ok(radar.includes(`${count} topics`));
  assert.ok(radar.includes("Current signals"));
  const radarPage = await page("radar/index.html");
  const titles = radarPage.nodes.filter(n => attrs(n).class?.split(" ").includes("radar-topic-title")).map(text);
  assert.equal(titles.length, 8);
  assert.deepEqual(titles, titles.toSorted((a, b) => a.localeCompare(b, "en")));
  const search = radarPage.nodes.find(n => attrs(n).href === "/search/?filter=bookmark&focus=1");
  assert.equal(text(search).trim(), `Search ${dataset.total_repos.toLocaleString("en-US")} saved repositories`);
  const cosign = radarPage.nodes.find(n => n.tagName === "article" &&
    walk(n).some(link => attrs(link).href === "https://github.com/sigstore/cosign"));
  assert.ok(walk(cosign).some(n => attrs(n).href === "/talks/kubecon-na-2024/#start-with-the-lab" &&
    text(n).includes("Verify build provenance")));
  for (const slug of ["security", "kubernetes", "supply-chain-security", "ci-cd", "mcp", "aws", "dev", "ai-ml"])
    assert.ok(radarPage.nodes.some((node) => attrs(node).href === `/github-stars/${slug}/`), `Radar is missing ${slug}`);
  assert.ok(radarPage.nodes.some((node) => node.tagName === "button" && "data-command-palette-open" in attrs(node)));
  assert.match(radarPage.html, /⌘ K/);
});

test("Bookmark topics sort by display name and expose direct native links to each page", async () => {
  const directory = await page("github-stars/index.html");
  const labels = directory.nodes.filter(n => attrs(n).class === "stars-topic-name").map(text);
  assert.ok(labels.length > 1);
  assert.deepEqual(labels, labels.toSorted((a, b) => a.localeCompare(b, "en")));
  const dataset = JSON.parse(await load("data/starred-groups.json"));
  for (const group of dataset.groups.filter(g => g.repos.length)) {
    const count = Math.ceil(group.repos.length / 36);
    const paths = Array.from({length: count}, (_, i) => `/github-stars/${group.slug}/${i ? (i + 1) + "/" : ""}`);
    for (const path of paths) {
      const { nodes } = builtPages.find(p => p.file === path.slice(1) + "index.html");
      assert.doesNotMatch(text(nodes.find(n => n.tagName === "title")), /bookmarks bookmarks/i, path);
      assert.doesNotMatch(meta(nodes, "description"), /Page 1 of 1\b/, path);
      const nav = nodes.find(n => attrs(n)["aria-label"] === "Jump to repository page");
      if (count === 1) {
        assert.equal(nav, undefined);
        continue;
      }
      assert.ok(nav, path);
      const links = walk(nav).filter(n => n.tagName === "a");
      assert.deepEqual(links.map(n => attrs(n).href), paths);
      assert.deepEqual(links.filter(n => attrs(n)["aria-current"] === "page").map(n => attrs(n).href), [path]);
    }
  }
});

test("Repository search contains one name per bookmark and its topics, outside the page HTML", async () => {
  const { groups, total_repos } = JSON.parse(await load("data/starred-groups.json"));
  const index = JSON.parse(await load("data/repositories.json"));
  const memberships = new Map();
  for (const { repos } of groups) {
    for (const { full_name, html_url } of repos) {
      assert.equal(html_url, `https://github.com/${full_name}`);
      memberships.set(full_name, (memberships.get(full_name) ?? 0) + 1);
    }
  }
  assert.equal(index.length, total_repos);
  assert.deepEqual(new Set(index.map(item => item.title)), new Set(memberships.keys()));
  for (const item of index) {
    assert.deepEqual(Object.keys(item).sort(), ["tags", "title"]);
    assert.equal(new Set(item.tags).size, memberships.get(item.title), item.title);
    assert.ok(item.tags.every(tag => tag.trim()));
  }
  for (const pageOutput of [home, await page("search/index.html")])
    assert.doesNotMatch(pageOutput.html, /derailed\/k9s|aquasecurity\/trivy/);
});

test("Unsorted bookmarks group GitHub topics without changing saved lists", async () => {
  const { groups } = JSON.parse(await load("data/starred-groups.json"));
  const group = groups.find(g => g.slug === "to-classify");
  const radar = await page("radar/index.html");
  assert.ok(radar.nodes.some(n => attrs(n).href === "/github-stars/to-classify/" &&
    text(n).includes(`Unsorted bookmarks (${group.repos.length})`)));
  const directory = await page("github-stars/to-classify/index.html");
  const select = directory.nodes.find(n => "data-radar-topic" in attrs(n));
  const options = walk(select).filter(n => n.tagName === "option" && attrs(n).value);
  const tags = new Set(options.filter(n => "data-topic" in attrs(n)).map(n => attrs(n).value));
  assert.ok(tags.has("kubernetes") && tags.has("security"));
  const covered = new Set();
  for (const option of options) {
    const tag = attrs(option).value;
    const matches = group.repos.filter(({ topics }) => tag === "_none" ? !topics.length
      : tag === "_other" ? topics.length && !topics.some(t => tags.has(t)) : topics.includes(tag));
    assert.ok(text(option).endsWith(`(${matches.length})`), tag);
    for (const repo of matches) covered.add(repo.id);
  }
  assert.equal(covered.size, group.repos.length);
});

test("Generated pages have no Once UI assets or markup", async () => {
  const files = await readdir(output, { recursive: true });
  for (const file of files.filter((f) => /\.(html|css|js)$/.test(f)))
    assert.doesNotMatch(await load(file), /data-once-ui|@once-ui-system|once-ui-(?:provider|button|flex)/, file);
  const lock = await readFile(new URL("../package-lock.json", import.meta.url), "utf8");
  assert.doesNotMatch(lock, /@once-ui-system/);
});

test("Blog output and navigation follow the published routes", async () => {
  const blog = await page("blog/index.html");
  assert.equal(blog.nodes.filter((n) => n.tagName === "h1").length, 1);
  assert.equal(text(blog.nodes[0]).includes("No posts yet"), !hasPosts);
  const homeNav = home.nodes.find((n) => n.tagName === "nav" && attrs(n)["aria-label"] === "Main navigation");
  assert.equal(walk(homeNav).some((n) => n.tagName === "a" && attrs(n).href === "/blog/"), hasPosts);
  for (const route of postRoutes) {
    const href = `/${route.replace(/index\.html$/, "")}`;
    assert.ok(blog.nodes.some((n) => n.tagName === "a" && attrs(n).href === href), `Missing published link ${href}`);
    assert.doesNotMatch(text((await page(route)).nodes[0]), /Local preview · (Draft|Scheduled)/);
  }
});

test("Primary navigation is consistent across Home, Blog, and talks", async () => {
  const blog = await page("blog/index.html");
  const expected = ["Talks", ...(hasPosts ? ["Blog"] : []), "Projects", "Radar", "About", "Search"];
  for (const current of [home, blog, talk]) {
    const nav = current.nodes.find((n) => n.tagName === "nav" && attrs(n)["aria-label"] === "Main navigation");
    assert.deepEqual(walk(nav).filter((n) => n.tagName === "a").slice(1).map(text), expected);
    assert.ok(walk(nav).some((n) => n.tagName === "a" && attrs(n).href === "/projects/"));
    assert.ok(walk(nav).some(n => n.tagName === "a" && attrs(n).href === "/search/" && text(n) === "Search"));
  }
});

test("Radar is active on its topic index and nested topic pages before JavaScript", async () => {
  for (const current of builtPages.filter(p => p.file.startsWith("github-stars/"))) {
    const nav = current.nodes.find(n => n.tagName === "nav" && attrs(n)["aria-label"] === "Main navigation");
    const active = walk(nav).filter(n => n.tagName === "a" && attrs(n)["aria-current"] === "page");
    assert.deepEqual(active.map(n => attrs(n).href), ["/radar/"], current.file);
  }
});

test("Command-K opens a site-wide modal instead of leaving the page", async () => {
  for (const current of [home, await page("radar/index.html"), talk]) {
    const dialog = current.nodes.find((node) => node.tagName === "dialog" && attrs(node).id === "site-command-dialog");
    assert.ok(dialog, "Missing command dialog");
    const input = walk(dialog).find((node) => node.tagName === "input" && attrs(node)["data-command-input"] !== undefined);
    assert.equal(attrs(input).role, "combobox");
    assert.equal(attrs(input)["aria-controls"], "command-dialog-results");
    assert.ok(walk(dialog).some((node) => node.tagName === "ul" && attrs(node).role === "listbox"));
  }
  const shell = home.nodes.find((node) => node.tagName === "script" && "data-site-shell" in attrs(node));
  assert.match(attrs(shell).src, /^\/_astro\/site-shell\.[\w-]+\.js$/);
  const shellScript = await load(attrs(shell).src.slice(1));
  assert.match(shellScript, /site-command:open/);
  assert.doesNotMatch(shellScript, /searchParams\.set\("focus", "1"\)/);
});

test("Shared shell keeps route width stable and uses client navigation", async () => {
  for (const current of [home, await page("radar/index.html"), talk]) {
    for (const tag of ["header", "main", "footer"])
      assert.ok(current.nodes.some((node) => node.tagName === tag && attrs(node).class.split(" ").includes("site-shell")));
  }
  const cssFiles = (await readdir(new URL("../dist/_astro/", import.meta.url))).filter((file) => file.endsWith(".css"));
  const css = (await Promise.all(cssFiles.map((file) => load(`_astro/${file}`)))).join("\n");
  assert.match(css, /scrollbar-gutter:stable both-edges/);
  assert.match(css, /cubic-bezier\(\.22,1,\.36,1\)/);
  assert.doesNotMatch(css, /radial-gradient/);
  assert.doesNotMatch(css, /site-signature-line/);
  const homeOutput = await load("index.html");
  assert.match(homeOutput, /astro-view-transitions/);
  assert.match(homeOutput, /data-astro-transition-persist="site-header"/);
  assert.match(homeOutput, /data-site-nav-toggle/);

  assert.match(homeOutput, /data-reveal-group/);
});

test("Motion stays prominent on content pages and static on the resume", async () => {
  const radar = await page("radar/index.html");
  const resume = await page("resume/index.html");
  const homeBody = home.nodes.find((node) => node.tagName === "body");
  const radarBody = radar.nodes.find((node) => node.tagName === "body");
  const resumeBody = resume.nodes.find((node) => node.tagName === "body");
  assert.equal(attrs(homeBody)["data-motion"], "full");
  assert.equal(attrs(radarBody)["data-motion"], "subtle");
  assert.equal(attrs(resumeBody)["data-motion"], "static");
  assert.equal(radar.nodes.filter((node) => attrs(node).class?.split(" ").includes("radar-signal")).length, 3);
});

test("Projects has a dedicated page with the public project list", () => {
  assert.equal(projectsPage.nodes.filter((n) => n.tagName === "h1").length, 1);
  assert.deepEqual(
    walk(projectsPage.nodes.find((n) => n.tagName === "main")).filter((n) => n.tagName === "h2" && attrs(n).id !== "project-list-heading").map(text),
    ["Foliobruma Scanner", "Foliobruma", "Chaud à Grospierres"],
  );
  for (const url of ["https://github.com/AEnguerrand/foliobruma-scanner", "https://foliobruma.com", "https://chaudagrospierres.fr"])
    assert.ok(projectsPage.nodes.some((n) => n.tagName === "a" && attrs(n).href === url));
  const firstProjectImage = projectsPage.nodes.find((n) => n.tagName === "img" && attrs(n).src === "/projects/foliobruma-scanner-icon.png");
  assert.equal(attrs(firstProjectImage).loading, "eager");
  assert.equal(attrs(firstProjectImage).fetchpriority, "high");
});

// Check the public search contract against every built page, not just source templates.
const builtFiles = await readdir(output, { recursive: true });
const builtPages = await Promise.all(builtFiles.filter((f) => f.endsWith(".html")).map(async (file) => ({ file, ...await page(file) })));
const meta = (nodes, name) => attrs(nodes.find((n) => n.tagName === "meta" && (attrs(n).name === name || attrs(n).property === name))).content;
const canonical = (nodes) => attrs(nodes.find((n) => n.tagName === "link" && attrs(n).rel === "canonical")).href;
const graph = (nodes) => JSON.parse(text(nodes.find((n) => attrs(n).type === "application/ld+json")))["@graph"];

test("Quick and full search find contact, projects and talk resources by purpose", async () => {
  const search = await page("search/index.html");
  const items = (page, id) => JSON.parse(text(page.nodes.find(n => attrs(n).id === id)));
  const repositories = JSON.parse(await load("data/repositories.json"));
  const northAmerica = "/talks/kubecon-na-2024/";
  const china = "/talks/kubecon-china-2024/";
  for (const [name, entries] of [
    ["quick", items(home, "site-command-data")],
    ["full", items(search, "site-search-data").items],
  ]) {
    const rows = [
      ...entries,
      ...repositories.map(repo => ({ ...repo, kind: "bookmark", href: `https://github.com/${repo.title}` })),
    ].map(indexItem);
    const links = query => rankResults(rows, query).map(item => item.href);
    for (const query of ["contact", "email", "get in touch"]) {
      assert.equal(links(query)[0], "/#contact", `${name}: ${query}`);
    }
    assert.equal(links("projects")[0], "/projects/", name);
    for (const query of ["Vancouver", "Procurify", "AI development"]) {
      assert.equal(links(query)[0], "/about/", `${name}: ${query}`);
    }
    for (const query of ["weather", "Grospierres", "météo"]) {
      assert.equal(links(query)[0], "https://chaudagrospierres.fr", `${name}: ${query}`);
    }
    assert.deepEqual(links("KubeCon").slice(0, 3), ["/topics/kubecon/", northAmerica, china], name);
    for (const query of ["slides", "PDF"]) assert.equal(links(query)[0], china, `${name}: ${query}`);
    assert.ok(links("slides").includes(northAmerica), name);
    for (const query of ["workshop", "SLSA lab", "slsa"]) assert.equal(links(query)[0], northAmerica, name);
  }
  assert.equal(meta(search.nodes, "description"), "Find talks, projects, repositories, and topics.");
});

test("SEO: every indexed page has unique metadata, a matching canonical, and a sitemap entry", async () => {
  const sitemap = await load("sitemap-0.xml");
  const sitemapUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  const titles = new Set();
  const descriptions = new Set();
  for (const { file, nodes } of builtPages) {
    assert.equal(nodes.filter((n) => n.tagName === "h1").length, 1, `${file}: one H1`);
    const title = text(nodes.find((n) => n.tagName === "title"));
    const description = meta(nodes, "description");
    assert.ok(title && description, `${file}: missing metadata`);
    const url = canonical(nodes);
    const expectedPath = file === "404.html" ? "/404" : file === "index.html" ? "/" : `/${file.replace(/index\.html$/, "")}`;
    const expectedCanonical = expectedPath === "/topics/supply-chain/" ? "/topics/software-supply-chain-security/" : expectedPath;
    assert.equal(url, `https://enguerrand.dev${expectedCanonical}`, file);
    if (expectedPath !== expectedCanonical)
      assert.ok(!sitemapUrls.includes(`https://enguerrand.dev${expectedPath}`), `${file}: alias in sitemap`);
    assert.equal(meta(nodes, "og:url"), url, file);
    assert.equal(meta(nodes, "og:title"), title, file);
    assert.equal(meta(nodes, "twitter:description"), description, file);
    if (meta(nodes, "robots").includes("noindex")) {
      assert.ok(!sitemapUrls.includes(url), `${file}: noindex URL in sitemap`);
    } else {
      assert.ok(!titles.has(title), `${file}: duplicate title`);
      assert.ok(!descriptions.has(description), `${file}: duplicate description`);
      titles.add(title);
      descriptions.add(description);
      assert.ok(sitemapUrls.includes(url), `${file}: missing from sitemap`);
    }
  }
  for (const url of sitemapUrls)
    assert.ok(builtPages.some(({ nodes }) => canonical(nodes) === url), `Sitemap URL has no page: ${url}`);
});

test("SEO: the empty blog stays out of search until a published post exists", async () => {
  const { nodes } = await page("blog/index.html");
  assert.equal(meta(nodes, "robots").includes("noindex"), !hasPosts);
  const sitemap = await load("sitemap-0.xml");
  assert.equal(sitemap.includes("<loc>https://enguerrand.dev/blog/</loc>"), hasPosts);
});

test("SEO: profile metadata identifies the current employer and the projects description is useful", async () => {
  for (const { file, nodes } of builtPages) {
    const person = graph(nodes).find((node) => node["@type"] === "Person");
    assert.equal(person.jobTitle, "Senior Platform Security Engineer", file);
    assert.deepEqual(person.worksFor, { "@type": "Organization", name: "Procurify" }, file);
  }
  for (const file of ["index.html", "about/index.html"])
    assert.match(meta((await page(file)).nodes, "description"), /Senior Platform Security Engineer at Procurify/);
  assert.match(meta(projectsPage.nodes, "description"), /scanning documents, managing paper archives, and recording local weather/);
});

test("SEO: each canonical page has a distinct, valid landscape sharing image", async () => {
  const images = new Map();
  const hashes = new Set();
  for (const { file, nodes } of builtPages) {
    const imageUrl = meta(nodes, "og:image");
    const image = new URL(imageUrl);
    assert.equal(image.origin, "https://enguerrand.dev", file);
    const path = new URL(canonical(nodes)).pathname;
    assert.equal(image.pathname, `/og${path}${path.endsWith("/") ? "index" : ""}.png`, file);
    assert.equal(meta(nodes, "og:image:width"), "1200", file);
    assert.equal(meta(nodes, "og:image:height"), "630", file);
    assert.equal(meta(nodes, "twitter:image"), imageUrl, file);
    assert.equal(meta(nodes, "twitter:image:alt"), meta(nodes, "og:image:alt"), file);
    assert.ok(meta(nodes, "og:image:alt").includes(meta(nodes, "og:title")), file);
    const webpage = graph(nodes).find((node) => node["@id"] === `${canonical(nodes)}#webpage`);
    assert.equal(webpage.primaryImageOfPage.url, imageUrl, file);
    if (images.has(imageUrl)) {
      assert.equal(canonical(nodes), images.get(imageUrl), `${file}: shared image for unrelated pages`);
      continue;
    }
    const buffer = await readFile(new URL(`.${decodeURIComponent(image.pathname)}`, output));
    const info = await sharp(buffer).metadata();
    assert.equal(info.format, "png", file);
    assert.equal(info.width, 1200, file);
    assert.equal(info.height, 630, file);
    const hash = createHash("sha256").update(buffer).digest("hex");
    assert.ok(!hashes.has(hash), `${file}: duplicate card contents`);
    hashes.add(hash);
    images.set(imageUrl, canonical(nodes));
  }
  assert.equal(images.size, builtPages.length - 1, "Only the known topic alias shares an image");
});

test("SEO: page, profile, and article structured data agree with public URLs", () => {
  const websiteDescriptions = new Set();
  for (const { file, nodes } of builtPages) {
    const url = canonical(nodes);
    const data = graph(nodes);
    const webpage = data.find((n) => n["@id"] === `${url}#webpage`);
    assert.equal(webpage.url, url, file);
    assert.equal(webpage.name, meta(nodes, "og:title"), file);
    websiteDescriptions.add(data.find((n) => n["@type"] === "WebSite").description);
    if (["index.html", "about/index.html", "resume/index.html"].includes(file)) {
      assert.equal(webpage["@type"], "ProfilePage");
      assert.equal(webpage.mainEntity["@id"], "https://enguerrand.dev/#person");
    }
    for (const article of data.filter((n) => ["TechArticle", "BlogPosting"].includes(n["@type"]))) {
      assert.equal(article.url, url, file);
      assert.equal(article.mainEntityOfPage, url, file);
      assert.equal(article.author.name, "Enguerrand Allamel", file);
      assert.equal(article.author.url, "https://enguerrand.dev/", file);
      assert.equal(article.image, meta(nodes, "og:image"), file);
      assert.equal(meta(nodes, "article:published_time").slice(0, 10), article.datePublished.slice(0, 10), file);
      assert.equal(meta(nodes, "article:author"), "https://enguerrand.dev/", file);
    }
    for (const list of data.filter((n) => n["@type"] === "BreadcrumbList"))
      assert.equal(list.itemListElement.at(-1).item, url, file);
  }
  assert.equal(websiteDescriptions.size, 1, "Site description must not change on each page");
});

test("SEO: search can be crawled to read noindex and internal links use canonical routes", async () => {
  const robots = await load("robots.txt");
  assert.doesNotMatch(robots, /Disallow:\s*\/search/);
  assert.match(robots, /Sitemap: https:\/\/enguerrand\.dev\/sitemap-index\.xml/);
  assert.match(meta((await page("search/index.html")).nodes, "robots"), /noindex/);
  for (const { file, nodes } of builtPages) {
    for (const link of nodes.filter((n) => n.tagName === "a")) {
      const href = attrs(link).href;
      if (!href?.startsWith("/") || href.startsWith("//")) continue;
      const target = new URL(href, "https://enguerrand.dev");
      if (/\.[a-z0-9]+$/i.test(target.pathname)) continue;
      assert.ok(target.pathname.endsWith("/"), `${file}: noncanonical link ${href}`);
      assert.ok(builtPages.some(({ nodes: targetNodes }) => canonical(targetNodes) === `${target.origin}${target.pathname}`), `${file}: missing link ${href}`);
    }
    const image = new URL(meta(nodes, "og:image"));
    assert.equal(image.origin, "https://enguerrand.dev");
    assert.ok(builtFiles.includes(image.pathname.slice(1)), `${file}: missing social image`);
    assert.equal(meta(nodes, "og:image:width"), "1200");
    assert.equal(meta(nodes, "og:image:height"), "630");
  }
});


// The review found heading and fragment issues outside the original two-page sample.
test("Every page reuses the homepage navigation and footer", () => {
  const links = node => walk(node).filter(item => item.tagName === "a")
    .map(item => ({ href: attrs(item).href, label: text(item).replace(/\s+/g, " ").trim() }));
  const shell = nodes => {
    const nav = nodes.find(node => node.tagName === "nav" && attrs(node)["aria-label"] === "Main navigation");
    const footer = nodes.find(node => node.tagName === "footer");
    assert.ok(nav && footer, "Each page needs the shared navigation and footer");
    const flag = walk(footer).find(node => node.tagName === "span" && text(node) === "🇨🇦");
    assert.ok(flag && attrs(flag)["aria-hidden"] === "true", "The flag is decorative after Canada");
    return { navigation: links(nav), footerLinks: links(footer),
      footerText: text(footer).replace(/\s+/g, " ").trim(),
      footerImages: walk(footer).filter(node => node.tagName === "img").map(node => attrs(node).src) };
  };
  const expected = shell(home.nodes);
  assert.deepEqual(expected.navigation[0], { href: "/", label: "Enguerrand Allamel" });
  assert.deepEqual(expected.footerImages, ["/images/scenic/vancouver-harbour-map-aligned.webp"]);
  for (const { file, nodes } of builtPages) assert.deepEqual(shell(nodes), expected, file);
});

test("All generated pages keep ordered headings, unique IDs, valid fragments, and static output", () => {
  const byPath = new Map(builtPages.map(p => [new URL(canonical(p.nodes)).pathname, p]));
  for (const {file, html, nodes} of builtPages) {
    let previous = 0;
    for (const heading of nodes.filter(n => /^h[1-6]$/.test(n.tagName ?? ""))) {
      const level = Number(heading.tagName[1]);
      assert.ok(level <= previous + 1, `${file}: skipped heading before ${text(heading)}`);
      previous = level;
    }
    const ids = nodes.map(n => attrs(n).id).filter(Boolean);
    assert.equal(new Set(ids).size, ids.length, `${file}: duplicate IDs`);
    for (const a of nodes.filter(n => n.tagName === "a")) {
      const href = attrs(a).href;
      if (!href || (!href.startsWith("/") && !href.startsWith("#"))) continue;
      const url = new URL(href, canonical(nodes));
      if (!url.hash) continue;
      const target = byPath.get(url.pathname);
      assert.ok(target?.nodes.some(n => attrs(n).id === decodeURIComponent(url.hash.slice(1))), `${file}: missing fragment ${href}`);
    }
    assert.doesNotMatch(html, /<astro-island/, `${file}: unexpected hydration`);
  }
});

test("Review fixes keep the concise Home introduction, talks list, and search state", async () => {
  const intro = home.nodes.find(n => attrs(n)["aria-label"] === "Introduction");
  assert.match(text(intro), /I'm a Senior Platform Security Engineer at Procurify, based in Vancouver\./);
  assert.doesNotMatch(text(intro), /Try the (?:KubeCon supply chain )?lab/i);
  assert.equal(home.nodes.some(n => attrs(n).href?.endsWith("#start-with-the-lab")), false);
  assert.ok(talk.nodes.some(n => attrs(n).id === "start-with-the-lab"));
  const archive = await page("talks/index.html");
  assert.equal(archive.nodes.filter(n => n.tagName === "h3").length, 5);
  for (const heading of archive.nodes.filter(n => n.tagName === "h3"))
    assert.equal(walk(heading).filter(n => n.tagName === "a").length, 1);
  const overview = archive.nodes.find(n => attrs(n).id === "overview");
  assert.ok(walk(overview).some(n => attrs(n).href === "/topics/"));
  const formats = archive.nodes.filter(n => attrs(n).class === "talk-formats");
  assert.equal(formats.length, 5);
  assert.equal(formats.filter(n => text(n).includes("Video")).length, 3);
  assert.ok(formats.some(n => /Abstract in English \/ French.*Talk in French/s.test(text(n))));
  assert.ok(formats.some(n => /Video.*Slides.*Lab.*Talk in English/s.test(text(n))));
  const search = await page("search/index.html");
  assert.equal(search.nodes.filter(n => attrs(n)["aria-pressed"] === "true").length, 1);
  assert.deepEqual(search.nodes.filter(n => "data-search-filter" in attrs(n)).map(n => attrs(n)["data-search-filter"]),
    ["all", "talk", "project", ...(hasPosts ? ["post"] : []), "topic", "bookmark", "repository", "page"]);
  assert.ok(search.nodes.some(n => attrs(n).role === "status" && attrs(n)["aria-live"] === "polite"));
  for (const current of builtPages.filter(p => p.file.startsWith("talks/") && p.file !== "talks/index.html")) {
    assert.ok(!graph(current.nodes).some(n => n["@type"] === "VideoObject"), "Do not publish recording metadata with an unverified upload date");
    assert.doesNotMatch(current.html, /https:\/\/github.com\/AEnguerrand\/kubecon-cloudnativecon-china-2024-supply-chain-security["<]/);
    const actions = current.nodes.find(n => attrs(n)["aria-label"] === "Session resources");
    assert.equal(attrs(actions).role, "group", current.file);
    const actionLinks = walk(actions).filter(n => n.tagName === "a");
    assert.ok(actionLinks.length <= 4, "Keep notes, recording, slides, and lab actions compact");
    assert.equal(new Set(actionLinks.map(n => attrs(n).href)).size, actionLinks.length, "Do not repeat a resource in the header");
    const resources = current.nodes.find(n => attrs(n).id === "resources");
    for (const link of walk(resources).filter(n => n.tagName === "a" && /slides|presentation|lab/i.test(text(n)))) {
      assert.ok(actionLinks.some(n => attrs(n).href === attrs(link).href), `Missing direct resource action: ${text(link)}`);
    }
  }
});

test("The shared search dialog has one keyboard selection and a native full search link", () => {
  for (const { file, nodes } of builtPages) {
    const list = nodes.find(node => attrs(node).id === "command-dialog-results");
    assert.ok(attrs(list)["aria-label"], file);
    const options = walk(list).filter(node => attrs(node).role === "option");
    assert.ok(options.length, file);
    assert.equal(options.filter(node => attrs(node)["aria-selected"] === "true").length, 1, file);
    for (const option of options) {
      assert.equal(attrs(option.parentNode).role, "none", file);
      assert.equal(attrs(option).tabindex, "-1", file);
    }
    assert.ok(nodes.some(node => "data-command-more" in attrs(node) && attrs(node).href === "/search/"), file);
    const target = nodes.find(node => attrs(node).id === "main-content");
    assert.equal(attrs(target).tabindex, "-1", file);
    assert.equal(attrs(target)["aria-label"], undefined, file);
  }
});

test("The workshop links to current installation instructions", () => {
  const links = talk.nodes.filter(node => node.tagName === "a").map(node => attrs(node).href);
  assert.ok(links.includes("https://github.com/cli/cli#installation"));
  assert.ok(links.includes("https://docs.sigstore.dev/cosign/system_config/installation/"));
});

test("both KubeCon China slide links open the original local PDF in the correct language", async () => {
  const china = await page("talks/kubecon-china-2024/index.html");
  const slides = china.nodes.filter(node => node.tagName === "a" && attrs(node).href?.endsWith(".pdf"));
  assert.equal(slides.length, 4, "Both PDFs must be available in the header and the resource list");
  for (const [lang, label, digest] of [
    ["en", "English Slides", "5c6e0ad97813d59f2a010454f27b8c0412ca2f4fe5086289a7a9a2b7f27665f0"],
    ["zh", "Chinese Slides (automatic translation)", "0bf179343bc7f70c42c2408417d478ebe1eb8f91444881c8ec37a3af9f901573"],
  ]) {
    const path = `slides/kubecon-china-2024-${lang}.pdf`;
    const pdf = await readFile(new URL(path, output));
    for (const section of ["header", "resources"]) {
      const root = china.nodes.find(n => section === "header"
        ? attrs(n)["aria-label"] === "Session resources" : attrs(n).id === "resources");
      const link = walk(root).find(n => n.tagName === "a" && attrs(n).href === `/${path}`);
      assert.ok(link, `Missing ${label} in ${section}`);
      assert.ok(text(link).includes(label));
      assert.ok(text(link).replace(/\s+/g, " ").includes(`PDF · ${(pdf.length / 1_000_000).toFixed(1)} MB`));
      assert.equal(attrs(link).type, "application/pdf");
      assert.ok("data-astro-reload" in attrs(link));
      assert.equal(attrs(link)["data-astro-prefetch"], "false");
    }
    assert.equal(createHash("sha256").update(pdf).digest("hex"), digest, label);
  }
});
