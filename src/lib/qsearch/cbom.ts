// Builds a CycloneDX 1.6 CBOM from qSearch findings, using the standard
// cryptoProperties fields so other tools can read algorithm, key size,
// curve, quantum security level and certificates. Pure: runs in the browser.

import { describeAlgorithm, type AlgorithmInfo } from "./algorithms";
import { isPrivateKey, isTestPath } from "./tags";

export interface CbomFinding {
  algorithm: string;
  classification: string;
  risk: string;
  asset: string;
  evidence: string;
  service: string;
  keyBits?: number | null;
  parameterSet?: string | null;
  certificate?: { subject: string; issuer: string; notValidBefore: string; notValidAfter: string } | null;
}

type Occurrence = { location: string; line?: number; additionalContext?: string };
type Property = { name: string; value: string };

interface Component {
  type: "cryptographic-asset" | "library";
  "bom-ref": string;
  name: string;
  cryptoProperties?: Record<string, unknown>;
  properties?: Property[];
  evidence: { occurrences: Occurrence[] };
}

/** Standard object identifiers, so other tools recognise each algorithm the same way. */
function oidOf(info: AlgorithmInfo): string | null {
  const ml: Record<string, Record<string, string>> = {
    "ML-KEM": { "512": "2.16.840.1.101.3.4.4.1", "768": "2.16.840.1.101.3.4.4.2", "1024": "2.16.840.1.101.3.4.4.3" },
    "ML-DSA": { "44": "2.16.840.1.101.3.4.3.17", "65": "2.16.840.1.101.3.4.3.18", "87": "2.16.840.1.101.3.4.3.19" },
  };
  if (ml[info.family]) return info.parameterSet ? (ml[info.family][info.parameterSet] ?? null) : null;
  const fixed: Record<string, string> = {
    RSA: "1.2.840.113549.1.1.1", // rsaEncryption
    "ECDSA/ECDH": "1.2.840.10045.2.1", // id-ecPublicKey; the curve is given separately
    ECDSA: "1.2.840.10045.2.1",
    ECDH: "1.2.840.10045.2.1",
    Ed25519: "1.3.101.112",
    Ed448: "1.3.101.113",
    X25519: "1.3.101.110",
    X448: "1.3.101.111",
    DSA: "1.2.840.10040.4.1",
    DH: "1.2.840.113549.1.3.1", // dhKeyAgreement (PKCS #3)
    "SHA-1": "1.3.14.3.2.26",
    MD5: "1.2.840.113549.2.5",
    "3DES": "1.2.840.113549.3.7", // des-ede3-cbc
    DES: "1.3.14.3.2.7", // desCBC
    RC4: "1.2.840.113549.3.4",
    RC2: "1.2.840.113549.3.2", // rc2-cbc
  };
  return fixed[info.family] ?? null;
}

/** What to move to. Parameter sets are left to the customer's policy (for example CNSA 2.0 requires the largest). */
function replacementOf(info: AlgorithmInfo | null): string | null {
  if (!info || info.quantumLevel !== 0) return null;
  switch (info.primitive) {
    case "signature":
      return "ML-DSA (FIPS 204)";
    case "kem":
    case "key-agree":
      return "ML-KEM (FIPS 203); X25519MLKEM768 hybrid for TLS 1.3";
    case "hash":
      return "SHA-256 or stronger";
    case "block-cipher":
    case "stream-cipher":
      return "AES-256-GCM";
    default:
      return "ML-KEM (FIPS 203) for key establishment, ML-DSA (FIPS 204) for signatures";
  }
}

/** Weaknesses that exist today, without a quantum computer, as standard CWE numbers. */
function weaknessOf(info: AlgorithmInfo | null): { cwe: number; text: string } | null {
  if (!info) return null;
  if (info.primitive === "hash" && /^(MD5|MD4|SHA-1)$/.test(info.family))
    return { cwe: 328, text: `${info.family} is a weak hash: collisions can be produced today.` };
  if (/^(DES|3DES|RC2|RC4)$/.test(info.family))
    return { cwe: 327, text: `${info.family} is a broken or risky cipher.` };
  if ((info.family === "RSA" || info.family === "DSA" || info.family === "DH") && info.keyBits && info.keyBits < 2048)
    return { cwe: 326, text: `${info.family}-${info.keyBits} is shorter than the 2048-bit minimum.` };
  return null;
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "unnamed";

/** "RSA-2048", "ECDSA/ECDH P-256", "ML-KEM-768", or the name qSearch gave. */
function displayName(info: AlgorithmInfo | null, f: CbomFinding): string {
  if (!info) return f.algorithm;
  if (!info.parameterSet) return info.family;
  return info.family === "ECDSA/ECDH" || (info.family === "RSA/EC" && !/^\d+$/.test(info.parameterSet))
    ? `${info.family} ${info.parameterSet}`
    : `${info.family}-${info.parameterSet}`;
}

/** Paths relative to the scanned project, as other CBOM tools write them. */
const relativePath = (p: string) => p.replace(/^\.\//, "");

function occurrence(f: CbomFinding): Occurrence {
  const line = /^(.+):(\d+)$/.exec(f.evidence);
  if (line) return { location: relativePath(line[1]), line: Number(line[2]) };
  return f.evidence ? { location: relativePath(f.asset), additionalContext: f.evidence } : { location: relativePath(f.asset) };
}

/** What qSearch lists, and what it leaves out. */
export const COVERAGE =
  "Lists quantum-vulnerable, broken (MD5, SHA-1, DES, 3DES, RC2, RC4) and post-quantum algorithms. Safe ones such as AES-256 and SHA-256 are not listed.";

export function buildCbom(
  findings: CbomFinding[],
  meta: { project: string; timestamp: string; serial: string },
): Record<string, unknown> {
  const components = new Map<string, Component>();
  /** Where each component was found: in test files, other files, or both. */
  const scopes = new Map<string, Set<"test" | "production">>();
  /** Component to the components it relies on (a key or certificate to its algorithm). */
  const links = new Map<string, Set<string>>();
  const weaknesses = new Map<string, { cwe: number; text: string; refs: Set<string> }>();

  function add(component: Omit<Component, "evidence">, where: Occurrence, f: CbomFinding) {
    const ref = component["bom-ref"];
    const target = components.get(ref) ?? { ...component, evidence: { occurrences: [] } };
    if (!target.evidence.occurrences.some((o) => JSON.stringify(o) === JSON.stringify(where))) {
      target.evidence.occurrences.push(where);
    }
    components.set(ref, target);
    const scope = scopes.get(ref) ?? new Set();
    scope.add(isTestPath(f.asset) ? "test" : "production");
    scopes.set(ref, scope);
  }

  const link = (from: string, to: string) => links.set(from, (links.get(from) ?? new Set()).add(to));

  /** A private key stored in the files: recorded as key material, never its value. */
  function addPrivateKey(f: CbomFinding, where: Occurrence, algorithmRef: string | null, keyBits: number | null | undefined) {
    const keyRef = `crypto/related-crypto-material/private-key/${slug(relativePath(f.asset))}`;
    add(
      {
        type: "cryptographic-asset",
        "bom-ref": keyRef,
        name: `private-key@${relativePath(f.asset)}`,
        cryptoProperties: {
          assetType: "related-crypto-material",
          relatedCryptoMaterialProperties: {
            type: "private-key",
            ...(algorithmRef && { algorithmRef }),
            ...(keyBits && { size: keyBits }),
          },
        },
        ...(!algorithmRef && {
          properties: [{ name: "lightrider:note", value: "Encrypted; the algorithm cannot be read without the passphrase." }],
        }),
      },
      where,
      f,
    );
    if (algorithmRef) link(keyRef, algorithmRef);
    const w = weaknesses.get("321/private-key") ?? {
      cwe: 321,
      text: "A private key is stored in the scanned files (hard-coded cryptographic key).",
      refs: new Set<string>(),
    };
    w.refs.add(keyRef);
    weaknesses.set("321/private-key", w);
  }

  for (const f of findings) {
    const info = describeAlgorithm(f.algorithm, f.service, f);
    const where = occurrence(f);

    // An encrypted private key whose algorithm cannot be read is still a key in the files.
    if (!info && isPrivateKey(f)) {
      addPrivateKey(f, where, null, undefined);
      continue;
    }

    // A certificate whose key type qSearch does not recognize is still a certificate.
    const fingerprint = /^sha256:([0-9a-f]{64})$/i.exec(f.evidence)?.[1];
    if (!info && fingerprint && /certificate/i.test(f.algorithm)) {
      add(
        {
          type: "cryptographic-asset",
          "bom-ref": `crypto/certificate/${fingerprint.toLowerCase()}`,
          name: f.certificate?.subject || fingerprint.toLowerCase(),
          cryptoProperties: { assetType: "certificate", certificateProperties: { certificateFormat: "X.509" } },
          properties: [{ name: "lightrider:note", value: "Key type not recognized by qSearch: check this certificate by hand." }],
        },
        where,
        f,
      );
      continue;
    }

    if (!info && f.classification === "context") {
      add({ type: "library", "bom-ref": `library/${slug(f.algorithm)}`, name: f.algorithm }, where, f);
      continue;
    }

    const name = displayName(info, f);
    const primitive = info?.primitive ?? "unknown";
    const ref = `crypto/algorithm/${slug(name)}/${primitive}`;
    const oid = info ? oidOf(info) : null;
    const replacement = replacementOf(info);
    add(
      {
        type: "cryptographic-asset",
        "bom-ref": ref,
        name,
        cryptoProperties: {
          assetType: "algorithm",
          algorithmProperties: {
            primitive,
            ...(info?.parameterSet && { parameterSetIdentifier: info.parameterSet }),
            ...(info?.curve && { curve: info.curve }),
            ...(info?.quantumLevel != null && { nistQuantumSecurityLevel: info.quantumLevel }),
          },
          ...(oid && { oid }),
        },
        properties: [
          { name: "lightrider:classification", value: f.classification },
          ...(replacement ? [{ name: "lightrider:replace-with", value: replacement }] : []),
        ],
      },
      where,
      f,
    );

    const weakness = weaknessOf(info);
    if (weakness) {
      const key = `${weakness.cwe}/${name}`;
      const w = weaknesses.get(key) ?? { ...weakness, refs: new Set<string>() };
      w.refs.add(ref);
      weaknesses.set(key, w);
    }

    if (isPrivateKey(f)) addPrivateKey(f, where, ref, info?.keyBits);

    if (f.certificate) {
      const fingerprint = f.evidence.replace(/^sha256:/i, "");
      add(
        {
          type: "cryptographic-asset",
          "bom-ref": `crypto/certificate/${slug(fingerprint)}`,
          name: f.certificate.subject || fingerprint,
          cryptoProperties: {
            assetType: "certificate",
            certificateProperties: {
              subjectName: f.certificate.subject,
              issuerName: f.certificate.issuer,
              // Left out when unreadable: CycloneDX requires a real date here.
              ...(f.certificate.notValidBefore ? { notValidBefore: f.certificate.notValidBefore } : {}),
              ...(f.certificate.notValidAfter ? { notValidAfter: f.certificate.notValidAfter } : {}),
              subjectPublicKeyRef: ref,
              certificateFormat: "X.509",
            },
          },
        },
        where,
        f,
      );
      link(`crypto/certificate/${slug(fingerprint)}`, ref);
    }
  }

  // Where each component was found, so pipelines can treat test code separately.
  for (const [ref, component] of components) {
    const scope = scopes.get(ref)!;
    component.properties = [
      ...(component.properties ?? []),
      { name: "lightrider:scope", value: scope.size === 2 ? "production and test" : [...scope][0] },
    ];
  }

  const refs = [...components.keys()];
  const vulnerabilities = [...weaknesses.values()].map((w, i) => ({
    "bom-ref": `weakness-${i + 1}`,
    id: `LR-QSEARCH-CWE-${w.cwe}-${i + 1}`,
    source: { name: "qSearch" },
    cwes: [w.cwe],
    description: w.text,
    affects: [...w.refs].map((r) => ({ ref: r })),
  }));

  return {
    $schema: "http://cyclonedx.org/schema/bom-1.6.schema.json",
    bomFormat: "CycloneDX",
    specVersion: "1.6",
    serialNumber: `urn:uuid:${meta.serial}`,
    version: 1,
    metadata: {
      timestamp: meta.timestamp,
      tools: { components: [{ type: "application", name: "qSearch", publisher: "Light Rider Inc" }] },
      component: { type: "application", "bom-ref": "scanned-project", name: meta.project },
      // What this CBOM covers, for anyone who reads it without the website.
      properties: [{ name: "lightrider:coverage", value: COVERAGE }],
    },
    components: [...components.values()],
    // The scanned project relies on every component it contains; keys and certificates rely on their algorithms.
    dependencies: [
      { ref: "scanned-project", dependsOn: refs },
      ...[...links].map(([ref, to]) => ({ ref, dependsOn: [...to] })),
    ],
    ...(vulnerabilities.length > 0 && { vulnerabilities }),
  };
}