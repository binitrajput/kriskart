"""End-to-end local API and privacy tests for handler.py."""

import json
import unittest

from handler import lambda_handler
from test_store import FakeTable


def _call(table, method: str, path: str, body=None, token: str = "", code: str = ""):
    headers = {"Content-Type": "application/json"}
    if token:
        headers["X-Member-Token"] = token
    if code:
        headers["X-Group-Code"] = code
    event = {
        "requestContext": {"http": {"method": method, "path": path}},
        "headers": headers,
        "body": json.dumps(body) if body is not None else "",
    }
    res = lambda_handler(event, table=table)
    return res["statusCode"], json.loads(res["body"]), res["body"]


class HandlerTests(unittest.TestCase):
    def test_full_flow_and_strict_privacy(self):
        tbl = FakeTable()

        # 1. Seed 10-friend demo group
        status, seed, raw_seed = _call(tbl, "POST", "/demo/seed")
        self.assertEqual(status, 201)
        code = seed["groupCode"]
        self.assertEqual(len(seed["members"]), 10)
        bharadwaj = seed["members"][0]
        krishna = seed["members"][1]

        # 2. Non-organizer cannot run draw (403 RBAC check)
        status, _, _ = _call(tbl, "POST", "/draw", token=krishna["token"], code=code)
        self.assertEqual(status, 403)

        # 3. Missing/wrong token returns 401
        status, _, _ = _call(tbl, "GET", "/group", token="bad-token", code=code)
        self.assertEqual(status, 401)

        # Demo friends are prefilled, while the organizer can add their own profile.
        status, admin_profile, _ = _call(tbl, "GET", "/profile", token=bharadwaj["token"], code=code)
        self.assertEqual(status, 200)
        self.assertFalse(admin_profile["profileComplete"])
        status, friend_profile, _ = _call(tbl, "GET", "/profile", token=krishna["token"], code=code)
        self.assertEqual(status, 200)
        self.assertTrue(friend_profile["profileComplete"])
        status, _, _ = _call(
            tbl,
            "PUT",
            "/profile",
            body={
                "budget": 3000,
                "needs": ["books", "mug"],
                "likes": ["reading", "coffee"],
                "address": {"line": "Demo Hostel", "city": "Mumbai", "pin": "400001"},
            },
            token=bharadwaj["token"],
            code=code,
        )
        self.assertEqual(status, 200)

        # 4. Organizer runs draw
        status, draw_res, raw_draw = _call(tbl, "POST", "/draw", token=bharadwaj["token"], code=code)
        self.assertEqual(status, 200)
        self.assertEqual(draw_res["status"], "drawn")

        # 5. Public group view hides budgets & addresses
        status, group_view, raw_group = _call(tbl, "GET", "/group", token=bharadwaj["token"], code=code)
        self.assertEqual(status, 200)
        self.assertEqual(len(group_view["members"]), 10)

        # 6. Bharadwaj views own assignment & bundles
        status, assign, raw_assign = _call(tbl, "GET", "/my-assignment", token=bharadwaj["token"], code=code)
        self.assertEqual(status, 200)
        self.assertGreater(assign["yourBudget"], 0)
        self.assertNotIn("line", assign["receiver"])
        self.assertNotIn("pin", assign["receiver"])

        status, bundles_res, raw_bundles = _call(tbl, "GET", "/bundles", token=bharadwaj["token"], code=code)
        self.assertEqual(status, 200)
        self.assertGreater(len(bundles_res["bundles"]), 0)

        # 7. Over-budget cart is allowed with warning flag, and server recomputes total
        status, over_res, _ = _call(
            tbl,
            "PUT",
            "/cart",
            body={"items": [{"productId": "p02", "qty": 2, "price": 1}]},  # client price ignored: 2 * 2499 = 4998
            token=bharadwaj["token"],
            code=code,
        )
        self.assertEqual(status, 200)
        self.assertEqual(over_res["total"], 4998)
        self.assertEqual(over_res["overBudget"], 1998)

        # 8. Valid cart & checkout
        status, cart_res, _ = _call(
            tbl,
            "PUT",
            "/cart",
            body={"items": [{"productId": "p01", "qty": 1}]},
            token=bharadwaj["token"],
            code=code,
        )
        self.assertEqual(status, 200)
        self.assertEqual(cart_res["total"], 1499)

        status, order_res, raw_order = _call(tbl, "POST", "/checkout", token=bharadwaj["token"], code=code)
        self.assertEqual(status, 200)
        self.assertEqual(order_res["status"], "placed")
        self.assertIn("(verified)", order_res["deliveringTo"])

        # 9. Dropout repair for Shyam
        shyam = next(m for m in seed["members"] if m["nickname"] == "Shyam")
        status, drop_res, raw_drop = _call(
            tbl,
            "POST",
            "/dropout",
            body={"memberId": shyam["id"]},
            token=bharadwaj["token"],
            code=code,
        )
        self.assertEqual(status, 200)
        self.assertIn(drop_res["strategy"], ("reconnect", "merge", "redraw"))

        # 10. Privacy assertion: no address line, pin, or tokenHash anywhere in responses
        all_responses = raw_seed + raw_draw + raw_group + raw_assign + raw_bundles + raw_order + raw_drop
        for secret_snippet in ("Demo Hostel", "Niwas", "400001", "400002", "411001", "tokenHash"):
            self.assertNotIn(secret_snippet, all_responses)


if __name__ == "__main__":
    unittest.main()
