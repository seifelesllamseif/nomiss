#!/usr/bin/env bash
set -euo pipefail

version="$1"
dist="$(cd "$2" && pwd)"
here="$(cd "$(dirname "$0")" && pwd)"
repo="https://github.com/seifelesllamseif/nomiss"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

targets=(
  "aarch64-apple-darwin darwin arm64"
  "x86_64-apple-darwin darwin x64"
  "x86_64-unknown-linux-musl linux x64"
  "aarch64-unknown-linux-musl linux arm64"
  "x86_64-pc-windows-msvc win32 x64"
)

publish() {
  local dir="$1" name="$2"
  if npm view "$name@$version" version >/dev/null 2>&1; then
    echo "$name@$version is already on npm"
  else
    (cd "$dir" && npm publish --access public --provenance)
  fi
}

optional=""
for entry in "${targets[@]}"; do
  read -r target os cpu <<<"$entry"
  name="nomiss-$os-$cpu"
  dir="$work/$name"
  mkdir -p "$dir"
  tar -xzf "$dist/nomiss-$target.tar.gz" -C "$dir"
  cat > "$dir/package.json" <<JSON
{
  "name": "$name",
  "version": "$version",
  "description": "The nomiss binary for $os $cpu",
  "license": "MIT",
  "repository": { "type": "git", "url": "git+$repo.git" },
  "os": ["$os"],
  "cpu": ["$cpu"],
  "preferUnplugged": true
}
JSON
  publish "$dir" "$name"
  optional="$optional\"$name\": \"$version\","
done

main="$work/nomiss"
cp -R "$here/nomiss" "$main"
cp "$here/../../LICENSE" "$main/"
# npmjs.com cannot resolve the README's relative paths: point images and links at this release on GitHub.
raw="https://raw.githubusercontent.com/seifelesllamseif/nomiss/v$version" blob="$repo/blob/v$version"
RAW="$raw" BLOB="$blob" perl -pe '
  s{(!\[[^\]]*\]\(|src=")(?!https?:|#)(?:\./)?}{$1$ENV{RAW}/}g;
  s{(\]\(|href=")(?!https?:|#|mailto:)(?:\./)?}{$1$ENV{BLOB}/}g;
' "$here/../../README.md" > "$main/README.md"
if grep -nE '(src|href)="[^h#]|\]\([^h#]' "$main/README.md"; then
  echo "relative paths left in the npm README" >&2
  exit 1
fi
cat > "$main/package.json" <<JSON
{
  "name": "nomiss",
  "version": "$version",
  "description": "An engineering lifecycle map kept in markdown: a reusable blueprint, a per-project map your AI agents keep current, and a live local view.",
  "license": "MIT",
  "repository": { "type": "git", "url": "git+$repo.git" },
  "homepage": "$repo#readme",
  "keywords": ["engineering", "lifecycle", "checklist", "ai-agents", "skill", "claude-code", "codex", "markdown"],
  "bin": { "nomiss": "bin/nomiss.js" },
  "files": ["bin/"],
  "optionalDependencies": { ${optional%,} }
}
JSON
publish "$main" nomiss
