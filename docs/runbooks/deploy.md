# Runbook: deploy Math Kids ke GitHub Pages

Halaman statis. Sumber di repo `CreatorB/math-kids` branch `main`, tujuan di repo
organisasi `creatorbe/games` branch `gh-pages` folder `math-kids/`. Alamat:
`https://creatorbe.github.io/games/math-kids/`, hub di `https://creatorbe.github.io/games/`.

## Cara biasa (workflow otomatis)

Setiap push ke `main` menjalankan `.github/workflows/pages.yml`:

1. Job `test` menjalankan `node --test`. Job publish hanya jalan kalau tes hijau.
2. Job `publish` mengkloning `creatorbe/games` branch `gh-pages` lewat kunci deploy,
   menyalin `site/` ke `math-kids/`, lalu mendorong dengan identitas bot.

Cek hasil:

```bash
gh run list --repo CreatorB/math-kids --limit 3
curl -s -o /dev/null -w '%{http_code}\n' https://creatorbe.github.io/games/math-kids/
```

## Cara manual (kalau workflow gagal)

Butuh kunci privat deploy (`work/secrets/pages_deploy_mathkids` di workspace creatorbe) dan
known_hosts GitHub:

```bash
install -m 700 -d ~/.ssh
(umask 077 && tr -d '\r' < <workspace>/work/secrets/pages_deploy_mathkids > ~/.ssh/deploy)
gh api meta --jq '.ssh_keys[] | "github.com " + .' > ~/.ssh/known_hosts
export GIT_SSH_COMMAND="ssh -i ~/.ssh/deploy -o IdentitiesOnly=yes"
git clone -q --depth 1 --branch gh-pages git@github.com:creatorbe/games.git out
rm -rf out/math-kids
mkdir -p out/math-kids
cp -r site/. out/math-kids/
cd out
git add -A
git -c user.name="CreatorB" -c user.email="creatorb45@gmail.com" commit -m "Publish math-kids manual"
git push origin gh-pages
```

## Jebakan

- Halaman baru butuh sekitar 10 detik setelah push sebelum status 200 terlihat.
- `creatorbe/games` branch `gh-pages` punya `index.html` hub di root; jangan dihapus.
- Kunci privat deploy tidak boleh masuk repo; salinannya ada di `work/secrets/`.
