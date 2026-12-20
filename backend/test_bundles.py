"""Unit tests for catalog.py and bundles.py."""

import unittest

from bundles import best_bundles
from catalog import CATEGORIES, PRODUCTS, get_product, map_need_to_category


class CatalogTests(unittest.TestCase):
    def test_catalog_has_24_products_and_all_categories(self):
        self.assertEqual(len(PRODUCTS), 24)
        ids = [p["id"] for p in PRODUCTS]
        self.assertEqual(len(set(ids)), 24)

        present_cats = {p["category"] for p in PRODUCTS}
        self.assertEqual(present_cats, set(CATEGORIES))

        for p in PRODUCTS:
            self.assertTrue({"id", "name", "price", "category", "tags", "emoji"} <= p.keys())
            self.assertGreaterEqual(p["price"], 249)
            self.assertLessEqual(p["price"], 2500)

    def test_common_need_words_map_to_categories(self):
        common_words = [
            "jacket", "speaker", "bat", "gloves", "book", "diary",
            "candle", "mug", "bhagavad gita", "tulsi", "bead bag",
        ]
        for word in common_words:
            cat = map_need_to_category(word)
            self.assertIn(cat, CATEGORIES, f"Failed for {word}")

    def test_get_product(self):
        self.assertIsNotNone(get_product("p01"))
        self.assertIsNone(get_product("does-not-exist"))


class BundleTests(unittest.TestCase):
    def test_rahul_demo_bundle_at_3000(self):
        bundles = best_bundles(
            needs=["winter jacket", "speaker"],
            likes=["cricket", "music"],
            budget=3000,
        )
        self.assertEqual(len(bundles), 3)
        top = bundles[0]
        self.assertLessEqual(top["total"], 3000)
        self.assertEqual(top["saved"], 3000 - top["total"])
        self.assertGreater(top["saved"], 0)
        self.assertGreaterEqual(top["matchPercent"], 0)
        self.assertLessEqual(top["matchPercent"], 100)

        cats = {item["category"] for item in top["items"]}
        self.assertIn("winter-jacket", cats)
        self.assertIn("speaker", cats)

    def test_budgets_across_range_500_to_10000(self):
        for budget in (500, 800, 1000, 2000, 2500, 5000, 10000):
            bundles = best_bundles(
                needs=["winter jacket", "speaker", "mug"],
                likes=["cricket", "coffee"],
                budget=budget,
            )
            self.assertGreater(len(bundles), 0, f"No bundles for budget {budget}")
            for b in bundles:
                self.assertLessEqual(b["total"], budget)
                self.assertEqual(b["saved"], budget - b["total"])

    def test_need_with_no_product_in_budget(self):
        # Winter jackets start at Rs 1499, so at budget 500 no jacket fits.
        bundles = best_bundles(needs=["winter jacket"], likes=["cozy"], budget=500)
        self.assertGreater(len(bundles), 0)
        for b in bundles:
            self.assertLessEqual(b["total"], 500)
            self.assertTrue(all(item["category"] != "winter-jacket" for item in b["items"]))

    def test_budget_too_low_or_zero_returns_empty(self):
        self.assertEqual(best_bundles(["jacket"], ["music"], budget=0), [])
        self.assertEqual(best_bundles(["jacket"], ["music"], budget=100), [])

    def test_empty_needs_and_likes_still_returns_bundles(self):
        bundles = best_bundles(needs=[], likes=[], budget=1000)
        self.assertEqual(len(bundles), 3)
        for b in bundles:
            self.assertLessEqual(b["total"], 1000)

    def test_bundles_are_distinct(self):
        bundles = best_bundles(["book", "mug"], ["cozy", "coffee"], budget=2000)
        keys = [tuple(sorted(item["id"] for item in b["items"])) for b in bundles]
        self.assertEqual(len(keys), len(set(keys)))

    def test_tie_break_prefers_total_closer_to_budget(self):
        mini_catalog = [
            {"id": "a1", "name": "Cheap Book", "price": 200, "category": "books", "tags": [], "emoji": "📚"},
            {"id": "a2", "name": "Nice Book", "price": 450, "category": "books", "tags": [], "emoji": "📚"},
        ]
        bundles = best_bundles(["book"], [], budget=500, catalog=mini_catalog)
        self.assertEqual(bundles[0]["items"][0]["id"], "a2")
        self.assertEqual(bundles[0]["saved"], 50)


if __name__ == "__main__":
    unittest.main()
