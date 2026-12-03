# qSearch precision

How often a finding counted on the qSearch page is a real use of the
algorithm, measured by hand. Repeat this before releasing a new scanner build.

## Method

1. Scan public projects through the website code (the same downloads users get).
2. Draw a random sample of findings that are **counted** in the page totals
   (not those listed as comments, documentation, messages or test names).
3. Read each finding's line in the source and label it:
   - **use**: code, configuration, key material or test code that uses,
     selects, configures or carries that algorithm;
   - **not a use**: the name only appears in a label, title, identifier or
     sample text;
   - **wrong detail**: a real use, but with the wrong key size or service.
4. Precision = uses ÷ sample size.

Projects: Keats/jsonwebtoken (Rust), golang-jwt/jwt (Go), jwt-dotnet/jwt
(C#), jwt/ruby-jwt (Ruby), jwtk/jjwt (Java), libssh2 (C), auth0
node-jsonwebtoken (JavaScript), paramiko (Python), phpseclib (PHP), and a
small payments demo. Snapshots scanned 2–3 December 2026.

## Results

| Sample | Scanner | Size | Uses | Precision |
| --- | --- | --- | --- | --- |
| A (used to choose the 1.5.0 fixes) | 1.4.1 | 285 | 272 | 95.4% |
| A, re-checked (5 no longer counted) | 1.5.0 | 280 | 272 | 97.1% |
| B (fresh, drawn after the fixes) | 1.5.0 | 90 | 86 | **95.6%** |

Sample B is the figure to quote: sample A was used to choose the fixes, so its
re-check is biased upward. On sample A, 1.5.0 still counts all 269 real uses
(none lost), removes 5 of the 13 false findings, and corrects all 3 wrong
details (RSA-OAEP shown as key establishment; `PS512` no longer read as a
512-bit key; `rsa.generate_private_key` shown as RSA 2048).

## Known limits (left as is)

The name appears but is not a use, and the scanner counts it:

- test-case titles in table-driven tests, such as `"Basic ES256"` in Go;
- identifiers that contain an algorithm name, such as `ed25519TestData`;
- sample key strings in tests that check a key is rejected;
- feature-report text such as libssh2's `"RC4:"` on/off string;
- a regex that recognises key formats by name, and key comment labels such as
  `ed25519-key-20181105`.

Telling these apart from real uses needs knowledge of what the code means, not
the line alone, and the rules tried so far also hid real uses. They make up
about 4–5% of counted findings.

## Files

- `sample-a-labels.json`, `sample-b-labels.json`: each labelled finding
  (project, file, line, algorithm, verdict, reason). Code excerpts are not
  stored; read the line in the project's source.
