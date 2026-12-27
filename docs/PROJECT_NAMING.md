# Project naming and locations

This repository contains two products. Agri Data is the Next.js website for useful agricultural statistics. Farmers Marketplace is the Expo mobile app for farmers, buyers, producer profiles and listings. The mobile UI also uses the Bulgarian name Местен пазар. Agri Map is an older planning name for the mobile producer directory and does not identify a third application.

| Location | Product and purpose |
| --- | --- |
| Root package.json, package-lock.json | Agri Data website, npm package agri-data-web |
| src/app/ | Next.js routes, including /agri-data and the older marketplace landing page at / |
| src/agri-data/ | Atlas components, datasets, sources, audits and import scripts |
| mobile/ | Farmers Marketplace Expo app, npm package farmers-marketplace-mobile |
| supabase/ | Farmers Marketplace development backend |
| docs/AGRI_DATA_PLAN.md | Website priorities |
| docs/FARMERS_MARKETPLACE_PLAN_v0.3.md | Archived marketplace proposal, previously AgriBG_Product_Plan_v0.3.md |
| mobile/ROADMAP.md | Mobile marketplace roadmap |
| PROJECT_CONTEXT.md | Shared handoff covering both products |

## Filename conventions

Keep framework and tool names such as package.json, layout.tsx, page.tsx, app.json, AGENTS.md and README.md. Use descriptive kebab-case for source modules. comparison-map.tsx replaces history-comparison.tsx because the component supports both region and year comparisons. Dataset and original source filenames retain their theme, year and provenance. Do not add a product prefix to every component or change source filenames for branding.

The current layout deliberately keeps the website at the root and the app in mobile/. Existing scripts, relative data imports and deployment commands depend on these paths. A move into apps/agri-data and apps/farmers-marketplace would be a separate migration requiring command, import and hosting updates.

## Accounts, clones and deployment

The GitHub repository remains plmn-gp/farmers-marketplace and existing local clones retain their folder names. These historical names cover both products. Renaming a package does not rename the repository or a clone.

An optional umbrella repository name is agri-data-and-marketplace. If the owner chooses that rename, update Git remotes in every clone, repository URLs in documentation and hosting integrations. A local folder rename is optional and requires reopening the folder in the editor and checking stored run configurations. Neither rename is required to run the applications.

For Render, use an Agri Data service name such as agri-data, with the repository root as the root directory, npm ci && npm run build as the build command and npm start as the start command. Hosting setup is still pending. Renaming a service may change its public address, so verify the link before sending it for review.

Keep the existing Expo slug farmers-market, owner plmn-gps-team, EAS project ID, URL scheme and Android/iOS identifiers. These identify the existing mobile project and installations. The Expo display name Farmers Marketplace already matches the mobile product. Do not create a replacement Expo project during naming cleanup.

## Agent handoff

Read PROJECT_CONTEXT.md after successful pulls and update it before pushes. The naming update was explicitly requested in the current task. Ordinary edits do not introduce a new context maintenance cadence. Treat this map as the explanation of historical names and keep the two products' data and instructions separate.
