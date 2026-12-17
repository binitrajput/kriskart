"""Gift bundle optimizer for KrisKart (pure Python, no AI required).

Chooses at most one product per needed category (plus optionally one extra
product matching the receiver's likes) to maximize a score within budget.
"""

from catalog import PRODUCTS, map_need_to_category


def _normalize_likes(likes: list[str] | None) -> set[str]:
    """Return lowercase, non-empty like keywords."""
    if not likes:
        return set()
    return {item.strip().lower() for item in likes if item and item.strip()}


def _needed_categories(needs: list[str] | None) -> list[str]:
    """Map receiver needs to unique catalog categories, preserving order."""
    if not needs:
        return []
    seen = set()
    result = []
    for need in needs:
        cat = map_need_to_category(need)
        if cat and cat not in seen:
            seen.add(cat)
            result.append(cat)
    return result


def _score_bundle(
    items: list[dict],
    needed_cats: set[str],
    like_words: set[str],
) -> tuple[int, int]:
    """Return (score, match_percent) for a non-empty list of products.

    Score: +10 per needed category covered, +3 per liked tag matched.
    """
    covered_cats = {p["category"] for p in items if p["category"] in needed_cats}
    needs_hit = len(covered_cats)

    matched_likes = 0
    for product in items:
        tags = {t.lower() for t in product.get("tags", [])}
        matched_likes += len(tags & like_words)

    score = needs_hit * 10 + matched_likes * 3

    max_possible = len(needed_cats) * 10 + len(like_words) * 3
    if max_possible > 0:
        match_percent = min(100, round((score / max_possible) * 100))
    else:
        match_percent = 100

    return score, match_percent


def best_bundles(
    needs: list[str] | None,
    likes: list[str] | None,
    budget: float,
    catalog: list[dict] | None = None,
    limit: int = 3,
) -> list[dict]:
    """Return up to `limit` best gift bundles under `budget`.

    Each bundle dict has: {items, total, saved, matchPercent}.
    """
    if budget <= 0 or limit <= 0:
        return []

    products = catalog if catalog is not None else PRODUCTS
    affordable = [p for p in products if p["price"] <= budget]
    if not affordable:
        return []

    needed_cats = _needed_categories(needs)
    needed_cat_set = set(needed_cats)
    like_words = _normalize_likes(likes)

    # For each needed category, candidates are None (skip) or one affordable item.
    cat_choices: list[list[dict | None]] = []
    for cat in needed_cats:
        in_cat = [p for p in affordable if p["category"] == cat]
        cat_choices.append([None] + in_cat)

    # Optional extra "like" product (or any affordable item when no needs match).
    like_extras = [
        p
        for p in affordable
        if {t.lower() for t in p.get("tags", [])} & like_words
    ]
    if not cat_choices and not like_extras:
        like_extras = affordable

    # Generate all valid combinations under budget via simple recursion.
    combos: list[tuple[dict, ...]] = []

    def backtrack(idx: int, chosen: list[dict], running_total: float) -> None:
        if idx == len(cat_choices):
            if chosen:
                combos.append(tuple(chosen))
            # Optionally add one extra like-matching product not already chosen.
            chosen_ids = {p["id"] for p in chosen}
            for extra in like_extras:
                if extra["id"] not in chosen_ids and running_total + extra["price"] <= budget:
                    combos.append(tuple(chosen + [extra]))
            return

        for choice in cat_choices[idx]:
            if choice is None:
                backtrack(idx + 1, chosen, running_total)
            elif running_total + choice["price"] <= budget:
                chosen.append(choice)
                backtrack(idx + 1, chosen, running_total + choice["price"])
                chosen.pop()

    backtrack(0, [], 0.0)

    # Deduplicate by sorted product IDs and rank by (score, total) descending.
    seen_keys: set[tuple[str, ...]] = set()
    scored: list[tuple[int, float, dict]] = []

    for combo in combos:
        key = tuple(sorted(p["id"] for p in combo))
        if key in seen_keys:
            continue
        seen_keys.add(key)

        items = list(combo)
        total = sum(p["price"] for p in items)
        score, match_percent = _score_bundle(items, needed_cat_set, like_words)
        bundle = {
            "items": items,
            "total": total,
            "saved": budget - total,
            "matchPercent": match_percent,
        }
        scored.append((score, total, bundle))

    scored.sort(key=lambda entry: (entry[0], entry[1]), reverse=True)
    return [entry[2] for entry in scored[:limit]]
