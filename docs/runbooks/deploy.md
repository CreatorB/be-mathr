# Runbook: deploying Be Mathr to GitHub Pages

Static site. Source in the repo `CreatorB/be-mathr` branch `main`, target the
organisation repo `creatorbe/games` branch `gh-pages` folder `be-mathr/`. Address:
`https://creatorbe.github.io/games/be-mathr/`, hub at `https://creatorbe.github.io/games/`.

## Normal way (automatic workflow)

Every push to `main` runs `.github/workflows/pages.yml`:

1. The `test` job runs `node --test`. The publish job only runs if the tests are green.
2. The `publish` job clones `creatorbe/games` branch `gh-pages` with the deploy key,
   copies `site/` into `be-mathr/`, then pushes with the bot identity.

Check the result:

```bash
gh run list --repo CreatorB/be-mathr --limit 3
curl -s -o /dev/null -w '%{http_code}\n' https://creatorbe.github.io/games/be-mathr/
```

## Manual way (if the workflow fails)

Needs the deploy private key (the shared deploy key of `creatorbe/games`, kept as
`work/secrets/pages_deploy_be_mathr` in the creatorbe workspace) and the GitHub
known_hosts:

```bash
install -m 700 -d ~/.ssh
(umask 077 && tr -d '\r' < <workspace>/work/secrets/pages_deploy_be_mathr > ~/.ssh/deploy)
gh api meta --jq '.ssh_keys[] | "github.com " + .' > ~/.ssh/known_hosts
export GIT_SSH_COMMAND="ssh -i ~/.ssh/deploy -o IdentitiesOnly=yes"
git clone -q --depth 1 --branch gh-pages git@github.com:creatorbe/games.git out
rm -rf out/be-mathr
mkdir -p out/be-mathr
cp -r site/. out/be-mathr/
cd out
git add -A
git -c user.name="CreatorB" -c user.email="creatorb45@gmail.com" commit -m "Publish be-mathr manual"
git push origin gh-pages
```

## Pitfalls

- A new page needs about 10 seconds after the push before the status shows 200.
- The `creatorbe/games` branch `gh-pages` has an `index.html` hub at the root; do not
  delete it.
- The deploy private key must not go into the repo; the copy lives in `work/secrets/`.
