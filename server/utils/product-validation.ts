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

export interface ProductVariant {
  id: string;
  label: string;
  label_en: string;
  price: number;
  sku?: string;
  imageURL?: string;
  inStock: boolean;
}

export function optionalVariants(value: unknown): ProductVariant[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) {
    throw createError({ statusCode: 400, statusMessage: "Format varian produk tidak valid" });
  }

  const usedIds = new Set<string>();
  return value.map((raw, index) => {
    if (!raw || typeof raw !== "object") {
      throw createError({ statusCode: 400, statusMessage: `Varian #${index + 1} tidak valid` });
    }
    const item = raw as Record<string, unknown>;
    const label = requireText(item.label, `Label varian #${index + 1}`, 120);
    const label_en =
      typeof item.label_en === "string" && item.label_en.trim()
        ? item.label_en.trim().slice(0, 120)
        : label;
    const price = requirePrice(item.price);
    const sku = typeof item.sku === "string" ? item.sku.trim().slice(0, 60) : "";

    let imageURL = "";
    if (typeof item.imageURL === "string" && item.imageURL.trim()) {
      const candidate = item.imageURL.trim();
      try {
        const parsed = new URL(candidate);
        if (parsed.protocol !== "https:") throw new Error("Protocol must be https");
        imageURL = candidate;
      } catch {
        throw createError({ statusCode: 400, statusMessage: `URL gambar varian #${index + 1} tidak valid` });
      }
    }

    const baseId =
      typeof item.id === "string" && item.id.trim()
        ? createSlug(item.id)
        : createSlug(label) || `var-${index + 1}`;
    let id = baseId;
    let counter = 2;
    while (usedIds.has(id)) id = `${baseId}-${counter++}`;
    usedIds.add(id);

    return {
      id,
      label,
      label_en,
      price,
      ...(sku ? { sku } : {}),
      ...(imageURL ? { imageURL } : {}),
      inStock: item.inStock !== false,
    };
  });
}
