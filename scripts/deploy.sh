#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"

usage() {
  printf 'Usage: bash scripts/deploy.sh [--env <production|preview>] [--dry-run]\n'
  printf '\n'
  printf 'Prints the deployment plan of the Be Mathr static site. The script only\n'
  printf 'prints the plan: it changes no file and makes no network call.\n'
  printf '\n'
  printf 'Options:\n'
  printf '  --env <name>  target to plan, production (default) or preview\n'
  printf '  --dry-run     print the plan only, the default and only mode\n'
  printf '  -h, --help    show this help\n'
}

env_name="production"

while [ "$#" -gt 0 ]; do
  case "$1" in
    --env)
      if [ "$#" -lt 2 ]; then
        printf 'missing value for --env\n' >&2
        usage >&2
        exit 2
      fi
      env_name="$2"
      shift 2
      ;;
    --env=*)
      env_name="${1#*=}"
      shift
      ;;
    --dry-run)
      shift
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      printf 'unknown argument: %s\n' "$1" >&2
      usage >&2
      exit 2
      ;;
  esac
done

case "$env_name" in
  production|preview) ;;
  *)
    printf 'unknown environment: %s\n' "$env_name" >&2
    printf 'known environments: production, preview\n' >&2
    exit 2
    ;;
esac

printf '== Be Mathr deployment plan ==\n'
printf 'environment  : %s\n' "$env_name"
printf 'mode         : dry run, the default and only mode\n'
printf 'repository   : CreatorB/be-mathr\n'

if [ "$env_name" = "production" ]; then
  printf 'source       : branch main\n'
  printf 'target       : creatorbe/games branch gh-pages folder be-mathr/\n'
  printf 'public url   : https://creatorbe.github.io/games/be-mathr/\n'
  printf 'workflow     : .github/workflows/pages.yml\n'
  printf '\n== steps ==\n'
  printf '%s\n' '1. run the test suite:'
  printf '%s\n' '   node --test'
  printf '%s\n' '2. publish, the workflow copies site/ into the target branch and folder:'
  printf '%s\n' '   git push origin main'
  printf '%s\n' '3. verify the published site:'
  printf '%s\n' "   curl -s -o /dev/null -w '%{http_code}' 'https://creatorbe.github.io/games/be-mathr/?t=\$(date +%s)'"
  printf '%s\n' '   gh run list --repo CreatorB/be-mathr --limit 3'
  printf '\n== notes ==\n'
  printf '%s\n' 'service worker: bump CACHE_VERSION in site/sw.js when a core asset changes'
  printf '%s\n' 'cache purge   : none, this target has no purge step'
  printf '%s\n' 'environments  : one public target only, so there is no staging server'
  printf '%s\n' 'gate          : local preview plus the test job of the pull request'
else
  printf 'source       : working tree of branch main\n'
  printf 'target       : local preview, nothing is published\n'
  printf 'public url   : none, this repository publishes from main only\n'
  printf 'workflow     : .github/workflows/pages.yml, the publish job runs on push to main\n'
  printf '\n== steps ==\n'
  printf '%s\n' '1. run the test suite:'
  printf '%s\n' '   node --test'
  printf '%s\n' '2. start the local preview server:'
  printf '%s\n' '   node scripts/serve.js'
  printf '%s\n' '3. verify the preview:'
  printf '%s\n' "   curl -s -o /dev/null -w '%{http_code}' 'http://127.0.0.1:8123/?t=\$(date +%s)'"
  printf '\n== notes ==\n'
  printf '%s\n' 'publishing   : only the production plan publishes to the public site'
  printf '%s\n' 'cache purge  : none, this target has no purge step'
fi

printf '\ndry run: nothing was executed and no network call was made.\n'
