import { createError } from "h3";

export function requireText(value: unknown, field: string, maxLength = 500) {
  if (typeof value !== "string" || !value.trim()) {
    throw createError({ statusCode: 400, statusMessage: `${field} wajib diisi` });
  }

  const text = value.trim();
  if (text.length > maxLength) {
    throw createError({ statusCode: 400, statusMessage: `${field} terlalu panjang` });
  }

  return text;
}

export function requirePrice(value: unknown) {
  const price = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(price) || price < 0) {
    throw createError({ statusCode: 400, statusMessage: "Harga tidak valid" });
  }
  return price;
}

export function requireStringArray(value: unknown, field: string) {
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) {
    throw createError({ statusCode: 400, statusMessage: `${field} tidak valid` });
  }
  return value.map((item) => item.trim()).filter(Boolean);
}

export function requireImageUrls(value: unknown) {
  if (!Array.isArray(value) || value.length === 0) {
    throw createError({ statusCode: 400, statusMessage: "Minimal satu gambar wajib diunggah" });
  }

  const urls = value.filter((item): item is string => typeof item === "string");
  if (urls.length !== value.length || urls.some((url) => {
    try {
      const parsed = new URL(url);
      return parsed.protocol !== "https:";
    } catch {
      return true;
    }
  })) {
    throw createError({ statusCode: 400, statusMessage: "URL gambar tidak valid" });
  }

  return urls;
}

export function createSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/--+/g, "-");
}
