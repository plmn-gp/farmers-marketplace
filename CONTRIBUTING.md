# Working together

Keep `main` ready to run. Direct pushes skip teammate review and can break
the starting point for both developers. Agree on who owns each task before
editing shared files.

## First setup

Accept your invitation if needed. Sign in with your own GitHub account when
Git prompts you. Install Git and the Node.js version in `.nvmrc`, with npm.

```sh
git clone https://github.com/plmn-gp/farmers-marketplace.git
cd farmers-marketplace
npm ci
npm run dev
```

Visit http://localhost:3000 and stop the server with Ctrl+C.
Use `npm ci` after pulling dependency changes. It replaces local dependencies
using the versions in `package-lock.json`.

## Start a task

Run `git status` first. Finish or save pending work before switching branches.
Replace the example branch name with a short description of your task.

```sh
git switch main
git pull --ff-only origin main
git switch -c feature/home-copy
```

## Check and share your changes

Stop the development server. Run the checks and review what changed.
Stage only the files for your task. This example changes the home page.

```sh
npm run check
git status
git diff
git add src/app/page.tsx
git diff --staged
git commit -m "Clarify the home page introduction"
git push -u origin feature/home-copy
```

`npm run check` covers the website and the mobile app (`npm run check:web` and
`npm run check:mobile` run one of them). It needs `npm ci` here and in `mobile`.
After a change in `supabase`, also run `npm run check:db` with Docker running.
After a new migration, run `npm run types:db` and commit
`mobile/src/lib/database.types.ts`, or `check:db` fails.
`any` and conversions through `unknown` fail the lint: give the value its type.
GitHub runs the same three commands on every pull request, with the Node
version from `.nvmrc`. Merge only when all three are green.

Never commit credentials, local environment files or build output.
On GitHub choose **Compare & pull request**. Set the base to **main**,
describe the change and how you tested it, then request your teammate's review.
Push follow-up commits with `git push` to update the same request.
Merge once your teammate approves and checks pass. Delete the merged branch
on GitHub, switch back to main and run `git pull --ff-only origin main`.

## Stay in sync and resolve conflicts

Keep changes small and coordinate edits to the same files. If main changes
during your task, commit your work first, then run these on your feature branch.

```sh
git fetch origin
git merge origin/main
```

If Git pauses, run `git status`. Open each conflicted file. Compare the text
between `<<<<<<<`, `=======` and `>>>>>>>`. Agree on the intended result,
edit the file to keep it and remove the markers. For dependency conflicts,
agree on package.json first, then use `npm install --package-lock-only` to
reconcile the lockfile. Review the diff and run `npm ci`.

Stage each resolved file with `git add` followed by its path. Repeat the
checks above, run `git commit` to finish the merge and then `git push`.
If unsure, use `git merge --abort` during the conflict and ask your teammate.
If a fast-forward pull fails on main, stop and compare histories together.
Never force-push.
