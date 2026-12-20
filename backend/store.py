"""DynamoDB single-table helpers for KrisKart.

All items for a group share PK = GROUP#<code> so one Query loads everything.
Accepts an optional `table` argument so unit tests can run with a local mock.
"""

from datetime import datetime, timezone
from decimal import Decimal
import hashlib
import os
import secrets

import boto3
from boto3.dynamodb.conditions import Key

# 32 unambiguous uppercase chars (no 0/O/1/I).
CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"


def get_table():
    """Return the DynamoDB Table resource for TABLE_NAME (default: kriskart)."""
    table_name = os.environ.get("TABLE_NAME", "kriskart")
    region = os.environ.get("AWS_REGION", "ap-south-1")
    return boto3.resource("dynamodb", region_name=region).Table(table_name)


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _to_ddb(obj):
    """Convert floats/ints recursively to Decimal for DynamoDB."""
    if isinstance(obj, bool):
        return obj
    if isinstance(obj, (int, float)):
        return Decimal(str(obj))
    if isinstance(obj, list):
        return [_to_ddb(v) for v in obj]
    if isinstance(obj, dict):
        return {k: _to_ddb(v) for k, v in obj.items()}
    return obj


def _from_ddb(obj):
    """Convert DynamoDB Decimals back to int or float for clean JSON/Python use."""
    if isinstance(obj, Decimal):
        return int(obj) if obj % 1 == 0 else float(obj)
    if isinstance(obj, list):
        return [_from_ddb(v) for v in obj]
    if isinstance(obj, dict):
        return {k: _from_ddb(v) for k, v in obj.items()}
    return obj


def hash_token(token: str) -> str:
    """Return SHA-256 hex digest of a member token."""
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def generate_group_code(length: int = 6) -> str:
    """Generate a random 6-char group code without confusing 0/O/1/I."""
    return "".join(secrets.choice(CODE_ALPHABET) for _ in range(length))


def generate_member_id() -> str:
    """Generate a short random member id."""
    return secrets.token_hex(4)


def generate_token() -> str:
    """Generate a secret bearer token (returned once to the client)."""
    return secrets.token_urlsafe(24)


def _pk(code: str) -> str:
    return f"GROUP#{code.strip().upper()}"


def create_group(name: str, organizer_nickname: str, table=None) -> dict:
    """Create a new group and its organizer member. Returns {groupCode, memberId, token}."""
    tbl = table or get_table()
    code = generate_group_code()
    member_id = generate_member_id()
    token = generate_token()
    now = _now_iso()

    tbl.put_item(
        Item=_to_ddb(
            {
                "PK": _pk(code),
                "SK": "META",
                "name": name,
                "status": "open",
                "organizerId": member_id,
                "exclusions": [],
                "createdAt": now,
            }
        )
    )
    tbl.put_item(
        Item=_to_ddb(
            {
                "PK": _pk(code),
                "SK": f"MEMBER#{member_id}",
                "nickname": organizer_nickname,
                "budget": 0,
                "needs": [],
                "likes": [],
                "address": {},
                "phone": "",
                "tokenHash": hash_token(token),
                "active": True,
                "changed": False,
            }
        )
    )
    return {"groupCode": code, "memberId": member_id, "token": token}


def get_group_items(code: str, table=None) -> dict | None:
    """Read an entire group with one DynamoDB Query. Returns None if not found."""
    tbl = table or get_table()
    resp = tbl.query(KeyConditionExpression=Key("PK").eq(_pk(code)))
    items = [_from_ddb(it) for it in resp.get("Items", [])]
    if not items:
        return None

    group = {
        "meta": None,
        "members": {},
        "assignments": {},
        "carts": {},
        "orders": {},
    }
    for item in items:
        sk = item["SK"]
        if sk == "META":
            group["meta"] = item
        elif sk.startswith("MEMBER#"):
            mid = sk.split("#", 1)[1]
            group["members"][mid] = item
        elif sk.startswith("ASSIGN#"):
            gid = sk.split("#", 1)[1]
            group["assignments"][gid] = item["receiverId"]
        elif sk.startswith("CART#"):
            gid = sk.split("#", 1)[1]
            group["carts"][gid] = item.get("items", [])
        elif sk.startswith("ORDER#"):
            gid = sk.split("#", 1)[1]
            group["orders"][gid] = item

    return group if group["meta"] is not None else None


def add_member(code: str, nickname: str, table=None) -> dict:
    """Add a new member to an existing group. Returns {memberId, token}."""
    tbl = table or get_table()
    group = get_group_items(code, table=tbl)
    if group is None:
        raise KeyError(f"Group {code} not found")
    if group.get("meta", {}).get("status") != "open":
        raise ValueError("Names are already drawn — new members cannot join this group.")

    member_id = generate_member_id()
    token = generate_token()
    tbl.put_item(
        Item=_to_ddb(
            {
                "PK": _pk(code),
                "SK": f"MEMBER#{member_id}",
                "nickname": nickname,
                "budget": 0,
                "needs": [],
                "likes": [],
                "address": {},
                "phone": "",
                "tokenHash": hash_token(token),
                "active": True,
                "changed": False,
            }
        )
    )
    return {"memberId": member_id, "token": token}


def find_member_by_token(group: dict, token: str) -> tuple[str, dict] | None:
    """Return (member_id, member_dict) matching `token`, or None."""
    if not token:
        return None
    target_hash = hash_token(token)
    for mid, member in group["members"].items():
        if secrets.compare_digest(member.get("tokenHash", ""), target_hash):
            return mid, member
    return None


def update_profile(
    code: str,
    member_id: str,
    budget: float,
    needs: list[str],
    likes: list[str],
    address: dict,
    phone: str = "",
    table=None,
) -> None:
    """Save a member's budget, needs, likes, private address, and optional phone."""
    tbl = table or get_table()
    tbl.update_item(
        Key={"PK": _pk(code), "SK": f"MEMBER#{member_id}"},
        UpdateExpression="SET budget = :b, needs = :n, likes = :l, address = :a, phone = :p",
        ExpressionAttributeValues=_to_ddb(
            {
                ":b": budget,
                ":n": needs,
                ":l": likes,
                ":a": address,
                ":p": phone,
            }
        ),
    )


def set_exclusions(code: str, exclusions: list[list[str]], table=None) -> None:
    """Update the group's excluded pairs list."""
    tbl = table or get_table()
    tbl.update_item(
        Key={"PK": _pk(code), "SK": "META"},
        UpdateExpression="SET exclusions = :e",
        ExpressionAttributeValues={":e": exclusions},
    )


def save_assignments(
    code: str,
    assignment: dict[str, str],
    status: str = "drawn",
    table=None,
) -> None:
    """Persist all giver -> receiver assignments and update group status."""
    tbl = table or get_table()
    group_pk = _pk(code)
    for giver_id, receiver_id in assignment.items():
        tbl.put_item(
            Item={
                "PK": group_pk,
                "SK": f"ASSIGN#{giver_id}",
                "receiverId": receiver_id,
            }
        )
    tbl.update_item(
        Key={"PK": group_pk, "SK": "META"},
        UpdateExpression="SET #s = :s",
        ExpressionAttributeNames={"#s": "status"},
        ExpressionAttributeValues={":s": status},
    )


def apply_dropout(
    code: str,
    dropout_id: str,
    new_assignment: dict[str, str],
    changed_givers: set[str],
    table=None,
) -> None:
    """Save repaired assignments, remove dropout's assignment, and mark changed givers."""
    tbl = table or get_table()
    group_pk = _pk(code)

    tbl.delete_item(Key={"PK": group_pk, "SK": f"ASSIGN#{dropout_id}"})
    tbl.update_item(
        Key={"PK": group_pk, "SK": f"MEMBER#{dropout_id}"},
        UpdateExpression="SET active = :f",
        ExpressionAttributeValues={":f": False},
    )
    for giver_id, receiver_id in new_assignment.items():
        tbl.put_item(
            Item={
                "PK": group_pk,
                "SK": f"ASSIGN#{giver_id}",
                "receiverId": receiver_id,
            }
        )
    for giver_id in changed_givers:
        tbl.update_item(
            Key={"PK": group_pk, "SK": f"MEMBER#{giver_id}"},
            UpdateExpression="SET changed = :t",
            ExpressionAttributeValues={":t": True},
        )


def save_cart(code: str, giver_id: str, items: list[dict], table=None) -> None:
    """Save the giver's cart items."""
    tbl = table or get_table()
    tbl.put_item(
        Item=_to_ddb(
            {
                "PK": _pk(code),
                "SK": f"CART#{giver_id}",
                "items": items,
            }
        )
    )


def save_order(
    code: str,
    giver_id: str,
    items: list[dict],
    total: float,
    receiver_id: str,
    table=None,
) -> dict:
    """Create an order record for the giver and return it."""
    tbl = table or get_table()
    order = {
        "PK": _pk(code),
        "SK": f"ORDER#{giver_id}",
        "items": items,
        "total": total,
        "receiverId": receiver_id,
        "status": "placed",
        "createdAt": _now_iso(),
    }
    tbl.put_item(Item=_to_ddb(order))
    return order



def delete_group(code: str, table=None) -> None:
    """Delete all DynamoDB items belonging to a group."""
    tbl = table or get_table()
    group_pk = _pk(code)
    resp = tbl.query(KeyConditionExpression=Key("PK").eq(group_pk))
    for item in resp.get("Items", []):
        tbl.delete_item(Key={"PK": group_pk, "SK": item["SK"]})


def update_group_meta(
    code: str,
    name: str,
    exchange_time: str = "",
    exchange_place: str = "",
    note: str = "",
    table=None,
) -> None:
    """Update organizer-controlled group details on META item."""
    tbl = table or get_table()
    tbl.update_item(
        Key={"PK": _pk(code), "SK": "META"},
        UpdateExpression="SET #n = :n, exchangeTime = :t, exchangePlace = :p, note = :o",
        ExpressionAttributeNames={"#n": "name"},
        ExpressionAttributeValues={
            ":n": name,
            ":t": exchange_time,
            ":p": exchange_place,
            ":o": note,
        },
    )
