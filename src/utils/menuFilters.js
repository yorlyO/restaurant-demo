export const DIETARY_TAGS = [
  { id: "vegetarian", label: "Végétarien" },
  { id: "vegan", label: "Vegan" },
  { id: "gluten_free", label: "Sans gluten" },
];

export const SORTS = [
  { id: "default", label: "Ordre du menu" },
  { id: "price_asc", label: "Prix croissant" },
  { id: "price_desc", label: "Prix décroissant" },
  { id: "popularity", label: "Popularité" },
];

export function normalize(text) {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

// vegan implies vegetarian
function hasTag(dish, tag) {
  const tags = dish.dietary ?? [];
  if (tag === "vegetarian") return tags.includes("vegetarian") || tags.includes("vegan");
  return tags.includes(tag);
}

export function priceBounds(dishes) {
  const prices = dishes.map((d) => d.price).filter(Number.isFinite);
  if (prices.length === 0) return { min: 0, max: 0 };
  return { min: Math.floor(Math.min(...prices)), max: Math.ceil(Math.max(...prices)) };
}

export function filterAndSortDishes(dishes, { query = "", categories = [], tags = [], priceRange, sort = "default" }) {
  const q = normalize(query).slice(0, 100);
  const result = dishes.filter((dish) => {
    // Multi-word search: every word must appear in the name or description, in any order.
    if (q) {
      const haystack = normalize(`${dish.name} ${dish.description}`);
      if (!q.split(/\s+/).every((word) => haystack.includes(word))) return false;
    }
    if (categories.length && !categories.includes(dish.category)) return false;
    if (!tags.every((tag) => hasTag(dish, tag))) return false;
    if (priceRange && !(dish.price >= priceRange[0] && dish.price <= priceRange[1])) return false;
    return true;
  });

  // Dishes with a missing/invalid value always go last, whatever the direction.
  const byName = (a, b) => a.name.localeCompare(b.name);
  const sortBy = (key, dir) =>
    result.sort((a, b) => {
      const va = Number.isFinite(a[key]) ? a[key] : null;
      const vb = Number.isFinite(b[key]) ? b[key] : null;
      if (va === null && vb === null) return byName(a, b);
      if (va === null) return 1;
      if (vb === null) return -1;
      return dir * (va - vb) || byName(a, b);
    });
  if (sort === "price_asc") sortBy("price", 1);
  if (sort === "price_desc") sortBy("price", -1);
  if (sort === "popularity") sortBy("popularity", -1);
  return result;
}

// The popularity sort is only offered when at least one dish has popularity data.
export function hasPopularityData(dishes) {
  return dishes.some((d) => Number.isFinite(d.popularity));
}

export function availableSorts(dishes) {
  return hasPopularityData(dishes) ? SORTS : SORTS.filter((s) => s.id !== "popularity");
}

// Keep a selected range inside the (possibly changed) bounds.
export function clampRange([min, max], bounds) {
  const lo = Math.min(Math.max(min, bounds.min), bounds.max);
  const hi = Math.min(Math.max(max, bounds.min), bounds.max);
  return [Math.min(lo, hi), hi];
}
