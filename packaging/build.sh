#!/bin/sh
# Builds the program people download: packaging/build.sh <target>, into target/<target>/release.
# The same as `cargo build --release`, a sixth smaller: Rust's own library is built along with nomiss, for size, and
# without what names the functions in a crash report, since a stripped program has no names left to give.
# Cargo still calls those two flags unstable, and RUSTC_BOOTSTRAP makes the released compiler take them.
set -eu
rustup target add "$1"
rustup component add rust-src
# A new Windows lacks half of the C runtime (VCRUNTIME140.dll) until some other program brings it: nomiss carries what it
# uses of that half. The other, ucrt, is part of Windows since 10.
case "$1" in *-msvc) export RUSTFLAGS="-Ctarget-feature=+crt-static -Clink-arg=/NODEFAULTLIB:libucrt.lib -Clink-arg=/DEFAULTLIB:ucrt.lib" ;; esac
RUSTC_BOOTSTRAP=1 cargo build --release --locked --target "$1" \
  -Zbuild-std=std,panic_unwind -Zbuild-std-features=panic-unwind,optimize_for_size
