import { describe, expect, it } from "vitest";
import { parseMenuText, scannedCategoryCount } from "@/lib/menu-scan";

const SAMPLE = [
  "SHARMA CAFE",
  "MENU",
  "STARTERS",
  "Paneer Tikka ........ ₹249",
  "serves 2, mint chutney",
  "Chicken 65 Rs. 299",
  "Veg Manchurian 199/-",
  "MAIN COURSE",
  "Dal Makhani 229",
  "Butter Chicken ₹349",
  "Egg Curry 219",
  "BREADS",
  "Butter Naan 49",
  "Garlic Naan ₹69",
  "GST extra as applicable",
  "Call 9876543210",
].join("\n");

describe("menu scan parser", () => {
  it("parses categories, items, prices and veg badges from menu text", () => {
    const items = parseMenuText(SAMPLE);
    expect(items).toHaveLength(8);
    expect(scannedCategoryCount(items)).toBe(3);
    expect(items[0]).toMatchObject({
      category: "Starters",
      name: "Paneer Tikka",
      price_inr: 249,
      badge: "veg",
      description: "serves 2, mint chutney",
    });
    expect(items[1]).toMatchObject({ name: "Chicken 65", price_inr: 299, badge: "non-veg" });
    expect(items[5]).toMatchObject({ name: "Egg Curry", badge: "egg" });
    expect(items[7]).toMatchObject({ category: "Breads", name: "Garlic Naan", price_inr: 69 });
  });

  it("returns no items for text without prices instead of guessing", () => {
    expect(parseMenuText("Welcome to our cafe\nFresh and tasty")).toEqual([]);
  });
});
