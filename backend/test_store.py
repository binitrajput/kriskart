"""Unit tests for store.py using a tiny in-memory DynamoDB mock."""

import unittest

import store


class FakeTable:
    """Minimal in-memory replacement for a boto3 DynamoDB Table."""

    def __init__(self):
        self.items: dict[tuple[str, str], dict] = {}

    def put_item(self, Item: dict):
        self.items[(Item["PK"], Item["SK"])] = dict(Item)

    def delete_item(self, Key: dict):
        self.items.pop((Key["PK"], Key["SK"]), None)

    def query(self, KeyConditionExpression):
        # Extract PK value from boto3 Key("PK").eq(value) expression.
        pk_val = KeyConditionExpression._values[1]
        matched = [dict(v) for (pk, _), v in self.items.items() if pk == pk_val]
        return {"Items": matched}

    def update_item(self, Key: dict, UpdateExpression: str, ExpressionAttributeValues: dict, ExpressionAttributeNames=None):
        item = self.items[(Key["PK"], Key["SK"])]
        names = ExpressionAttributeNames or {}
        # Parse simple "SET a = :x, #s = :s" clauses used in store.py.
        expr = UpdateExpression.replace("SET ", "", 1)
        for part in expr.split(","):
            left, right = [s.strip() for s in part.split("=", 1)]
            attr_name = names.get(left, left)
            item[attr_name] = ExpressionAttributeValues[right]


class StoreTests(unittest.TestCase):
    def test_code_and_token_hashing(self):
        code = store.generate_group_code()
        self.assertEqual(len(code), 6)
        for bad in ("0", "O", "1", "I"):
            self.assertNotIn(bad, code)

        tok = store.generate_token()
        self.assertNotEqual(tok, store.hash_token(tok))
        self.assertEqual(len(store.hash_token(tok)), 64)

    def test_create_join_profile_draw_dropout_cart_order(self):
        tbl = FakeTable()

        # Create group + 2 more members
        g = store.create_group("Winter Fest", "Bharadwaj", table=tbl)
        code = g["groupCode"]
        m1, t1 = g["memberId"], g["token"]
        m2_res = store.add_member(code, "Krishna", table=tbl)
        m3_res = store.add_member(code, "Shyam", table=tbl)
        m2, m3 = m2_res["memberId"], m3_res["memberId"]

        # Update profiles
        store.update_profile(
            code,
            m1,
            budget=3000,
            needs=["winter jacket"],
            likes=["music"],
            address={"line": "12 MG Road", "city": "Mumbai", "pin": "400001"},
            table=tbl,
        )

        group = store.get_group_items(code, table=tbl)
        self.assertIsNotNone(group)
        self.assertEqual(group["meta"]["name"], "Winter Fest")
        self.assertEqual(len(group["members"]), 3)
        self.assertEqual(group["members"][m1]["budget"], 3000)

        # Token lookup works and rejects wrong token
        found = store.find_member_by_token(group, t1)
        self.assertIsNotNone(found)
        self.assertEqual(found[0], m1)
        self.assertIsNone(store.find_member_by_token(group, "wrong-token"))

        # Save draw & dropout
        store.save_assignments(code, {m1: m2, m2: m3, m3: m1}, table=tbl)
        store.apply_dropout(code, m3, {m1: m2, m2: m1}, changed_givers={m2}, table=tbl)

        group_after = store.get_group_items(code, table=tbl)
        self.assertEqual(group_after["meta"]["status"], "drawn")
        self.assertFalse(group_after["members"][m3]["active"])
        self.assertTrue(group_after["members"][m2]["changed"])
        self.assertNotIn(m3, group_after["assignments"])

        # Save cart & order
        store.save_cart(code, m1, [{"productId": "p01", "qty": 1}], table=tbl)
        order = store.save_order(code, m1, [{"productId": "p01", "qty": 1}], 1499, m2, table=tbl)
        self.assertEqual(order["status"], "placed")
        self.assertEqual(store.get_group_items(code, table=tbl)["orders"][m1]["total"], 1499)

    def test_missing_group_returns_none_and_join_raises(self):
        tbl = FakeTable()
        self.assertIsNone(store.get_group_items("NOPE99", table=tbl))
        with self.assertRaises(KeyError):
            store.add_member("NOPE99", "Ram", table=tbl)


if __name__ == "__main__":
    unittest.main()

