import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { LinkPreviewError } from "./errors";

/**
 * Returns false for loopback, private, link-local and other reserved ranges
 * (127.0.0.1, 10.x, 192.168.x, 169.254.169.254 cloud metadata, ::1, fc00::…).
 */
export function isPublicAddress(address: string): boolean {
  const version = isIP(address);
  if (version === 4) return isPublicIPv4(address);
  if (version === 6) return isPublicIPv6(address);
  return false;
}

function isPublicIPv4(address: string): boolean {
  const [a, b] = address.split(".").map(Number);
  if (a === 0 || a === 10 || a === 127) return false; // this host, private, loopback
  if (a === 100 && b >= 64 && b <= 127) return false; // carrier-grade NAT
  if (a === 169 && b === 254) return false; // link-local, cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return false; // private
  if (a === 192 && b === 168) return false; // private
  if (a === 192 && b === 0) return false; // IETF protocol assignments
  if (a === 198 && (b === 18 || b === 19)) return false; // benchmarking
  if (a >= 224) return false; // multicast and reserved
  return true;
}

function isPublicIPv6(address: string): boolean {
  const value = address.toLowerCase();
  if (value === "::" || value === "::1") return false;
  // IPv4-mapped addresses (::ffff:10.0.0.1) inherit the IPv4 rules.
  const mapped = value.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return isPublicIPv4(mapped[1]);
  if (/^f[cd]/.test(value)) return false; // unique local fc00::/7
  if (/^fe[89ab]/.test(value)) return false; // link-local fe80::/10
  if (value.startsWith("ff")) return false; // multicast
  return true;
}

/**
 * Throws unless the URL is http(s) and its host resolves only to public IP
 * addresses. Shared by the plain fetch and the headless-browser worker.
 */
export async function assertPublicHost(url: URL) {
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new LinkPreviewError("Only http and https links are supported.");
  }
  if (url.username || url.password) {
    throw new LinkPreviewError("Links with credentials are not supported.");
  }
  let addresses: { address: string }[];
  try {
    addresses = await lookup(url.hostname.replace(/^\[|\]$/g, ""), {
      all: true,
    });
  } catch {
    throw new LinkPreviewError("This website doesn't seem to exist.");
  }
  if (
    addresses.length === 0 ||
    !addresses.every((a) => isPublicAddress(a.address))
  ) {
    throw new LinkPreviewError("This address is not allowed.");
  }
}
