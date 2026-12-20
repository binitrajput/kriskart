"""Single AWS Lambda router for KrisKart HTTP API.

Routes by HTTP method + path, enforces token auth and organizer RBAC,
recomputes all cart/order totals server-side, and never exposes private addresses.
"""

import json
import os
import random

from bundles import best_bundles
from catalog import PRODUCTS, get_product
from matching import draw as run_draw
from matching import repair_dropout, validate as validate_draw
import store


def _cors_headers(event: dict) -> dict[str, str]:
    headers = {k.lower(): v for k, v in (event.get("headers") or {}).items()}
    origin = headers.get("origin", "")
    allowed = os.environ.get("ALLOWED_ORIGIN", "*")
    if allowed == "*":
        allow_origin = origin or "*"
    else:
        allowed_set = {o.strip() for o in allowed.split(",") if o.strip()}
        allowed_set.add("http://localhost:5173")
        allow_origin = origin if origin in allowed_set else next(iter(allowed_set))
    return {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": allow_origin,
        "Access-Control-Allow-Headers": "Content-Type, X-Member-Token, X-Group-Code",
        "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    }


def _resp(status: int, body: dict, event: dict) -> dict:
    return {
        "statusCode": status,
        "headers": _cors_headers(event),
        "body": json.dumps(body),
    }


def _parse_body(event: dict) -> dict:
    raw = event.get("body") or ""
    if not raw:
        return {}
    if isinstance(raw, dict):
        return raw
    return json.loads(raw)


def _header(event: dict, name: str) -> str:
    headers = {k.lower(): v for k, v in (event.get("headers") or {}).items()}
    return (headers.get(name.lower()) or "").strip()


def _group_code(event: dict, body: dict) -> str:
    code = _header(event, "x-group-code")
    if not code:
        qs = event.get("queryStringParameters") or {}
        code = (qs.get("groupCode") or "").strip()
    if not code:
        code = str(body.get("groupCode") or "").strip()
    return code.upper()


def _clean_str(val, max_len: int = 80) -> str:
    return str(val or "").strip()[:max_len]


def _clean_list(val, max_items: int = 10, max_len: int = 40) -> list[str]:
    if not isinstance(val, list):
        return []
    out = []
    for item in val[:max_items]:
        s = _clean_str(item, max_len)
        if s:
            out.append(s)
    return out


def _is_profile_complete(member: dict) -> bool:
    addr = member.get("address") or {}
    return bool(member.get("budget", 0) > 0 and addr.get("city"))


def _compute_cart(raw_items: list) -> tuple[list[dict], float]:
    """Validate cart items and recompute total from catalog (zero-trust)."""
    if not isinstance(raw_items, list):
        raise ValueError("items must be a list")
    cleaned = []
    total = 0.0
    for entry in raw_items[:30]:
        if not isinstance(entry, dict):
            raise ValueError("Invalid cart item")
        pid = _clean_str(entry.get("productId"), 20)
        qty = entry.get("qty", 1)
        if not isinstance(qty, int) or qty < 1 or qty > 10:
            raise ValueError("qty must be an integer between 1 and 10")
        product = get_product(pid)
        if not product:
            raise ValueError(f"Unknown product: {pid}")
        cleaned.append({"productId": pid, "qty": qty})
        total += product["price"] * qty
    return cleaned, total


def _auth_member(event: dict, body: dict, table) -> tuple[str, dict, str, dict] | tuple[None, None, None, dict]:
    """Authenticate X-Member-Token against the group. Returns (code, group, member_id, member)."""
    code = _group_code(event, body)
    token = _header(event, "x-member-token")
    if not code or not token:
        return None, None, None, _resp(401, {"error": "Missing groupCode or X-Member-Token"}, event)
    group = store.get_group_items(code, table=table)
    if not group:
        return None, None, None, _resp(404, {"error": "Group not found"}, event)
    found = store.find_member_by_token(group, token)
    if not found:
        return None, None, None, _resp(401, {"error": "Invalid token"}, event)
    member_id, member = found
    return code, group, member_id, member


def _seed_demo_group(table) -> dict:
    """Create the 10-friend demo group (Krishna, Radha, Ram, Sita, Bharadwaj, etc.)."""
    demo_specs = [
        ("Bharadwaj", ["books", "mug"], ["reading", "coffee", "stationery"]),
        ("Krishna", ["winter jacket", "speaker"], ["music", "spiritual", "travel"]),
        ("Radha", ["candle", "skincare"], ["meditation", "cozy", "self-care"]),
        ("Ram", ["book", "thermos"], ["reading", "fitness", "hiking"]),
        ("Sita", ["gloves", "mug"], ["cozy", "tea", "handmade gifts"]),
        ("Lakshmi", ["candle", "snacks"], ["festive decor", "cooking", "plants"]),
        ("Narayan", ["diary", "lamp"], ["study", "writing", "technology"]),
        ("Rukmini", ["skincare", "book"], ["self-care", "reading", "art"]),
        ("Shyam", ["bat", "gloves"], ["cricket", "outdoor", "sports"]),
        ("Lakshman", ["mug", "snacks"], ["coffee", "cricket", "board games"]),
    ]
    created = store.create_group("Jagannath Secret Santa", demo_specs[0][0], table=table)
    code = created["groupCode"]
    # Budgets and fictional delivery addresses vary for every seeded group.
    rng = random.Random(code)
    budgets = rng.sample([500, 800, 1000, 1500, 2000, 2500, 3000, 4000, 5000, 7000, 8500, 10000], 10)
    addresses = rng.sample(
        [
            ("Flat 4B, Maple Residency", "Mumbai", "400001"),
            ("12 Lotus Lane, Sample Heights", "Mumbai", "400018"),
            ("Unit 7, Sunrise Apartments", "Pune", "411001"),
            ("28 Peepal Road, Demo Enclave", "Pune", "411038"),
            ("3A, Marigold Homes", "Delhi", "110001"),
            ("19 Neem Street, Sample Colony", "Delhi", "110092"),
            ("B-6, Gulmohar Residency", "Jaipur", "302001"),
            ("41 Amber Avenue, Demo Park", "Jaipur", "302017"),
            ("9 River View, Sample Society", "Bengaluru", "560001"),
            ("C-12, Peepal Grove", "Bengaluru", "560078"),
            ("17 Mango Street, Demo Homes", "Hyderabad", "500001"),
            ("5 Jasmine Court, Sample Towers", "Hyderabad", "500081"),
        ],
        10,
    )
    tokens_out = [
        {"id": created["memberId"], "nickname": demo_specs[0][0], "token": created["token"], "isOrganizer": True}
    ]
    store.update_profile(
        code,
        created["memberId"],
        budget=budgets[0],
        needs=demo_specs[0][1],
        likes=demo_specs[0][2],
        address={"line": addresses[0][0], "city": addresses[0][1], "pin": addresses[0][2]},
        table=table,
    )

    for index, (nick, needs, favorites) in enumerate(demo_specs[1:], start=1):
        joined = store.add_member(code, nick, table=table)
        mid = joined["memberId"]
        store.update_profile(
            code,
            mid,
            budget=budgets[index],
            needs=needs,
            likes=favorites,
            address={"line": addresses[index][0], "city": addresses[index][1], "pin": addresses[index][2]},
            table=table,
        )
        tokens_out.append({"id": mid, "nickname": nick, "token": joined["token"], "isOrganizer": False})

    # Leave excluded pairs empty so the organizer can add them manually during a live demo
    return {"groupCode": code, "members": tokens_out}


def lambda_handler(event: dict, context=None, table=None) -> dict:
    """Main Lambda entry point."""
    http = (event.get("requestContext") or {}).get("http") or {}
    method = (http.get("method") or event.get("httpMethod") or "GET").upper()
    path = (http.get("path") or event.get("rawPath") or event.get("path") or "/").rstrip("/") or "/"

    if method == "OPTIONS":
        return _resp(200, {"ok": True}, event)

    try:
        body = _parse_body(event)
    except json.JSONDecodeError:
        return _resp(400, {"error": "Invalid JSON body"}, event)

    # Public routes (no token required)
    if method == "GET" and path == "/products":
        return _resp(200, {"products": PRODUCTS}, event)

    if method == "GET" and path == "/invite":
        code = _clean_str(_group_code(event, body), 12).upper()
        if not code:
            return _resp(400, {"error": "groupCode is required"}, event)
        group = store.get_group_items(code, table=table)
        if not group or not group.get("meta"):
            return _resp(404, {"error": "Group not found"}, event)
        return _resp(
            200,
            {
                "groupCode": code,
                "name": group["meta"].get("name", ""),
                "status": group["meta"].get("status", "open"),
            },
            event,
        )

    if method == "POST" and path == "/group":
        name = _clean_str(body.get("name"), 60)
        nickname = _clean_str(body.get("nickname"), 40)
        if not name or not nickname:
            return _resp(400, {"error": "name and nickname are required"}, event)
        return _resp(201, store.create_group(name, nickname, table=table), event)

    if method == "POST" and path == "/join":
        code = _clean_str(body.get("groupCode"), 12).upper()
        nickname = _clean_str(body.get("nickname"), 40)
        if not code or not nickname:
            return _resp(400, {"error": "groupCode and nickname are required"}, event)
        try:
            return _resp(201, store.add_member(code, nickname, table=table), event)
        except KeyError:
            return _resp(404, {"error": "Group not found"}, event)
        except ValueError as exc:
            return _resp(409, {"error": str(exc)}, event)

    if method == "POST" and path == "/demo/seed":
        return _resp(201, _seed_demo_group(table=table), event)

    # Authenticated member routes
    code, group, member_id, member_or_err = _auth_member(event, body, table=table)
    if code is None:
        return member_or_err
    member = member_or_err
    is_organizer = group["meta"]["organizerId"] == member_id

    if method == "GET" and path == "/profile":
        address = member.get("address") or {}
        return _resp(
            200,
            {
                "budget": member.get("budget", 0),
                "needs": member.get("needs", []),
                "likes": member.get("likes", []),
                "address": address,
                "profileComplete": _is_profile_complete(member),
            },
            event,
        )

    if method == "PUT" and path == "/profile":
        budget = body.get("budget", 0)
        if not isinstance(budget, (int, float)) or budget <= 0 or budget > 100000:
            return _resp(400, {"error": "budget must be between 1 and 100000"}, event)
        addr_in = body.get("address") or {}
        if not isinstance(addr_in, dict) or not _clean_str(addr_in.get("city"), 50):
            return _resp(400, {"error": "address.city is required"}, event)
        address = {
            "line": _clean_str(addr_in.get("line"), 140),
            "city": _clean_str(addr_in.get("city"), 50),
            "pin": _clean_str(addr_in.get("pin"), 12),
        }
        store.update_profile(
            code,
            member_id,
            budget=budget,
            needs=_clean_list(body.get("needs")),
            likes=_clean_list(body.get("likes")),
            address=address,
            phone=_clean_str(body.get("phone"), 20),
            table=table,
        )
        return _resp(200, {"ok": True}, event)

    if method == "DELETE" and path == "/group":
        if not is_organizer:
            return _resp(403, {"error": "Organizer only"}, event)
        store.delete_group(code, table=table)
        return _resp(200, {"deleted": True}, event)

    if method == "PUT" and path == "/group":
        if not is_organizer:
            return _resp(403, {"error": "Organizer only"}, event)
        name = _clean_str(body.get("name"), 60) or group["meta"]["name"]
        exchange_time = _clean_str(body.get("exchangeTime"), 50)
        exchange_place = _clean_str(body.get("exchangePlace"), 80)
        note = _clean_str(body.get("note"), 200)
        store.update_group_meta(code, name, exchange_time, exchange_place, note, table=table)
        return _resp(
            200,
            {
                "name": name,
                "exchangeTime": exchange_time,
                "exchangePlace": exchange_place,
                "note": note,
            },
            event,
        )

    if method == "GET" and path == "/group":
        members_view = [
            {
                "id": mid,
                "nickname": m["nickname"],
                "profileComplete": _is_profile_complete(m),
                "active": m.get("active", True),
            }
            for mid, m in group["members"].items()
        ]
        return _resp(
            200,
            {
                "groupCode": code,
                "name": group["meta"]["name"],
                "status": group["meta"]["status"],
                "organizerId": group["meta"]["organizerId"],
                "exchangeTime": group["meta"].get("exchangeTime", ""),
                "exchangePlace": group["meta"].get("exchangePlace", ""),
                "note": group["meta"].get("note", ""),
                "exclusions": group["meta"].get("exclusions", []),
                "members": members_view,
            },
            event,
        )

    if method == "DELETE" and path == "/exclusions":
        if not is_organizer:
            return _resp(403, {"error": "Organizer only"}, event)
        if group["meta"]["status"] != "open":
            return _resp(400, {"error": "Group already drawn"}, event)
        a = _clean_str(body.get("a"), 20)
        b = _clean_str(body.get("b"), 20)
        target = sorted([a, b])
        excl = [p for p in group["meta"].get("exclusions", []) if sorted(p) != target]
        store.set_exclusions(code, excl, table=table)
        return _resp(200, {"exclusions": excl}, event)

    if method == "POST" and path == "/exclusions":
        if not is_organizer:
            return _resp(403, {"error": "Organizer only"}, event)
        if group["meta"]["status"] != "open":
            return _resp(400, {"error": "Group already drawn"}, event)
        a = _clean_str(body.get("a"), 20)
        b = _clean_str(body.get("b"), 20)
        if not a or not b or a == b or a not in group["members"] or b not in group["members"]:
            return _resp(400, {"error": "Invalid member pair"}, event)
        excl = list(group["meta"].get("exclusions", []))
        pair = sorted([a, b])
        if pair not in [sorted(p) for p in excl]:
            excl.append(pair)
            store.set_exclusions(code, excl, table=table)
        return _resp(200, {"exclusions": excl}, event)

    if method == "POST" and path == "/draw":
        if not is_organizer:
            return _resp(403, {"error": "Organizer only"}, event)
        if group["meta"]["status"] != "open":
            return _resp(400, {"error": "Draw already completed"}, event)
        active_members = {
            mid: m for mid, m in group["members"].items() if m.get("active", True)
        }
        incomplete = [m["nickname"] for m in active_members.values() if not _is_profile_complete(m)]
        if len(active_members) < 3:
            return _resp(400, {"error": "Need at least 3 members to draw"}, event)
        if incomplete:
            return _resp(400, {"error": f"Incomplete profiles: {', '.join(incomplete)}"}, event)

        budgets = {mid: m["budget"] for mid, m in active_members.items()}
        excl = [(p[0], p[1]) for p in group["meta"].get("exclusions", [])]
        try:
            assignment = run_draw(budgets, exclusions=excl)
            validate_draw(assignment, exclusions=excl)
        except ValueError as exc:
            return _resp(400, {"error": str(exc)}, event)

        store.save_assignments(code, assignment, status="drawn", table=table)
        return _resp(200, {"status": "drawn", "memberCount": len(assignment)}, event)

    if method == "POST" and path == "/dropout":
        if not is_organizer:
            return _resp(403, {"error": "Organizer only"}, event)
        if group["meta"]["status"] != "drawn":
            return _resp(400, {"error": "Group has not been drawn yet"}, event)
        dropout_id = _clean_str(body.get("memberId"), 20)
        if dropout_id not in group["assignments"]:
            return _resp(400, {"error": "Member not in active draw"}, event)

        budgets = {
            mid: m["budget"]
            for mid, m in group["members"].items()
            if m.get("active", True)
        }
        excl = [(p[0], p[1]) for p in group["meta"].get("exclusions", [])]
        try:
            result = repair_dropout(group["assignments"], dropout_id, budgets, exclusions=excl)
            validate_draw(result.assignment, exclusions=excl)
        except (KeyError, ValueError) as exc:
            return _resp(400, {"error": str(exc)}, event)

        store.apply_dropout(
            code,
            dropout_id,
            result.assignment,
            result.changed_givers,
            table=table,
        )
        return _resp(
            200,
            {"strategy": result.strategy, "changedCount": len(result.changed_givers)},
            event,
        )

    if method == "GET" and path == "/my-assignment":
        receiver_id = group["assignments"].get(member_id)
        if not receiver_id:
            return _resp(400, {"error": "No active assignment yet"}, event)
        receiver = group["members"][receiver_id]
        city = (receiver.get("address") or {}).get("city", "")
        return _resp(
            200,
            {
                "receiver": {
                    "nickname": receiver["nickname"],
                    "needs": receiver.get("needs", []),
                    "likes": receiver.get("likes", []),
                    "city": city,
                },
                "yourBudget": member.get("budget", 0),
                "changed": bool(member.get("changed", False)),
            },
            event,
        )

    if method == "GET" and path == "/bundles":
        receiver_id = group["assignments"].get(member_id)
        if not receiver_id:
            return _resp(400, {"error": "No active assignment yet"}, event)
        receiver = group["members"][receiver_id]
        budget = member.get("budget", 0)
        bundles = best_bundles(receiver.get("needs", []), receiver.get("likes", []), budget)
        return _resp(200, {"bundles": bundles, "yourBudget": budget}, event)

    if method == "PUT" and path == "/cart":
        try:
            items, total = _compute_cart(body.get("items", []))
        except ValueError as exc:
            return _resp(400, {"error": str(exc)}, event)
        budget = member.get("budget", 0)
        store.save_cart(code, member_id, items, table=table)
        return _resp(
            200,
            {
                "items": items,
                "total": total,
                "remaining": max(0, budget - total),
                "overBudget": max(0, total - budget),
            },
            event,
        )

    if method == "POST" and path == "/checkout":
        receiver_id = group["assignments"].get(member_id)
        if not receiver_id:
            return _resp(400, {"error": "No active assignment yet"}, event)
        raw_items = body.get("items") if "items" in body else group["carts"].get(member_id, [])
        try:
            items, total = _compute_cart(raw_items)
        except ValueError as exc:
            return _resp(400, {"error": str(exc)}, event)
        if not items:
            return _resp(400, {"error": "Cart is empty"}, event)
        budget = member.get("budget", 0)

        store.save_order(code, member_id, items, total, receiver_id, table=table)
        receiver = group["members"][receiver_id]
        first_name = receiver["nickname"].split()[0]
        city = (receiver.get("address") or {}).get("city", "India")
        return _resp(
            200,
            {
                "status": "placed",
                "total": total,
                "saved": max(0, budget - total),
                "overBudget": max(0, total - budget),
                "deliveringTo": f"{first_name}, {city} (verified)",
            },
            event,
        )

    return _resp(404, {"error": f"Route not found: {method} {path}"}, event)
