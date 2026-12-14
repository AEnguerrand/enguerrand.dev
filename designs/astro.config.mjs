// Only the design command uses this entry point. Never add these routes to the public build.
import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import react from "@astrojs/react";

export default defineConfig({
  site: "https://enguerrand.dev",
  output: "static",
  outDir: "./output/designs/site",
  cacheDir: "./output/designs/cache",
  integrations: [
    mdx(),
    react(),
    {
      name: "local-homepage-designs",
      hooks: {
        "astro:config:setup"({ injectRoute }) {
          injectRoute({
            pattern: "/versions/[id]",
            entrypoint: new URL("./[id].astro", import.meta.url),
            prerender: true,
          });
        },
      },
    },
  ],
});
