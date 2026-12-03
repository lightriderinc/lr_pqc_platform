# qSearch scanner

The qSearch page (`src/app/qsearch/actions.ts`) runs the program in this
folder on every upload: `qsearch` on Linux, `qsearch.exe` on Windows.

| File | Version | Notes |
| --- | --- | --- |
| `qsearch` | 1.5.0 | Static Linux x86-64 build. Checksum in `qsearch.sha256`, verified by CI |
| `qsearch.exe` | 1.0.0 | Older build; results on Windows differ from Linux |

Source: the Veloce repository, `qsearch/`, plus `scanner-source.patch` in this
folder. The patch holds every change since Veloce commit `445e46f` that is not
yet merged into Veloce: the key and certificate collector, whole-word and
any-case matching, new patterns, low confidence for comments (1.4.0); one
finding per use when several patterns match one call, C# and .NET cryptography
classes, ECDiffieHellman reported as ECDH (1.4.1); and in 1.5.0 calls split
across lines, text inside messages, Python docstrings and test names listed as
mentions rather than counted. Merge it into Veloce before building a
replacement from Veloce, or these fixes are lost.

To rebuild `qsearch` and check it is the program this website runs (the build
is reproducible: the same source and toolchain give the same bytes):

```bash
git -C <veloce clone> worktree add ../qsearch-1.5.0 445e46f
cd ../qsearch-1.5.0 && git apply <this repo>/qsearch-service/scanner-source.patch
cd qsearch && RUSTFLAGS="-C target-feature=+crt-static" \
  cargo build --release --locked --target x86_64-unknown-linux-gnu
sha256sum target/x86_64-unknown-linux-gnu/release/qsearch   # must match qsearch.sha256
```

Built with Rust 1.97.0. Replacing `qsearch` also means updating
`qsearch.sha256` and `scanner-source.patch` in the same commit, and repeating
the precision measurement in `accuracy/` before release.

The scanner runs with an empty environment, so it never sees the website's
secrets. `server.py` is a standalone HTTP wrapper; the website does not use it.
