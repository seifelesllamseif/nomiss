#!/bin/sh
set -eu

repo="seifelesllamseif/nomiss"
dir="${NOMISS_INSTALL_DIR:-$HOME/.local/bin}"

fail() {
  echo "nomiss: $1" >&2
  exit 1
}

case "$(uname -s)" in
  Darwin) os=apple-darwin ;;
  Linux) os=unknown-linux-musl ;;
  *) fail "no build for $(uname -s); install with: cargo install --git https://github.com/$repo" ;;
esac
case "$(uname -m)" in
  arm64 | aarch64) arch=aarch64 ;;
  x86_64 | amd64) arch=x86_64 ;;
  *) fail "no build for $(uname -m); install with: cargo install --git https://github.com/$repo" ;;
esac

archive="nomiss-$arch-$os.tar.gz"
url="https://github.com/$repo/releases/latest/download"
[ -z "${NOMISS_VERSION:-}" ] || url="https://github.com/$repo/releases/download/v${NOMISS_VERSION#v}"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

curl -fsSL "$url/$archive" -o "$tmp/$archive" || fail "could not download $url/$archive"
curl -fsSL "$url/checksums.txt" -o "$tmp/checksums.txt" || fail "could not download the checksums"
expected="$(grep " $archive\$" "$tmp/checksums.txt" | cut -d' ' -f1)"
actual="$( (sha256sum "$tmp/$archive" 2>/dev/null || shasum -a 256 "$tmp/$archive") | cut -d' ' -f1)"
[ -n "$expected" ] && [ "$expected" = "$actual" ] || fail "checksum mismatch for $archive"

tar -xzf "$tmp/$archive" -C "$tmp"
mkdir -p "$dir"
mv "$tmp/nomiss" "$dir/nomiss"
chmod +x "$dir/nomiss"
echo "installed $("$dir/nomiss" --version) to $dir/nomiss"

case ":$PATH:" in
  *":$dir:"*) ;;
  *) echo "add it to your PATH: export PATH=\"$dir:\$PATH\"" ;;
esac
