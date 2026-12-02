import { useEffect, useMemo, useRef, useState } from "react";
import { DIETARY_TAGS, availableSorts, clampRange, filterAndSortDishes, priceBounds } from "../utils/menuFilters";
import { EVENTS, track } from "../utils/tracking";

const CATEGORIES = ["Starters", "Mains", "Desserts"];

export default function Menu({ dishes, onAddToCart }) {
  const bounds = useMemo(() => priceBounds(dishes), [dishes]);
  const [query, setQuery] = useState("");
  const [categories, setCategories] = useState([]);
  const [tags, setTags] = useState([]);
  // null = slider untouched (follows the menu bounds); otherwise the user's selection.
  const [customRange, setCustomRange] = useState(null);
  const [selectedSort, setSort] = useState("default");

  const sorts = useMemo(() => availableSorts(dishes), [dishes]);
  const sort = sorts.some((s) => s.id === selectedSort) ? selectedSort : "default";
  const priceRange = customRange ? clampRange(customRange, bounds) : [bounds.min, bounds.max];
  const priceActive = priceRange[0] > bounds.min || priceRange[1] < bounds.max;
  const filtered = filterAndSortDishes(dishes, {
    query,
    categories,
    tags,
    priceRange: priceActive ? priceRange : null,
    sort,
  });

  const activeCriteria = [
    query.trim() && `"${query.trim()}"`,
    ...categories,
    ...tags.map((t) => DIETARY_TAGS.find((d) => d.id === t).label),
    priceActive && `${priceRange[0]} € – ${priceRange[1]} €`,
  ].filter(Boolean);

  const resultsCount = filtered.length;
  const isEmpty = resultsCount === 0;
  const latest = useRef({});
  useEffect(() => {
    latest.current = { resultsCount, activeCriteria, query };
  });

  // menu_search_submitted: once typing has settled (500 ms), from 2 characters.
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) return;
    const timer = setTimeout(
      () => track(EVENTS.SEARCH, { query_length: trimmed.length, results_count: latest.current.resultsCount }),
      500
    );
    return () => clearTimeout(timer);
  }, [query]);

  // menu_no_results_shown: each time the empty state appears or its criteria change.
  const criteriaKey = activeCriteria.join("|");
  useEffect(() => {
    if (!isEmpty) return;
    const timer = setTimeout(() => {
      track(EVENTS.NO_RESULTS, {
        active_filters: latest.current.activeCriteria.filter((c) => c !== `"${latest.current.query.trim()}"`),
        query_length: latest.current.query.trim().length,
      });
    }, 500);
    return () => clearTimeout(timer);
  }, [isEmpty, criteriaKey]);

  function trackFilter(filter_type, value, nextCount) {
    track(EVENTS.FILTER, { filter_type, value, results_count: nextCount });
  }

  const apply = (extra) =>
    filterAndSortDishes(dishes, {
      query,
      categories,
      tags,
      priceRange: priceActive ? priceRange : null,
      sort,
      ...extra,
    }).length;

  function toggleCategory(cat) {
    const next = categories.includes(cat) ? categories.filter((c) => c !== cat) : [...categories, cat];
    setCategories(next);
    trackFilter("category", next.join(",") || "all", apply({ categories: next }));
  }

  function clearCategories() {
    setCategories([]);
    trackFilter("category", "all", apply({ categories: [] }));
  }

  function toggleTag(tag) {
    const next = tags.includes(tag) ? tags.filter((t) => t !== tag) : [...tags, tag];
    setTags(next);
    trackFilter("dietary", next.join(",") || "none", apply({ tags: next }));
  }

  function changeSort(value) {
    setSort(value);
    trackFilter("sort", value, resultsCount);
  }

  // Slider moves fire continuously: report the price filter once the user stops (500 ms).
  const priceTimer = useRef(null);
  useEffect(() => () => clearTimeout(priceTimer.current), []);
  function changePrice(next) {
    setCustomRange(next);
    clearTimeout(priceTimer.current);
    priceTimer.current = setTimeout(() => {
      const touched = next[0] > bounds.min || next[1] < bounds.max;
      trackFilter(
        "price",
        `${next[0]}-${next[1]}`,
        filterAndSortDishes(dishes, {
          query,
          categories,
          tags,
          priceRange: touched ? next : null,
          sort,
        }).length
      );
    }, 500);
  }

  function reset() {
    track(EVENTS.RESET, { from_no_results: isEmpty });
    setQuery("");
    setCategories([]);
    setTags([]);
    setCustomRange(null);
    setSort("default");
  }

  return (
    <section className="menu">
      <h2>Menu</h2>

      <div className="search-row">
        <input
          type="search"
          className="search-input"
          placeholder="Rechercher un plat…"
          aria-label="Rechercher un plat"
          maxLength={100}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <label className="sort-select">
          Trier par
          <select value={sort} onChange={(e) => changeSort(e.target.value)}>
            {sorts.map((s) => (
              <option key={s.id} value={s.id}>{s.label}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="category-filters" role="group" aria-label="Catégories">
        <button
          className={`filter-btn ${categories.length === 0 ? "active" : ""}`}
          aria-pressed={categories.length === 0}
          onClick={clearCategories}
        >
          All
        </button>
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            className={`filter-btn ${categories.includes(cat) ? "active" : ""}`}
            aria-pressed={categories.includes(cat)}
            onClick={() => toggleCategory(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="category-filters" role="group" aria-label="Tags diététiques">
        {DIETARY_TAGS.map((tag) => (
          <button
            key={tag.id}
            className={`filter-btn filter-btn--tag ${tags.includes(tag.id) ? "active" : ""}`}
            aria-pressed={tags.includes(tag.id)}
            onClick={() => toggleTag(tag.id)}
          >
            {tag.label}
          </button>
        ))}
      </div>

      <div className="price-filter">
        <span className="price-label">Prix : {priceRange[0]} € – {priceRange[1]} €</span>
        <input
          type="range"
          aria-label="Prix minimum"
          min={bounds.min}
          max={bounds.max}
          step={1}
          value={priceRange[0]}
          onChange={(e) => changePrice([Math.min(+e.target.value, priceRange[1]), priceRange[1]])}
        />
        <input
          type="range"
          aria-label="Prix maximum"
          min={bounds.min}
          max={bounds.max}
          step={1}
          value={priceRange[1]}
          onChange={(e) => changePrice([priceRange[0], Math.max(+e.target.value, priceRange[0])])}
        />
      </div>

      <p className="results-count" aria-live="polite">
        {filtered.length} plat{filtered.length > 1 ? "s" : ""}
        {activeCriteria.length > 0 && (
          <button className="link-btn" onClick={reset}>Réinitialiser les filtres</button>
        )}
      </p>
      <p className="allergen-note">Tags indicatifs : vérifiez les allergènes auprès du restaurant.</p>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <span className="empty-emoji">🔍</span>
          <h3>
            {query.trim()
              ? `Aucun plat ne correspond à "${query.trim()}"`
              : "Aucun plat ne correspond à vos filtres"}
          </h3>
          <p>Critères actifs : {activeCriteria.join(" · ")}</p>
          <button className="add-btn" onClick={reset}>Réinitialiser les filtres</button>
        </div>
      ) : (
        <div className="dish-grid">
          {filtered.map((dish) => (
            <div key={dish.id} className="dish-card">
              <span className="dish-emoji">{dish.emoji}</span>
              <div className="dish-info">
                <h3>{dish.name}</h3>
                <p>{dish.description}</p>
                <div className="dish-footer">
                  <span className="dish-price">€{dish.price.toFixed(2)}</span>
                  <button className="add-btn" onClick={() => onAddToCart(dish)}>
                    Add to cart
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
