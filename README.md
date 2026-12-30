# Agri Data and Farmers Marketplace

**Code to grow · Agri.bg** builds an interactive atlas of Bulgarian agriculture. The first release helps readers compare official regional figures, see each region's share and open the original source.

Start with the [product plan and acceptance example](docs/AGRI_DATA_PLAN.md). See the [architecture and import rules](docs/ARCHITECTURE.md) for technical details and [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md) for team handoffs.

| Stage | What to open | Purpose |
| --- | --- | --- |
| 1 · Agri Data | [Atlas home](http://localhost:3000/agri-data) and [vegetables](http://localhost:3000/agri-data/zelenchuci?kultura=tomatoes&pokazatel=production) | Next.js website with agricultural statistics across seven themes. The main `/` address redirects to the atlas. |
| 2 · Farmers Marketplace | [Future directory plan](mobile/ROADMAP.md) and [Expo prototype](mobile/README.md) | Find participating farms and places to buy. The mobile app and its [Supabase backend](supabase/README.md) are separate from the atlas. |

See [project names and file locations](docs/PROJECT_NAMING.md) for the distinction between the two products and historical repository names.

## Run the atlas

Use Git, npm and the Node.js version in `.nvmrc`, which can load TypeScript for the tests. In a checkout containing the [Agri Data changes](https://github.com/plmn-gp/farmers-marketplace/pull/3), run these commands at the repository root.

```sh
npm ci
npm run dev
```

Open [localhost:3000/agri-data](http://localhost:3000/agri-data). Select **Домати → Производство → 2025**. The leading region should be Южен централен with **57 158 т** and **54,3%**. The atlas needs no Expo client, database login or environment file. If `src/app/agri-data/` is absent, check the branch before debugging routing.

If the development server stalls during compilation, stop it and try `npm run build` followed by `npm start`. Use the same atlas URL.

## Check the website

The root application uses Next.js 16 App Router, React 19, TypeScript and Tailwind CSS 4.

| Command from the repository root | Coverage |
| --- | --- |
| `npm test` | Atlas statistics, formatting and boundaries |
| `npm run lint -- src tests` | Website and atlas tests |
| `npm run typecheck` | Generate route types and run TypeScript |
| `npm run build` | Production build |

For work spanning both applications, install dependencies in both directories and run `npm run check`. It covers lint, types and tests of both applications and the website production build. After a change in `supabase`, also run `npm run check:db` with Docker running.

## Remaining work

Physical Android and iOS testing and mobile integration are required. The atlas is a Next.js website and the Expo application remains separate. See [the release checklist](docs/REMAINING_WORK.md) for data, comparisons, accessibility, hosting and Agri.bg integration work.

## Work together

See [CONTRIBUTING.md](CONTRIBUTING.md) for cloning, feature branches and review. Read the updated handoff after pulling and update it before pushing. Keep changes to the two products separate where possible.
