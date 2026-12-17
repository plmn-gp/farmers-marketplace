# Farmers Marketplace

Farmers Marketplace aims to connect Bulgarian farmers with local consumers.
The current app is a landing page. Our first goals are to help people discover
local producers and see what they offer.

## Map prototype

The Expo app is in [mobile](mobile/README.md). The root Next.js app is a separate landing page.
After installing dependencies in both directories with npm ci and npm --prefix mobile ci,
run `npm run check` at the repository root to lint and type-check both apps and run the mobile tests.

## Run locally

Install Git and Node.js with npm. Next.js requires Node.js 20.9 or newer.
Use a supported LTS release. You need repository access to clone a private copy.

```sh
git clone https://github.com/plmn-gp/farmers-marketplace.git
cd farmers-marketplace
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Edit `src/app/page.tsx` to change
the home page. Stop the server with Ctrl+C. No database or environment file
is required for this version.

## Stack and checks

The app uses Next.js 16 (App Router), React 19, TypeScript and Tailwind CSS 4.
ESLint checks the code. Run these commands from the project directory.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server with live updates |
| `npm run lint` | Check code with ESLint |
| `npx tsc --noEmit` | Check types without compiling JavaScript |
| `npm run build` | Create the optimized production build |
| `npm start` | Serve the last successful production build locally |

For a production preview, stop the development server, run `npm run build`,
then `npm start` and visit the same address.

## Work together

Start each task from an updated `main`, push a short-lived feature branch
and open a pull request for your teammate to review. See
[CONTRIBUTING.md](CONTRIBUTING.md) for the commands and conflict examples.
