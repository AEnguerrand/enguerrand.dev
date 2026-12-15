# Local design gallery

Run these commands from the repository root with Node.js 22.23.4 or later.

```sh
npm ci
npx playwright install chromium
npm run designs
```

Open the address that the command prints. Use the gallery to compare two designs, preview a phone layout, or save a shortlist in your browser. Each preview opens as a local site. Press Control-C to stop the servers.

The gallery uses 24 consecutive loopback ports starting at 4870. Set `DESIGN_PORT` to change the first port. Run `npm run designs -- --check` to build the gallery, check all 23 homepages at three widths, and stop the servers.

- `first/` holds the first 11 layouts, including First Snow.
- `animated/` holds the second 11 layouts with interactive scenes. The gallery also shows the current homepage from the checkout.
- `components/` shares site content and markup. `web/` holds the preview styles, artwork and motion code.
- `astro.config.mjs` adds the preview routes only during the gallery build. The public build does not include these routes or artwork.

The command writes the previews to `output/designs/`. Open `output/designs/Design gallery.html` for an offline comparison with static screenshots. Use the local servers to test animation, navigation and interactions. The inner pages use the current site content.
