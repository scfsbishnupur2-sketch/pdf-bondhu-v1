(function (global) {
  "use strict";

  var PKI_BUNDLE_URL = "./vendor/pki/pki-bundle.mjs";
  var TRUSTED_ROOTS_URL = "./vendor/pki/trusted-roots.json";
  var STREAM_CHUNK_BYTES = 1024 * 1024; // 1 MB chunks for large PDFs
  var SCAN_OVERLAP_BYTES = 8192;

  var pkiLoadPromise = null;
  var rootsLoadPromise = null;

  var DIGEST_OIDS = {
    "1.3.14.3.2.26": { name: "SHA-1", nobleKey: "sha1", legacy: true },
    "2.16.840.1.101.3.4.2.4": { name: "SHA-224", nobleKey: "sha224", legacy: false },
    "2.16.840.1.101.3.4.2.1": { name: "SHA-256", nobleKey: "sha256", legacy: false },
    "2.16.840.1.101.3.4.2.2": { name: "SHA-384", nobleKey: "sha384", legacy: false },
    "2.16.840.1.101.3.4.2.3": { name: "SHA-512", nobleKey: "sha512", legacy: false }
  };

  var RSA_PKCS1_SIG_OIDS = {
    "1.2.840.113549.1.1.1": null, // rsaEncryption (algorithm comes from digestAlgorithm)
    "1.2.840.113549.1.1.5": "SHA-1",
    "1.2.840.113549.1.1.14": "SHA-224",
    "1.2.840.113549.1.1.11": "SHA-256",
    "1.2.840.113549.1.1.12": "SHA-384",
    "1.2.840.113549.1.1.13": "SHA-512"
  };

  var ECDSA_SIG_OIDS = {
    "1.2.840.10045.2.1": null, // ecPublicKey
    "1.2.840.10045.4.1": "SHA-1",
    "1.2.840.10045.4.3.1": "SHA-224",
    "1.2.840.10045.4.3.2": "SHA-256",
    "1.2.840.10045.4.3.3": "SHA-384",
    "1.2.840.10045.4.3.4": "SHA-512"
  };

  var EC_CURVE_OIDS = {
    "1.2.840.10045.3.1.7": { namedCurve: "P-256", coordBytes: 32 },
    "1.3.132.0.34": { namedCurve: "P-384", coordBytes: 48 },
    "1.3.132.0.35": { namedCurve: "P-521", coordBytes: 66 }
  };

  var RDN_LABELS = {
    "2.5.4.3": "CN",
    "2.5.4.10": "O",
    "2.5.4.11": "OU",
    "2.5.4.8": "ST",
    "2.5.4.7": "L",
    "2.5.4.6": "C",
    "2.5.4.5": "SERIALNUMBER",
    "1.2.840.113549.1.9.1": "E",
    "0.9.2342.19200300.100.1.1": "UID"
  };

  var KEY_USAGE_NAMES = [
    "Digital Signature",
    "Non-Repudiation",
    "Key Encipherment",
    "Data Encipherment",
    "Key Agreement",
    "Certificate Sign",
    "CRL Sign",
    "Encipher Only",
    "Decipher Only"
  ];

  var EKU_OIDS = {
    "1.3.6.1.5.5.7.3.1": "TLS Server Auth",
    "1.3.6.1.5.5.7.3.2": "TLS Client Auth",
    "1.3.6.1.5.5.7.3.3": "Code Signing",
    "1.3.6.1.5.5.7.3.4": "Email Protection",
    "1.3.6.1.5.5.7.3.8": "Time Stamping",
    "1.3.6.1.4.1.311.10.3.12": "Document Signing (Microsoft)",
    "1.2.840.113583.1.1.5": "Adobe Authentic Documents Trust",
    "2.16.840.1.113733.1.6.15": "Document Signing"
  };

  async function ensurePki() {
    if (!pkiLoadPromise) {
      pkiLoadPromise = (async function () {
        var modUrl = new URL(PKI_BUNDLE_URL, global.location.href).href;
        var bundle = await import(modUrl);
        if (bundle.pkijs && typeof bundle.pkijs.setEngine === "function" && global.crypto && global.crypto.subtle) {
          try {
            bundle.pkijs.setEngine(
              "oneoraWebCrypto",
              new bundle.pkijs.CryptoEngine({
                name: "oneoraWebCrypto",
                crypto: global.crypto,
                subtle: global.crypto.subtle
              })
            );
          } catch (e) {}
        }
        return bundle;
      })().catch(function (err) {
        pkiLoadPromise = null;
        throw err;
      });
    }
    return pkiLoadPromise;
  }

  async function ensureTrustedRoots(bundle, extraRoots) {
    if (!rootsLoadPromise) {
      rootsLoadPromise = (async function () {
        var url = new URL(TRUSTED_ROOTS_URL, global.location.href).href;
        var resp = await fetch(url, { cache: "force-cache" });
        if (!resp.ok) throw new Error("Failed to load bundled trusted roots");
        var list = await resp.json();
        return parseRootEntries(bundle, Array.isArray(list) ? list : []);
      })().catch(function () {
        return [];
      });
    }
    var baseRoots = await rootsLoadPromise;
    if (Array.isArray(extraRoots) && extraRoots.length) {
      var parsedExtra = parseRootEntries(bundle, extraRoots);
      return baseRoots.concat(parsedExtra);
    }
    return baseRoots;
  }

  function parseRootEntries(bundle, list) {
    var parsed = [];
    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      if (!item || !item.derBase64) continue;
      try {
        var der = base64ToUint8(item.derBase64);
        var asn = bundle.asn1js.fromBER(der.buffer);
        if (asn.offset === -1) continue;
        var cert = new bundle.pkijs.Certificate({ schema: asn.result });
        var fp = item.sha256 ? String(item.sha256).replace(/:/g, "").toUpperCase() : bytesToHex(bundle.sha256(der)).toUpperCase();
        parsed.push({
          name: item.name || extractRdnSummary(cert.subject).CN || "Trusted Root",
          category: item.category || "Trusted Root CA",
          sha256: fp,
          subject: item.subject || formatRdn(cert.subject),
          cert: cert,
          der: der
        });
      } catch (e) {}
    }
    return parsed;
  }

  function base64ToUint8(b64) {
    var clean = String(b64 || "").replace(/-----BEGIN CERTIFICATE-----|-----END CERTIFICATE-----|\s+/g, "");
    var bin = atob(clean);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function bytesToHex(u8) {
    var s = "";
    for (var i = 0; i < u8.length; i++) {
      var h = u8[i].toString(16);
      s += h.length === 1 ? "0" + h : h;
    }
    return s;
  }

  function formatFingerprint(hex) {
    var clean = String(hex || "").toUpperCase();
    return clean.replace(/(.{2})(?=.)/g, "$1:");
  }

  function constTimeEqual(a, b) {
    if (!a || !b || a.length !== b.length) return false;
    var diff = 0;
    for (var i = 0; i < a.length; i++) diff |= (a[i] ^ b[i]);
    return diff === 0;
  }

  function uint8ToLatin1(u8) {
    var CHUNK = 0x8000;
    var parts = [];
    for (var i = 0; i < u8.length; i += CHUNK) {
      parts.push(String.fromCharCode.apply(null, u8.subarray(i, Math.min(i + CHUNK, u8.length))));
    }
    return parts.join("");
  }

  function decodePdfString(raw) {
    if (!raw) return "";
    var trimmed = String(raw).trim();
    if (trimmed.charAt(0) === "(" && trimmed.charAt(trimmed.length - 1) === ")") {
      var inner = trimmed.slice(1, -1);
      inner = inner.replace(/\\([()\\])/g, "$1").replace(/\\n/g, " ").replace(/\\r/g, "");
      if (inner.length >= 2 && inner.charCodeAt(0) === 254 && inner.charCodeAt(1) === 255) {
        var out = "";
        for (var i = 2; i + 1 < inner.length; i += 2) {
          out += String.fromCharCode((inner.charCodeAt(i) << 8) | inner.charCodeAt(i + 1));
        }
        return out.trim();
      }
      return inner.trim();
    }
    if (trimmed.charAt(0) === "<" && trimmed.charAt(trimmed.length - 1) === ">") {
      var hex = trimmed.slice(1, -1).replace(/\s+/g, "");
      if (hex.toLowerCase().indexOf("feff") === 0) {
        var out2 = "";
        for (var j = 4; j + 3 < hex.length; j += 4) {
          out2 += String.fromCharCode(parseInt(hex.slice(j, j + 4), 16));
        }
        return out2.trim();
      }
      var out3 = "";
      for (var k = 0; k + 1 < hex.length; k += 2) {
        var code = parseInt(hex.slice(k, k + 2), 16);
        if (code >= 32 && code <= 126) out3 += String.fromCharCode(code);
      }
      return out3.trim();
    }
    return trimmed;
  }

  function parsePdfDate(rawDate) {
    var clean = decodePdfString(rawDate);
    if (!clean) return null;
    var m = clean.match(/D:(\d{4})(\d{2})?(\d{2})?(\d{2})?(\d{2})?(\d{2})?([+-Z])?(\d{2})?'?(\d{2})?/);
    if (!m) return null;
    var y = parseInt(m[1], 10);
    var mo = parseInt(m[2] || "01", 10) - 1;
    var d = parseInt(m[3] || "01", 10);
    var hh = parseInt(m[4] || "00", 10);
    var mm = parseInt(m[5] || "00", 10);
    var ss = parseInt(m[6] || "00", 10);
    var tzSign = m[7] || "";
    var tzH = parseInt(m[8] || "0", 10);
    var tzM = parseInt(m[9] || "0", 10);
    var ms = Date.UTC(y, mo, d, hh, mm, ss);
    if (tzSign === "+") ms -= (tzH * 60 + tzM) * 60000;
    else if (tzSign === "-") ms += (tzH * 60 + tzM) * 60000;
    return new Date(ms);
  }

  function extractPdfDictField(dictChunk, key) {
    var regex = new RegExp("\\/" + key + "\\s*(\\((?:\\\\.|[^\\\\()])*\\)|<[0-9A-Fa-f\\s]+>|\\/[^\\s\\/\\[\\]<>()]+)", "m");
    var m = dictChunk.match(regex);
    if (!m) return "";
    return m[1].charAt(0) === "/" ? m[1].slice(1) : decodePdfString(m[1]);
  }

  function hexToDerBytes(hexStr) {
    var clean = String(hexStr || "").replace(/\s+/g, "");
    var len = Math.floor(clean.length / 2);
    var bytes = new Uint8Array(len);
    for (var i = 0; i < len; i++) {
      bytes[i] = parseInt(clean.substr(i * 2, 2), 16) || 0;
    }
    if (bytes.length < 4 || bytes[0] !== 0x30) {
      return { bytes: bytes, validHeader: false };
    }
    // Determine exact DER SEQUENCE total length without dropping genuine 0x00 trailing octets
    var lenByte = bytes[1];
    var totalTlvLen = 0;
    if ((lenByte & 0x80) === 0) {
      totalTlvLen = 2 + lenByte;
    } else {
      var numLenBytes = lenByte & 0x7f;
      if (numLenBytes >= 1 && numLenBytes <= 4 && 2 + numLenBytes <= bytes.length) {
        var contentLen = 0;
        for (var k = 0; k < numLenBytes; k++) {
          contentLen = (contentLen * 256) + bytes[2 + k];
        }
        totalTlvLen = 2 + numLenBytes + contentLen;
      }
    }
    if (totalTlvLen > 32 && totalTlvLen <= bytes.length) {
      return { bytes: bytes.slice(0, totalTlvLen), validHeader: true };
    }
    var trimmed = bytes.length;
    while (trimmed > 0 && bytes[trimmed - 1] === 0) trimmed--;
    return { bytes: bytes.slice(0, trimmed), validHeader: trimmed > 32 && bytes[0] === 0x30 };
  }

  function extractRdnSummary(rdnSeq) {
    var out = { CN: "", O: "", OU: "", ST: "", L: "", C: "", SERIALNUMBER: "", E: "", parts: [] };
    if (!rdnSeq || !Array.isArray(rdnSeq.typesAndValues)) return out;
    for (var i = 0; i < rdnSeq.typesAndValues.length; i++) {
      var tv = rdnSeq.typesAndValues[i];
      var oid = tv.type || "";
      var label = RDN_LABELS[oid] || oid;
      var val = "";
      try {
        val = tv.value && tv.value.valueBlock && tv.value.valueBlock.value != null
          ? String(tv.value.valueBlock.value)
          : "";
      } catch (e) {}
      if (val) {
        out.parts.push(label + "=" + val);
        if (RDN_LABELS[oid] && !out[RDN_LABELS[oid]]) out[RDN_LABELS[oid]] = val;
      }
    }
    return out;
  }

  function formatRdn(rdnSeq) {
    return extractRdnSummary(rdnSeq).parts.join(", ");
  }

  function readAttributeValue(attr) {
    if (!attr || !Array.isArray(attr.values) || !attr.values.length) return null;
    return attr.values[0];
  }

  function parseGeneralizedOrUtcTime(asnNode) {
    if (!asnNode) return null;
    try {
      if (typeof asnNode.toDate === "function") return asnNode.toDate();
      if (asnNode.valueBlock && asnNode.valueBlock.valueDate) return asnNode.valueBlock.valueDate;
      if (asnNode.year != null) {
        return new Date(Date.UTC(asnNode.year, (asnNode.month || 1) - 1, asnNode.day || 1, asnNode.hour || 0, asnNode.minute || 0, asnNode.second || 0));
      }
    } catch (e) {}
    return null;
  }

  function readCertSubjectKeyId(cert) {
    if (!cert || !Array.isArray(cert.extensions)) return null;
    for (var i = 0; i < cert.extensions.length; i++) {
      var ext = cert.extensions[i];
      if (ext.extnID === "2.5.29.14" && ext.parsedValue && ext.parsedValue.valueBlock) {
        var hv = ext.parsedValue.valueBlock.valueHexView || ext.parsedValue.valueBlock.valueHex;
        if (hv) return new Uint8Array(hv);
      }
    }
    return null;
  }

  function readCertKeyUsage(cert) {
    var usages = [];
    var eku = [];
    var isCa = false;
    if (!cert || !Array.isArray(cert.extensions)) return { usages: usages, eku: eku, isCa: isCa };
    for (var i = 0; i < cert.extensions.length; i++) {
      var ext = cert.extensions[i];
      if (ext.extnID === "2.5.29.15" && ext.parsedValue && ext.parsedValue.valueBlock) {
        var hv = ext.parsedValue.valueBlock.valueHexView || ext.parsedValue.valueBlock.valueHex;
        var unusedBits = ext.parsedValue.valueBlock.unusedBits || 0;
        if (hv && hv.byteLength >= 1) {
          var u8 = new Uint8Array(hv);
          var bits = 0;
          var totalBits = u8.length * 8 - unusedBits;
          for (var b = 0; b < Math.min(9, totalBits); b++) {
            var byteIdx = Math.floor(b / 8);
            var bitPos = 7 - (b % 8);
            if ((u8[byteIdx] >> bitPos) & 1) {
              usages.push(KEY_USAGE_NAMES[b]);
              bits |= (1 << b);
            }
          }
          void bits;
        }
      } else if (ext.extnID === "2.5.29.19" && ext.parsedValue) {
        isCa = Boolean(ext.parsedValue.cA);
      } else if (ext.extnID === "2.5.29.37" && ext.parsedValue && Array.isArray(ext.parsedValue.keyPurposes)) {
        for (var k = 0; k < ext.parsedValue.keyPurposes.length; k++) {
          var oid = ext.parsedValue.keyPurposes[k];
          eku.push(EKU_OIDS[oid] || oid);
        }
      }
    }
    return { usages: usages, eku: eku, isCa: isCa };
  }

  function findSignerCertificate(bundle, signerInfo, certs) {
    if (!signerInfo || !signerInfo.sid || !Array.isArray(certs) || !certs.length) return null;
    var sid = signerInfo.sid;
    // IssuerAndSerialNumber (pkijs IssuerAndSerialNumber has issuer and serialNumber)
    if (sid.issuer && sid.serialNumber) {
      var targetIssuer = formatRdn(sid.issuer);
      var targetSerial = bytesToHex(new Uint8Array(sid.serialNumber.valueBlock.valueHexView || sid.serialNumber.valueBlock.valueHex)).replace(/^0+/, "");
      for (var i = 0; i < certs.length; i++) {
        var c = certs[i];
        var cSerial = bytesToHex(new Uint8Array(c.serialNumber.valueBlock.valueHexView || c.serialNumber.valueBlock.valueHex)).replace(/^0+/, "");
        if (cSerial === targetSerial && (sid.issuer.isEqual ? sid.issuer.isEqual(c.issuer) : formatRdn(c.issuer) === targetIssuer)) {
          return c;
        }
      }
    }
    // SubjectKeyIdentifier (OctetString)
    if (sid.valueBlock && (sid.valueBlock.valueHexView || sid.valueBlock.valueHex)) {
      var targetSki = new Uint8Array(sid.valueBlock.valueHexView || sid.valueBlock.valueHex);
      for (var j = 0; j < certs.length; j++) {
        var ski = readCertSubjectKeyId(certs[j]);
        if (ski && constTimeEqual(ski, targetSki)) return certs[j];
      }
    }
    // Fallback: return first non-CA cert if single end-entity embedded
    for (var m = 0; m < certs.length; m++) {
      if (!readCertKeyUsage(certs[m]).isCa) return certs[m];
    }
    return certs[0];
  }

  function derEcdsaSigToRaw(derBytes, coordBytes) {
    if (!derBytes || derBytes.length < 8 || derBytes[0] !== 0x30) return null;
    var off = 2;
    if (derBytes[1] & 0x80) off += (derBytes[1] & 0x7f);
    if (derBytes[off] !== 0x02) return null;
    var rLen = derBytes[off + 1];
    var rSlice = derBytes.subarray(off + 2, off + 2 + rLen);
    off += 2 + rLen;
    if (derBytes[off] !== 0x02) return null;
    var sLen = derBytes[off + 1];
    var sSlice = derBytes.subarray(off + 2, off + 2 + sLen);

    function copyPadded(src, len) {
      var s = src;
      while (s.length > 0 && s[0] === 0) s = s.subarray(1);
      if (s.length > len) return null;
      var out = new Uint8Array(len);
      out.set(s, len - s.length);
      return out;
    }

    var rOut = copyPadded(rSlice, coordBytes);
    var sOut = copyPadded(sSlice, coordBytes);
    if (!rOut || !sOut) return null;
    var raw = new Uint8Array(coordBytes * 2);
    raw.set(rOut, 0);
    raw.set(sOut, coordBytes);
    return raw;
  }

  function getSignedAttrsEncodedVariants(bundle, signerInfo) {
    var variants = [];
    var sa = signerInfo.signedAttrs;
    if (!sa) return variants;
    // Variant 1: Original BER/DER bytes preserving exact signer attribute order, changing outer [0] 0xA0 -> SET 0x31
    try {
      var rawSchema = sa.toSchema(true);
      var rawBer = new Uint8Array(rawSchema.toBER(false));
      if (rawBer.length >= 2) {
        var v1 = rawBer.slice();
        v1[0] = 0x31;
        variants.push(v1);
      }
    } catch (e1) {}
    // Variant 2: Direct encodedValues buffer inside SignedAndUnsignedAttributes if present
    try {
      if (sa.encodedValue && sa.encodedValue.byteLength >= 2) {
        var v2 = new Uint8Array(sa.encodedValue).slice();
        v2[0] = 0x31;
        variants.push(v2);
      }
    } catch (e2) {}
    // Variant 3: Standard sorted DER SET via toSchema(false)
    try {
      var s = sa.toSchema(false);
      var der = new Uint8Array(s.toBER(false));
      if (der.length >= 2) {
        var v3 = der.slice();
        v3[0] = 0x31;
        variants.push(v3);
      }
    } catch (e3) {}
    return variants;
  }

  function parseRsaPssParams(bundle, sigAlg, defaultDigestName) {
    var hashName = defaultDigestName || "SHA-256";
    var saltLength = hashName === "SHA-512" ? 64 : hashName === "SHA-384" ? 48 : hashName === "SHA-1" ? 20 : 32;
    try {
      if (sigAlg && sigAlg.algorithmParams) {
        var pss = new bundle.pkijs.RSASSAPSSParams({ schema: sigAlg.algorithmParams });
        if (pss.hashAlgorithm && pss.hashAlgorithm.algorithmId && DIGEST_OIDS[pss.hashAlgorithm.algorithmId]) {
          hashName = DIGEST_OIDS[pss.hashAlgorithm.algorithmId].name;
          saltLength = hashName === "SHA-512" ? 64 : hashName === "SHA-384" ? 48 : hashName === "SHA-1" ? 20 : 32;
        }
        if (typeof pss.saltLength === "number" && pss.saltLength > 0) {
          saltLength = pss.saltLength;
        }
      }
    } catch (e) {}
    return { hashName: hashName, saltLength: saltLength };
  }

  async function verifySignatureWithWebCrypto(bundle, signerCert, signerInfo, dataCandidates) {
    var subtle = global.crypto && global.crypto.subtle;
    if (!subtle) {
      return { ok: false, algorithmLabel: "WebCrypto unavailable", reason: "WebCrypto API unavailable" };
    }

    var spkiBer = signerCert.subjectPublicKeyInfo.toSchema().toBER(false);
    var spkiAlgOid = signerCert.subjectPublicKeyInfo.algorithm.algorithmId;
    var digestOid = signerInfo.digestAlgorithm && signerInfo.digestAlgorithm.algorithmId;
    var sigOid = signerInfo.signatureAlgorithm && signerInfo.signatureAlgorithm.algorithmId;
    var digestInfo = DIGEST_OIDS[digestOid] || { name: "SHA-256" };
    var sigBytes = new Uint8Array(signerInfo.signature.valueBlock.valueHexView || signerInfo.signature.valueBlock.valueHex);

    // 1. RSA-PSS
    if (sigOid === "1.2.840.113549.1.1.10" || spkiAlgOid === "1.2.840.113549.1.1.10") {
      var pssInfo = parseRsaPssParams(bundle, signerInfo.signatureAlgorithm, digestInfo.name);
      var keyPss = await subtle.importKey(
        "spki",
        spkiBer,
        { name: "RSA-PSS", hash: { name: pssInfo.hashName } },
        false,
        ["verify"]
      );
      for (var i = 0; i < dataCandidates.length; i++) {
        var verifiedPss = await subtle.verify(
          { name: "RSA-PSS", saltLength: pssInfo.saltLength },
          keyPss,
          sigBytes,
          dataCandidates[i]
        );
        if (verifiedPss) {
          return { ok: true, algorithmLabel: "RSA-PSS (" + pssInfo.hashName + ", salt " + pssInfo.saltLength + ")" };
        }
      }
      return { ok: false, algorithmLabel: "RSA-PSS (" + pssInfo.hashName + ")", reason: "RSA-PSS cryptographic verification failed" };
    }

    // 2. ECDSA
    if (ECDSA_SIG_OIDS[sigOid] !== undefined || spkiAlgOid === "1.2.840.10045.2.1") {
      var ecHash = ECDSA_SIG_OIDS[sigOid] || digestInfo.name || "SHA-256";
      var curveOid = "";
      try {
        var cp = signerCert.subjectPublicKeyInfo.algorithm.algorithmParams;
        if (cp && cp.valueBlock && cp.valueBlock.toString) curveOid = cp.valueBlock.toString();
      } catch (e) {}
      var curveMeta = EC_CURVE_OIDS[curveOid] || { namedCurve: ecHash === "SHA-384" ? "P-384" : ecHash === "SHA-512" ? "P-521" : "P-256", coordBytes: ecHash === "SHA-384" ? 48 : ecHash === "SHA-512" ? 66 : 32 };
      var keyEc = await subtle.importKey(
        "spki",
        spkiBer,
        { name: "ECDSA", namedCurve: curveMeta.namedCurve },
        false,
        ["verify"]
      );
      var rawSig = derEcdsaSigToRaw(sigBytes, curveMeta.coordBytes) || sigBytes;
      for (var j = 0; j < dataCandidates.length; j++) {
        var verifiedEc = await subtle.verify(
          { name: "ECDSA", hash: { name: ecHash } },
          keyEc,
          rawSig,
          dataCandidates[j]
        );
        if (verifiedEc) {
          return { ok: true, algorithmLabel: "ECDSA " + curveMeta.namedCurve + " (" + ecHash + ")" };
        }
      }
      return { ok: false, algorithmLabel: "ECDSA " + curveMeta.namedCurve + " (" + ecHash + ")", reason: "ECDSA cryptographic verification failed" };
    }

    // 3. RSASSA-PKCS1-v1_5
    if (RSA_PKCS1_SIG_OIDS[sigOid] !== undefined || spkiAlgOid === "1.2.840.113549.1.1.1") {
      var rsaHash = RSA_PKCS1_SIG_OIDS[sigOid] || digestInfo.name || "SHA-256";
      var keyRsa = await subtle.importKey(
        "spki",
        spkiBer,
        { name: "RSASSA-PKCS1-v1_5", hash: { name: rsaHash } },
        false,
        ["verify"]
      );
      for (var k = 0; k < dataCandidates.length; k++) {
        var verifiedRsa = await subtle.verify("RSASSA-PKCS1-v1_5", keyRsa, sigBytes, dataCandidates[k]);
        if (verifiedRsa) {
          return { ok: true, algorithmLabel: "RSA PKCS#1 v1.5 (" + rsaHash + ")" };
        }
      }
      return { ok: false, algorithmLabel: "RSA PKCS#1 v1.5 (" + rsaHash + ")", reason: "RSA signature does not match signed attributes" };
    }

    return { ok: false, algorithmLabel: sigOid || "Unsupported algorithm", reason: "Unsupported signature algorithm OID: " + sigOid };
  }

  async function verifyCertSignedBy(issuerCert, subjectCert) {
    try {
      return await subjectCert.verify(issuerCert);
    } catch (e) {
      return false;
    }
  }

  function isSelfSignedCert(cert) {
    if (!cert || !cert.issuer || !cert.subject) return false;
    return cert.issuer.isEqual ? cert.issuer.isEqual(cert.subject) : formatRdn(cert.issuer) === formatRdn(cert.subject);
  }

  async function buildAndVerifyChain(bundle, leafCert, embeddedCerts, trustedRoots, refDate) {
    var now = new Date();
    var chain = [];
    var visitedFp = {};
    var cur = leafCert;
    var matchedTrustedRoot = null;
    var allLinksVerified = true;
    var anyExpiredNow = false;
    var anyInvalidAtRefDate = false;
    var chainComplete = false;

    function certFingerprint(c) {
      var ber = new Uint8Array(c.toSchema().toBER(false));
      return bytesToHex(bundle.sha256(ber)).toUpperCase();
    }

    function findTrustedMatch(c, fp) {
      for (var i = 0; i < trustedRoots.length; i++) {
        if (trustedRoots[i].sha256 === fp) return trustedRoots[i];
      }
      return null;
    }

    for (var depth = 0; depth < 8 && cur; depth++) {
      var fp = certFingerprint(cur);
      if (visitedFp[fp]) break;
      visitedFp[fp] = true;

      var subj = extractRdnSummary(cur.subject);
      var ku = readCertKeyUsage(cur);
      var nb = cur.notBefore ? cur.notBefore.value : null;
      var na = cur.notAfter ? cur.notAfter.value : null;
      var expiredNow = (nb && now < nb) || (na && now > na);
      var invalidAtSign = refDate ? ((nb && refDate < nb) || (na && refDate > na)) : expiredNow;
      if (expiredNow) anyExpiredNow = true;
      if (invalidAtSign) anyInvalidAtRefDate = true;

      var directTrusted = findTrustedMatch(cur, fp);
      var selfSigned = isSelfSignedCert(cur);
      var entry = {
        cn: subj.CN || subj.O || "Certificate",
        o: subj.O || "",
        subject: subj.parts.join(", "),
        issuer: formatRdn(cur.issuer),
        fingerprint: fp,
        notBefore: nb ? nb.toISOString() : "",
        notAfter: na ? na.toISOString() : "",
        expiredNow: Boolean(expiredNow),
        isCa: depth > 0 ? ku.isCa : false,
        selfSigned: selfSigned,
        trustedRoot: directTrusted ? { name: directTrusted.name, category: directTrusted.category } : null,
        linkVerified: null
      };

      if (directTrusted) {
        if (selfSigned) {
          var selfOk = await verifyCertSignedBy(directTrusted.cert, cur);
          entry.linkVerified = selfOk;
          if (!selfOk) allLinksVerified = false;
        }
        matchedTrustedRoot = directTrusted;
        chainComplete = true;
        chain.push(entry);
        break;
      }

      if (selfSigned) {
        var ssOk = await verifyCertSignedBy(cur, cur);
        entry.linkVerified = ssOk;
        if (!ssOk) allLinksVerified = false;
        chainComplete = true;
        chain.push(entry);
        break;
      }

      // Search bundled trusted roots first for issuer
      var issuerCur = null;
      var trustedParent = null;
      for (var t = 0; t < trustedRoots.length; t++) {
        var candRoot = trustedRoots[t];
        var issuerMatchesRoot = cur.issuer.isEqual ? cur.issuer.isEqual(candRoot.cert.subject) : formatRdn(cur.issuer) === formatRdn(candRoot.cert.subject);
        if (issuerMatchesRoot && (await verifyCertSignedBy(candRoot.cert, cur))) {
          entry.linkVerified = true;
          issuerCur = candRoot.cert;
          trustedParent = candRoot;
          break;
        }
      }

      if (trustedParent) {
        chain.push(entry);
        var rootFp = certFingerprint(issuerCur);
        var rNb = issuerCur.notBefore ? issuerCur.notBefore.value : null;
        var rNa = issuerCur.notAfter ? issuerCur.notAfter.value : null;
        var rExpired = (rNb && now < rNb) || (rNa && now > rNa);
        if (rExpired) anyExpiredNow = true;
        matchedTrustedRoot = trustedParent;
        chainComplete = true;
        chain.push({
          cn: trustedParent.name,
          o: extractRdnSummary(issuerCur.subject).O || "",
          subject: trustedParent.subject,
          issuer: formatRdn(issuerCur.issuer),
          fingerprint: rootFp,
          notBefore: rNb ? rNb.toISOString() : "",
          notAfter: rNa ? rNa.toISOString() : "",
          expiredNow: Boolean(rExpired),
          isCa: true,
          selfSigned: true,
          trustedRoot: { name: trustedParent.name, category: trustedParent.category },
          linkVerified: true
        });
        break;
      }

      // Search embedded certificates for issuer
      var embeddedParent = null;
      for (var eIdx = 0; eIdx < embeddedCerts.length; eIdx++) {
        var cand = embeddedCerts[eIdx];
        if (certFingerprint(cand) === fp) continue;
        var nameMatches = cur.issuer.isEqual ? cur.issuer.isEqual(cand.subject) : formatRdn(cur.issuer) === formatRdn(cand.subject);
        if (nameMatches) {
          var sigCheck = await verifyCertSignedBy(cand, cur);
          if (sigCheck) {
            entry.linkVerified = true;
            embeddedParent = cand;
            break;
          } else {
            entry.linkVerified = false;
            allLinksVerified = false;
          }
        }
      }

      chain.push(entry);
      if (!embeddedParent) {
        chainComplete = false;
        break;
      }
      cur = embeddedParent;
    }

    return {
      chain: chain,
      chainComplete: chainComplete,
      allLinksVerified: allLinksVerified,
      matchedTrustedRoot: matchedTrustedRoot,
      anyExpiredNow: anyExpiredNow,
      anyInvalidAtRefDate: anyInvalidAtRefDate
    };
  }

  async function streamByteRangeDigest(file, b0, b1, b2, b3, bundle, nobleKey) {
    var factory = bundle[nobleKey] || bundle.sha256;
    var hasher = factory.create();

    async function feedRange(start, len) {
      var remaining = len;
      var pos = start;
      while (remaining > 0) {
        var take = Math.min(remaining, STREAM_CHUNK_BYTES);
        var ab = await file.slice(pos, pos + take).arrayBuffer();
        hasher.update(new Uint8Array(ab));
        pos += take;
        remaining -= take;
      }
    }

    await feedRange(b0, b1);
    await feedRange(b2, b3);
    return hasher.digest();
  }

  async function scanSignatureDictionaries(file) {
    var totalBytes = file.size;
    var found = [];
    var seenKeys = {};
    var eofOffsets = [];
    var brRegex = /\/ByteRange\s*\[\s*(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s*\]/g;
    var eofRegex = /%%EOF/g;

    var pos = 0;
    while (pos < totalBytes) {
      var end = Math.min(totalBytes, pos + STREAM_CHUNK_BYTES + SCAN_OVERLAP_BYTES);
      var ab = await file.slice(pos, end).arrayBuffer();
      var text = uint8ToLatin1(new Uint8Array(ab));

      var m;
      brRegex.lastIndex = 0;
      while ((m = brRegex.exec(text)) !== null) {
        var b0 = parseInt(m[1], 10);
        var b1 = parseInt(m[2], 10);
        var b2 = parseInt(m[3], 10);
        var b3 = parseInt(m[4], 10);
        var absPos = pos + m.index;
        var key = b0 + ":" + b1 + ":" + b2 + ":" + b3;
        if (!seenKeys[key]) {
          seenKeys[key] = true;
          var dictStart = Math.max(0, absPos - 2560);
          var dictEnd = Math.min(totalBytes, absPos + 2560);
          var dictAb = await file.slice(dictStart, dictEnd).arrayBuffer();
          var dictText = uint8ToLatin1(new Uint8Array(dictAb));
          found.push({
            absOffset: absPos,
            b0: b0,
            b1: b1,
            b2: b2,
            b3: b3,
            filter: extractPdfDictField(dictText, "Filter") || "Adobe.PPKLite",
            subFilter: extractPdfDictField(dictText, "SubFilter") || "adbe.pkcs7.detached",
            name: extractPdfDictField(dictText, "Name"),
            reason: extractPdfDictField(dictText, "Reason"),
            location: extractPdfDictField(dictText, "Location"),
            rawDate: extractPdfDictField(dictText, "M")
          });
        }
      }

      eofRegex.lastIndex = 0;
      var em;
      while ((em = eofRegex.exec(text)) !== null) {
        var eofPos = pos + em.index + 5;
        if (!eofOffsets.length || Math.abs(eofOffsets[eofOffsets.length - 1] - eofPos) > 10) {
          eofOffsets.push(eofPos);
        }
      }

      if (end >= totalBytes) break;
      pos += STREAM_CHUNK_BYTES;
    }

    found.sort(function (a, b) {
      return (a.b2 + a.b3) - (b.b2 + b.b3) || a.absOffset - b.absOffset;
    });

    return { fields: found, eofOffsets: eofOffsets, totalBytes: totalBytes };
  }

  async function isWhitespaceRange(file, start, end) {
    if (start >= end) return true;
    var ab = await file.slice(start, Math.min(end, start + 65536)).arrayBuffer();
    var u8 = new Uint8Array(ab);
    for (var i = 0; i < u8.length; i++) {
      var c = u8[i];
      if (c !== 0x0a && c !== 0x0d && c !== 0x20 && c !== 0x09 && c !== 0x00) {
        return false;
      }
    }
    return end - start <= 65536;
  }

  async function verifyPdfFile(file, opts) {
    var options = opts || {};
    var bundle = await ensurePki();
    var trustedRoots = await ensureTrustedRoots(bundle, options.extraTrustedRoots);
    var scan = await scanSignatureDictionaries(file);
    var totalBytes = scan.totalBytes;

    if (!scan.fields.length) {
      return {
        fileName: file.name || "document.pdf",
        fileSize: totalBytes,
        overallStatus: "no_signature",
        signatureCount: 0,
        signatures: [],
        trustedRootsCount: trustedRoots.length
      };
    }

    var results = [];
    for (var idx = 0; idx < scan.fields.length; idx++) {
      var f = scan.fields[idx];
      var diagnostics = [];
      var b0 = f.b0, b1 = f.b1, b2 = f.b2, b3 = f.b3;
      var signedEnd = b2 + b3;
      var trailingBytes = totalBytes - signedEnd;
      var byteRangeValid = b0 === 0 && b1 > 0 && b2 > b1 && b3 > 0 && signedEnd <= totalBytes;
      var trailingWhitespaceOnly = byteRangeValid ? await isWhitespaceRange(file, signedEnd, totalBytes) : false;

      // Incremental update awareness: check if a subsequent valid signature revision covers bytes past this signature
      var isLastSig = idx === scan.fields.length - 1;
      var coversCurrentDoc = byteRangeValid && (trailingBytes === 0 || trailingWhitespaceOnly);
      var incrementalRevision = !isLastSig && byteRangeValid && (scan.fields[idx + 1].b2 + scan.fields[idx + 1].b3) > signedEnd;

      diagnostics.push({
        step: "byteRange",
        status: !byteRangeValid ? "fail" : (coversCurrentDoc || incrementalRevision ? "pass" : "warn"),
        detail: "[" + b0 + ", " + b1 + ", " + b2 + ", " + b3 + "] · " +
          (coversCurrentDoc
            ? "Covers 100% of PDF (" + signedEnd + " / " + totalBytes + " bytes)"
            : incrementalRevision
              ? "Covers revision (" + signedEnd + " bytes); followed by later incremental signature"
              : trailingBytes + " trailing bytes after ByteRange")
      });

      // Slice ONLY [b1, b2) for /Contents hex
      var contentsHex = "";
      if (b1 < b2 && b2 <= totalBytes && (b2 - b1) <= 1024 * 1024) {
        var gapAb = await file.slice(b1, b2).arrayBuffer();
        var gapText = uint8ToLatin1(new Uint8Array(gapAb));
        var hm = gapText.match(/<([0-9A-Fa-f\s]+)>/);
        if (hm) contentsHex = hm[1];
      }

      var derInfo = hexToDerBytes(contentsHex);
      if (!derInfo.validHeader || !derInfo.bytes.length) {
        diagnostics.push({ step: "cmsParse", status: "fail", detail: "Invalid or missing DER CMS SignedData payload" });
        results.push({
          index: idx + 1,
          status: "invalid",
          signerName: f.name || "Unknown Signer",
          filter: f.filter,
          subFilter: f.subFilter,
          reason: f.reason || "",
          location: f.location || "",
          pdfSigningDate: parsePdfDate(f.rawDate),
          cmsSigningTime: null,
          byteRange: [b0, b1, b2, b3],
          trailingBytes: trailingBytes,
          coversCurrentDoc: coversCurrentDoc,
          incrementalRevision: incrementalRevision,
          modifiedAfterSigning: !coversCurrentDoc && !incrementalRevision && byteRangeValid,
          digestMatch: false,
          signatureValid: false,
          certificate: null,
          chainInfo: null,
          diagnostics: diagnostics
        });
        continue;
      }

      // Decode CMS ContentInfo -> SignedData
      var signedData = null;
      var signerInfo = null;
      try {
        var asn = bundle.asn1js.fromBER(derInfo.bytes.buffer);
        if (asn.offset === -1) throw new Error("BER parse failed");
        var ci = new bundle.pkijs.ContentInfo({ schema: asn.result });
        if (ci.contentType !== "1.2.840.113549.1.7.2") throw new Error("Not CMS SignedData (" + ci.contentType + ")");
        signedData = new bundle.pkijs.SignedData({ schema: ci.content });
        signerInfo = signedData.signerInfos && signedData.signerInfos[0];
        if (!signerInfo) throw new Error("No SignerInfo inside SignedData");
        diagnostics.push({
          step: "cmsParse",
          status: "pass",
          detail: "CMS SignedData decoded (" + f.subFilter + ", " + (signedData.certificates ? signedData.certificates.length : 0) + " embedded cert(s), DER " + derInfo.bytes.length + " B)"
        });
      } catch (cmsErr) {
        diagnostics.push({ step: "cmsParse", status: "fail", detail: "CMS decode error: " + (cmsErr && cmsErr.message ? cmsErr.message : String(cmsErr)) });
        results.push({
          index: idx + 1,
          status: "invalid",
          signerName: f.name || "Unknown Signer",
          filter: f.filter,
          subFilter: f.subFilter,
          reason: f.reason || "",
          location: f.location || "",
          pdfSigningDate: parsePdfDate(f.rawDate),
          cmsSigningTime: null,
          byteRange: [b0, b1, b2, b3],
          trailingBytes: trailingBytes,
          coversCurrentDoc: coversCurrentDoc,
          incrementalRevision: incrementalRevision,
          modifiedAfterSigning: !coversCurrentDoc && !incrementalRevision && byteRangeValid,
          digestMatch: false,
          signatureValid: false,
          certificate: null,
          chainInfo: null,
          diagnostics: diagnostics
        });
        continue;
      }

      // 1. Stream ByteRange digest
      var digestOid = signerInfo.digestAlgorithm && signerInfo.digestAlgorithm.algorithmId;
      var digestMeta = DIGEST_OIDS[digestOid] || { name: "SHA-256", nobleKey: "sha256" };
      var computedDigest = byteRangeValid
        ? await streamByteRangeDigest(file, b0, b1, b2, b3, bundle, digestMeta.nobleKey)
        : new Uint8Array(0);
      var computedHex = bytesToHex(computedDigest);

      // 2. Compare against messageDigest (or encapContentInfo eContent for adbe.pkcs7.sha1)
      var expectedDigest = null;
      var cmsSigningTime = null;
      if (signerInfo.signedAttrs && Array.isArray(signerInfo.signedAttrs.attributes)) {
        for (var a = 0; a < signerInfo.signedAttrs.attributes.length; a++) {
          var attr = signerInfo.signedAttrs.attributes[a];
          if (attr.type === "1.2.840.113549.1.9.4") {
            var valNode = readAttributeValue(attr);
            var hv = valNode && valNode.valueBlock && (valNode.valueBlock.valueHexView || valNode.valueBlock.valueHex);
            if (hv) expectedDigest = new Uint8Array(hv);
          } else if (attr.type === "1.2.840.113549.1.9.5") {
            cmsSigningTime = parseGeneralizedOrUtcTime(readAttributeValue(attr));
          }
        }
      }

      var isSha1SubFilter = String(f.subFilter || "").toLowerCase() === "adbe.pkcs7.sha1";
      var encapBytes = null;
      try {
        if (signedData.encapContentInfo && signedData.encapContentInfo.eContent) {
          var ec = signedData.encapContentInfo.eContent;
          var ecHv = ec.valueBlock && (ec.valueBlock.valueHexView || ec.valueBlock.valueHex);
          if (ecHv) encapBytes = new Uint8Array(ecHv);
        }
      } catch (eEnc) {}

      var digestMatch = false;
      if (isSha1SubFilter && encapBytes && encapBytes.length === 20) {
        var sha1EncapOk = byteRangeValid && constTimeEqual(computedDigest, encapBytes);
        var sha1AttrOk = true;
        if (expectedDigest && expectedDigest.length > 0) {
          var eHash = (bundle[digestMeta.nobleKey] || bundle.sha1)(encapBytes);
          sha1AttrOk = constTimeEqual(eHash, expectedDigest);
        }
        digestMatch = sha1EncapOk && sha1AttrOk;
        diagnostics.push({
          step: "digestCheck",
          status: digestMatch ? "pass" : "fail",
          detail: "PKCS#7 SHA-1 encapsulated digest " + (digestMatch ? "matches ByteRange" : "MISMATCH")
        });
      } else if (expectedDigest && expectedDigest.length > 0) {
        digestMatch = byteRangeValid && constTimeEqual(computedDigest, expectedDigest);
        diagnostics.push({
          step: "digestCheck",
          status: digestMatch ? "pass" : "fail",
          detail: digestMeta.name + " ByteRange digest " + (digestMatch ? "matches CMS messageDigest" : "MISMATCH (document content altered inside signed bytes)") +
            " · Computed: " + computedHex.slice(0, 16) + "… / CMS: " + bytesToHex(expectedDigest).slice(0, 16) + "…"
        });
      } else if (!signerInfo.signedAttrs && byteRangeValid) {
        // Detached CMS without signedAttrs verifies signature directly over raw ByteRange bytes below
        digestMatch = true;
        diagnostics.push({
          step: "digestCheck",
          status: "pass",
          detail: "Direct detached CMS (no signedAttrs; signature verifies raw ByteRange stream directly)"
        });
      } else {
        diagnostics.push({ step: "digestCheck", status: "fail", detail: "Missing messageDigest signed attribute" });
      }

      // 3. Find Signer Certificate & Verify Cryptographic Signature
      var embeddedCerts = Array.isArray(signedData.certificates) ? signedData.certificates : [];
      var signerCert = findSignerCertificate(bundle, signerInfo, embeddedCerts);
      var sigResult = { ok: false, algorithmLabel: "Unknown", reason: "No signer certificate found in CMS" };

      if (signerCert) {
        var dataCandidates = [];
        if (signerInfo.signedAttrs) {
          dataCandidates = getSignedAttrsEncodedVariants(bundle, signerInfo);
        } else if (isSha1SubFilter && encapBytes) {
          dataCandidates = [encapBytes];
        } else if (byteRangeValid && (b1 + b3) <= 64 * 1024 * 1024) {
          var p1 = new Uint8Array(await file.slice(b0, b0 + b1).arrayBuffer());
          var p2 = new Uint8Array(await file.slice(b2, b2 + b3).arrayBuffer());
          var joined = new Uint8Array(p1.length + p2.length);
          joined.set(p1, 0);
          joined.set(p2, p1.length);
          dataCandidates = [joined];
        }
        sigResult = await verifySignatureWithWebCrypto(bundle, signerCert, signerInfo, dataCandidates);
      }

      diagnostics.push({
        step: "cryptoVerify",
        status: sigResult.ok ? "pass" : "fail",
        detail: sigResult.ok
          ? "WebCrypto verified " + sigResult.algorithmLabel + " against signer public key"
          : (sigResult.reason || "Cryptographic signature verification failed") + " (" + sigResult.algorithmLabel + ")"
      });

      // 4. Signer Certificate Metadata + Chain & Trust Validation
      var certSummary = null;
      var chainInfo = null;
      if (signerCert) {
        var sRdn = extractRdnSummary(signerCert.subject);
        var iRdn = extractRdnSummary(signerCert.issuer);
        var kuInfo = readCertKeyUsage(signerCert);
        var certDer = new Uint8Array(signerCert.toSchema().toBER(false));
        var certFp = formatFingerprint(bytesToHex(bundle.sha256(certDer)));
        var serialHex = formatFingerprint(bytesToHex(new Uint8Array(signerCert.serialNumber.valueBlock.valueHexView || signerCert.serialNumber.valueBlock.valueHex)));
        var nb = signerCert.notBefore ? signerCert.notBefore.value : null;
        var na = signerCert.notAfter ? signerCert.notAfter.value : null;
        var signRefDate = cmsSigningTime || parsePdfDate(f.rawDate) || new Date();

        certSummary = {
          subjectCN: sRdn.CN || sRdn.O || f.name || "Signer",
          subjectFull: sRdn.parts.join(", "),
          issuerCN: iRdn.CN || iRdn.O || "Certificate Authority",
          issuerFull: iRdn.parts.join(", "),
          organizations: sRdn.O ? [sRdn.O] : [],
          orgUnits: sRdn.OU ? [sRdn.OU] : [],
          country: sRdn.C || "",
          serialNumber: serialHex,
          sha256: certFp,
          notBefore: nb,
          notAfter: na,
          keyUsage: kuInfo.usages,
          extKeyUsage: kuInfo.eku
        };

        chainInfo = await buildAndVerifyChain(bundle, signerCert, embeddedCerts, trustedRoots, signRefDate);
        diagnostics.push({
          step: "chainTrust",
          status: chainInfo.matchedTrustedRoot && chainInfo.allLinksVerified && !chainInfo.anyInvalidAtRefDate ? "pass" : "warn",
          detail: chainInfo.matchedTrustedRoot
            ? "Chain verified (" + chainInfo.chain.length + " cert(s)) → Bundled Root: " + chainInfo.matchedTrustedRoot.name +
              (chainInfo.anyExpiredNow ? " (certificate expired since signing)" : "")
            : "Chain length " + chainInfo.chain.length + " · Root not in bundled CCA/PDF trust store or intermediate CA missing offline"
        });
      }

      var pdfDate = parsePdfDate(f.rawDate);
      var displayName = (certSummary && certSummary.subjectCN) || f.name || "Unknown Signer";
      var cryptoIntact = Boolean(byteRangeValid && digestMatch && sigResult.ok);
      var modifiedAfterSigning = byteRangeValid && !coversCurrentDoc && !incrementalRevision;

      var sigStatus = "invalid";
      if (!cryptoIntact) {
        sigStatus = "invalid";
      } else if (modifiedAfterSigning) {
        sigStatus = "modified";
      } else if (chainInfo && chainInfo.matchedTrustedRoot && chainInfo.allLinksVerified && !chainInfo.anyInvalidAtRefDate) {
        sigStatus = "intact_trusted";
      } else {
        sigStatus = "untrusted_offline";
      }

      results.push({
        index: idx + 1,
        status: sigStatus,
        signerName: displayName,
        filter: f.filter,
        subFilter: f.subFilter,
        hashAlgorithm: digestMeta.name,
        signatureAlgorithm: sigResult.algorithmLabel,
        reason: f.reason || "",
        location: f.location || "",
        pdfSigningDate: pdfDate,
        cmsSigningTime: cmsSigningTime,
        byteRange: [b0, b1, b2, b3],
        trailingBytes: trailingBytes,
        coversCurrentDoc: coversCurrentDoc,
        incrementalRevision: incrementalRevision,
        modifiedAfterSigning: modifiedAfterSigning,
        digestMatch: digestMatch,
        signatureValid: sigResult.ok,
        computedDigestHex: computedHex,
        expectedDigestHex: expectedDigest ? bytesToHex(expectedDigest) : "",
        certificate: certSummary,
        chainInfo: chainInfo,
        diagnostics: diagnostics
      });
    }

    // Determine overall status from latest signature + all earlier signatures
    var anyInvalid = results.some(function (r) { return r.status === "invalid"; });
    var latest = results[results.length - 1];
    var overallStatus = "intact_trusted";
    if (anyInvalid) overallStatus = "invalid";
    else if (latest.modifiedAfterSigning || results.some(function (r) { return r.status === "modified"; })) overallStatus = "modified";
    else if (results.every(function (r) { return r.status === "intact_trusted"; })) overallStatus = "intact_trusted";
    else overallStatus = "untrusted_offline";

    return {
      fileName: file.name || "document.pdf",
      fileSize: totalBytes,
      overallStatus: overallStatus,
      primarySigner: latest.signerName,
      signatureCount: results.length,
      signatures: results,
      trustedRootsCount: trustedRoots.length
    };
  }

  global.OneoraPdfSig = {
    verifyPdfFile: verifyPdfFile,
    ensurePki: ensurePki
  };
})(window);
