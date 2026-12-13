import { createHash } from "node:crypto";

/**
 * Extract Cloudinary public_id from a delivery URL.
 * Supports optional version segment (v123456) and transformation segments.
 */
export function extractCloudinaryPublicId(url: string, cloudName: string): string | null {
  if (!url || !cloudName) return null;
  const trimmed = url.trim();
  if (!trimmed.startsWith("http")) return null;

  try {
    const parsed = new URL(trimmed);
    if (!parsed.hostname.includes("cloudinary.com")) return null;
    if (!parsed.pathname.includes(`/${cloudName}/`)) return null;

    const uploadMarker = "/upload/";
    const idx = parsed.pathname.indexOf(uploadMarker);
    if (idx === -1) return null;

    const afterUpload = parsed.pathname.slice(idx + uploadMarker.length);
    const segments = afterUpload.split("/").filter(Boolean);
    if (!segments.length) return null;

    // Strip transformation segments (e.g. w_800,c_limit) and version segment (v12345)
    let startIndex = 0;
    while (startIndex < segments.length - 1) {
      const seg = segments[startIndex];
      if (/^v\d+$/.test(seg)) {
        startIndex += 1;
        break;
      }
      if (seg.includes(",") || /^[a-z]{1,3}_/.test(seg)) {
        startIndex += 1;
      } else {
        break;
      }
    }

    const publicIdWithExt = segments.slice(startIndex).join("/");
    if (!publicIdWithExt) return null;

    return publicIdWithExt.replace(/\.[^/.]+$/, "");
  } catch {
    return null;
  }
}

export async function cleanupCloudinaryImages(urls: unknown[]): Promise<{ deleted: string[]; skipped: number }> {
  const config = useRuntimeConfig();
  const cloudName = String(config.public?.cloudinaryCloudName || "");
  const apiKey = String(config.cloudinaryApiKey || "");
  const apiSecret = String(config.cloudinaryApiSecret || "");

  const uniqueUrls = Array.from(
    new Set(urls.filter((u): u is string => typeof u === "string" && u.trim().length > 0))
  );

  if (!cloudName || !apiKey || !apiSecret || uniqueUrls.length === 0) {
    return { deleted: [], skipped: uniqueUrls.length };
  }

  const deleted: string[] = [];
  let skipped = 0;

  for (const url of uniqueUrls) {
    const publicId = extractCloudinaryPublicId(url, cloudName);
    if (!publicId) {
      skipped += 1;
      continue;
    }

    try {
      const timestamp = Math.floor(Date.now() / 1000);
      const signaturePayload = `public_id=${publicId}&timestamp=${timestamp}${apiSecret}`;
      const signature = createHash("sha1").update(signaturePayload).digest("hex");

      const body = new URLSearchParams({
        public_id: publicId,
        api_key: apiKey,
        timestamp: String(timestamp),
        signature,
      });

      const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`, {
        method: "POST",
        body,
      });

      if (response.ok) {
        deleted.push(publicId);
      } else {
        skipped += 1;
      }
    } catch (error) {
      console.warn("Cloudinary cleanup failed for", publicId, error);
      skipped += 1;
    }
  }

  return { deleted, skipped };
}
