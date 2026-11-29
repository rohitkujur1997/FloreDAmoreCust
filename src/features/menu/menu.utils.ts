import type { MenuCategory, MenuItem } from "./menu.types";

export function mediaUrl(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 2048) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}

export function readMenuCategory(id: string, data: Record<string, unknown>, businessId: string): MenuCategory | null {
  if (data.businessId !== businessId || data.active !== true || typeof data.name !== "string" || !data.name.trim()) return null;
  return { id, name: data.name.trim(), sortOrder: typeof data.sortOrder === "number" && Number.isFinite(data.sortOrder) ? data.sortOrder : 0 };
}

export function readMenuItem(id: string, data: Record<string, unknown>, businessId: string): MenuItem | null {
  if (data.businessId !== businessId || data.active !== true || typeof data.name !== "string" || !data.name.trim() || typeof data.categoryId !== "string" || typeof data.price !== "number" || !Number.isFinite(data.price) || data.price < 0) return null;
  return {
    id, categoryId: data.categoryId, name: data.name.trim(),
    description: typeof data.description === "string" ? data.description : "",
    imageUrl: mediaUrl(data.imageUrl), videoUrl: mediaUrl(data.videoUrl),
    gifUrl: mediaUrl(data.gifUrl), popular: data.popular === true,
    price: data.price, taxMode: data.taxMode === "exclusive" ? "exclusive" : "inclusive",
    taxRate: typeof data.taxRate === "number" && Number.isFinite(data.taxRate) && data.taxRate >= 0 && data.taxRate <= 100 ? data.taxRate : 5,
    taxName: typeof data.taxName === "string" && data.taxName.trim() ? data.taxName : "GST",
    available: data.available === true && !(data.trackStock === true && typeof data.stockQuantity === "number" && data.stockQuantity <= 0),
    sortOrder: typeof data.sortOrder === "number" && Number.isFinite(data.sortOrder) ? data.sortOrder : 0,
  };
}

export function sortMenu<T extends { sortOrder: number; name: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
}

function normalizeSearch(text: string): string {
  return text.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "");
}

export function filterMenu(items: MenuItem[], categories: MenuCategory[], categoryId: string | null, search: string): MenuItem[] {
  const names = new Map(categories.map(category => [category.id, category.name]));
  const words = normalizeSearch(search).trim().split(/\s+/).filter(Boolean);
  return items.filter(item => {
    const categoryName = names.get(item.categoryId);
    if (categoryName === undefined || (categoryId !== null && item.categoryId !== categoryId)) return false;
    if (!words.length) return true;

    const searchable = normalizeSearch(`${item.name} ${categoryName} ${item.description}`);
    return words.every(word => searchable.includes(word));
  });
}

export function menuTaxLabel(item: MenuItem): string {
  return item.taxMode === "exclusive" && item.taxRate > 0 ? `+ ${item.taxRate}% ${item.taxName}` : "Taxes included";
}
