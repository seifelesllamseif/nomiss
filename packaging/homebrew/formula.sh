#!/usr/bin/env bash
set -euo pipefail

version="$1"
checksums="$2"
base="https://github.com/seifelesllamseif/nomiss/releases/download/v$version"
sha() { grep "nomiss-$1.tar.gz" "$checksums" | cut -d' ' -f1; }

cat <<RUBY
class Nomiss < Formula
  desc "Engineering lifecycle map in markdown, kept current by your AI agents"
  homepage "https://github.com/seifelesllamseif/nomiss"
  version "$version"
  license "MIT"

  on_macos do
    on_arm do
      url "$base/nomiss-aarch64-apple-darwin.tar.gz"
      sha256 "$(sha aarch64-apple-darwin)"
    end
    on_intel do
      url "$base/nomiss-x86_64-apple-darwin.tar.gz"
      sha256 "$(sha x86_64-apple-darwin)"
    end
  end

  on_linux do
    on_arm do
      url "$base/nomiss-aarch64-unknown-linux-musl.tar.gz"
      sha256 "$(sha aarch64-unknown-linux-musl)"
    end
    on_intel do
      url "$base/nomiss-x86_64-unknown-linux-musl.tar.gz"
      sha256 "$(sha x86_64-unknown-linux-musl)"
    end
  end

  def install
    bin.install "nomiss"
  end

  test do
    assert_match version.to_s, shell_output("#{bin}/nomiss --version")
  end
end
RUBY
