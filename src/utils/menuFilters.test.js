import { test } from "node:test";
import assert from "node:assert/strict";
import { dishes } from "../data.js";
import { availableSorts, clampRange, filterAndSortDishes, priceBounds } from "./menuFilters.js";

const names = (list) => list.map((d) => d.name);

test("search matches name, case- and accent-insensitive", () => {
  assert.deepEqual(names(filterAndSortDishes(dishes, { query: "PIZZA" })), ["Margherita Pizza"]);
  assert.deepEqual(names(filterAndSortDishes(dishes, { query: "creme brulee" })), ["Crème Brûlée"]);
});

test("search matches description", () => {
  assert.deepEqual(names(filterAndSortDishes(dishes, { query: "parmesan" })), ["Caesar Salad", "Mushroom Risotto"]);
});

test("whitespace-only search does not filter", () => {
  assert.equal(filterAndSortDishes(dishes, { query: "   " }).length, dishes.length);
});

test("special characters are literal and do not throw", () => {
  assert.deepEqual(filterAndSortDishes(dishes, { query: "(*[\\" }), []);
});

test("categories combine with OR", () => {
  const res = filterAndSortDishes(dishes, { categories: ["Mains", "Desserts"] });
  assert.equal(res.length, 8);
});

test("dietary tags combine with AND, vegan implies vegetarian", () => {
  const res = filterAndSortDishes(dishes, { tags: ["vegetarian", "gluten_free"] });
  assert.deepEqual(names(res), ["Soup of the Day", "Mushroom Risotto", "Crème Brûlée"]);
});

test("price range bounds are inclusive", () => {
  const res = filterAndSortDishes(dishes, { priceRange: [5, 7] });
  assert.deepEqual(names(res), ["Bruschetta", "Soup of the Day", "Caesar Salad", "Crème Brûlée", "Tiramisu"]);
});

test("all criteria combine with AND", () => {
  const res = filterAndSortDishes(dishes, { query: "salad", categories: ["Starters"], priceRange: [5, 8] });
  assert.deepEqual(names(res), ["Caesar Salad"]);
});

test("price sort breaks ties by name", () => {
  const res = filterAndSortDishes(dishes, { priceRange: [7, 7], sort: "price_asc" });
  assert.deepEqual(names(res), ["Caesar Salad", "Tiramisu"]);
});

test("popularity sort is descending", () => {
  const res = filterAndSortDishes(dishes, { sort: "popularity" });
  assert.equal(res[0].name, "Margherita Pizza");
});

test("price bounds derive from data", () => {
  assert.deepEqual(priceBounds(dishes), { min: 5, max: 19 });
});

test("dishes with invalid price or popularity go last in sorts", () => {
  const list = [
    { id: 1, name: "B", price: NaN, popularity: 10, category: "Mains" },
    { id: 2, name: "A", price: 3, popularity: undefined, category: "Mains" },
    { id: 3, name: "C", price: 9, popularity: 50, category: "Mains" },
  ];
  assert.deepEqual(names(filterAndSortDishes(list, { sort: "price_asc" })), ["A", "C", "B"]);
  assert.deepEqual(names(filterAndSortDishes(list, { sort: "price_desc" })), ["C", "A", "B"]);
  assert.deepEqual(names(filterAndSortDishes(list, { sort: "popularity" })), ["C", "B", "A"]);
});

test("a dish with invalid price is excluded by an active price range", () => {
  const list = [{ id: 1, name: "X", price: NaN, category: "Mains" }];
  assert.deepEqual(filterAndSortDishes(list, { priceRange: [0, 100] }), []);
});

test("popularity sort is hidden when no dish has popularity data", () => {
  assert.ok(availableSorts(dishes).some((s) => s.id === "popularity"));
  assert.ok(!availableSorts([{ id: 1, name: "X", price: 1 }]).some((s) => s.id === "popularity"));
});

test("clampRange keeps the selection inside new bounds", () => {
  assert.deepEqual(clampRange([2, 30], { min: 5, max: 19 }), [5, 19]);
  assert.deepEqual(clampRange([8, 10], { min: 5, max: 19 }), [8, 10]);
  assert.deepEqual(clampRange([20, 25], { min: 5, max: 19 }), [19, 19]);
});

test("multi-word search requires every word, in any order", () => {
  assert.deepEqual(names(filterAndSortDishes(dishes, { query: "basil tomato" })), ["Bruschetta", "Margherita Pizza"]);
  assert.deepEqual(filterAndSortDishes(dishes, { query: "basil sushi" }), []);
});
