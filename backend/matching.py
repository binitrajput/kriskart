"""KrisKart matching engine (pure Python, no AWS needed).

Rules this engine guarantees:
  * Every person gives exactly one gift and receives exactly one gift.
  * Gift chains are cycles of length >= 3, so nobody can ever guess their
    Santa from who they give to (no A <-> B mutual pairs).
  * Excluded pairs (couples, siblings...) are never connected in either direction.
  * People with similar budgets end up in the same cycle (budget fairness).
  * If someone drops out, as few assignments as possible change.

Usage:
    assignment = draw({"Aman": 10000, "Neha": 8000, ...}, exclusions=[("Aman", "Neha")])
    # assignment["Aman"] is the person Aman gives a gift to

    result = repair_dropout(assignment, "Neha", budgets, exclusions)
    result.assignment      # new assignment without Neha
    result.changed_givers  # only these people need to be told about a change
"""
from __future__ import annotations

import itertools
import random
from dataclasses import dataclass
from typing import Dict, Iterable, List, Optional, Set, Tuple

MIN_CYCLE = 3
MAX_CLUSTER = 5
DEFAULT_SLACK = 0.25  # how far from the cheapest cycle we may randomly pick (keeps the draw unpredictable)

Assignment = Dict[str, str]  # giver -> receiver
Budgets = Dict[str, float]


# ---------------------------------------------------------------- helpers
def _norm_excl(exclusions: Optional[Iterable[Iterable[str]]]) -> Set[frozenset]:
    return {frozenset(p) for p in (exclusions or [])}


def _edge_ok(a: str, b: str, excl: Set[frozenset]) -> bool:
    return a != b and frozenset((a, b)) not in excl


def _cycle_cost(order: Tuple[str, ...], budgets: Budgets) -> float:
    k = len(order)
    return sum(abs(budgets[order[i]] - budgets[order[(i + 1) % k]]) for i in range(k))


def _candidate_cycles(group: List[str], budgets: Budgets, excl: Set[frozenset]):
    """All valid cyclic orderings of `group` as (cost, order). Group is small (<=5)."""
    first, rest = group[0], group[1:]
    out = []
    for perm in itertools.permutations(rest):
        order = (first,) + perm
        k = len(order)
        if all(_edge_ok(order[i], order[(i + 1) % k], excl) for i in range(k)):
            out.append((_cycle_cost(order, budgets), order))
    return out


def _pick(cands, rng: random.Random, slack: float):
    """Pick randomly among cycles whose cost is within `slack` of the cheapest."""
    best = min(c[0] for c in cands)
    limit = best * (1 + slack) + 1e-9
    return rng.choice([c for c in cands if c[0] <= limit])


def _to_assignment(cycles: List[List[str]]) -> Assignment:
    out: Assignment = {}
    for cyc in cycles:
        k = len(cyc)
        for i, g in enumerate(cyc):
            out[g] = cyc[(i + 1) % k]
    return out


def _cycles(assignment: Assignment) -> List[List[str]]:
    seen: Set[str] = set()
    out: List[List[str]] = []
    for start in sorted(assignment):
        if start in seen:
            continue
        cyc, cur = [], start
        while cur not in seen:
            seen.add(cur)
            cyc.append(cur)
            cur = assignment[cur]
        out.append(cyc)
    return out


# ---------------------------------------------------------------- draw
def _cluster_cycles(ids, budgets, excl, rng, slack):
    """Split budget-sorted people into clusters of 3..5 (DP, minimum total budget gap)
    and build the best cycle inside each cluster."""
    n = len(ids)
    INF = float("inf")
    memo = {}

    def segment(j, i):
        if (j, i) not in memo:
            memo[(j, i)] = _candidate_cycles(ids[j:i], budgets, excl)
        return memo[(j, i)]

    best = [INF] * (n + 1)
    back = [None] * (n + 1)
    best[0] = 0
    for i in range(MIN_CYCLE, n + 1):
        for size in range(MIN_CYCLE, MAX_CLUSTER + 1):
            j = i - size
            if j < 0 or best[j] == INF:
                continue
            cands = segment(j, i)
            if not cands:
                continue
            c = best[j] + min(x[0] for x in cands)
            if c < best[i]:
                best[i], back[i] = c, j
    if best[n] == INF:
        return None
    cycles, i = [], n
    while i > 0:
        j = back[i]
        cycles.append(list(_pick(segment(j, i), rng, slack)[1]))
        i = j
    cycles.reverse()
    return cycles


def _fallback_single_cycle(ids, budgets, excl, rng, tries=3000):
    """If exclusions make clustering impossible, try one big random cycle."""
    n = len(ids)
    order = list(ids)
    best = None
    for _ in range(tries):
        rng.shuffle(order)
        if all(_edge_ok(order[k], order[(k + 1) % n], excl) for k in range(n)):
            c = _cycle_cost(tuple(order), budgets)
            if best is None or c < best[0]:
                best = (c, list(order))
    return [best[1]] if best else None


def draw(
    budgets: Budgets,
    exclusions: Optional[Iterable[Iterable[str]]] = None,
    seed: Optional[int] = None,
    slack: float = DEFAULT_SLACK,
    rng: Optional[random.Random] = None,
) -> Assignment:
    """Return {giver: receiver}. Raises ValueError if no valid draw exists."""
    rng = rng or random.Random(seed)
    excl = _norm_excl(exclusions)
    if len(budgets) < MIN_CYCLE:
        raise ValueError(f"Need at least {MIN_CYCLE} people, got {len(budgets)}")
    ids = sorted(budgets, key=lambda i: (budgets[i], i))
    cycles = _cluster_cycles(ids, budgets, excl, rng, slack)
    if cycles is None:
        cycles = _fallback_single_cycle(ids, budgets, excl, rng)
    if cycles is None:
        raise ValueError("No valid draw exists with these exclusions")
    return _to_assignment(cycles)


# ---------------------------------------------------------------- validation / metrics
def validate(assignment: Assignment, exclusions=None) -> bool:
    """Raise ValueError if the assignment breaks any rule, else return True."""
    excl = _norm_excl(exclusions)
    if set(assignment) != set(assignment.values()):
        raise ValueError("Not a permutation: someone gives/receives twice or never")
    for g, r in assignment.items():
        if g == r:
            raise ValueError(f"{g} is assigned to themselves")
        if frozenset((g, r)) in excl:
            raise ValueError(f"Excluded pair connected: {g} -> {r}")
    for cyc in _cycles(assignment):
        if len(cyc) < MIN_CYCLE:
            raise ValueError(f"Cycle too short (secret can leak): {cyc}")
    return True


def total_gap(assignment: Assignment, budgets: Budgets) -> float:
    """Sum of |giver budget - receiver budget|. Lower = fairer."""
    return sum(abs(budgets[g] - budgets[r]) for g, r in assignment.items())


# ---------------------------------------------------------------- dropout repair
@dataclass
class RepairResult:
    assignment: Assignment
    changed_givers: Set[str]
    strategy: str  # "reconnect" | "merge" | "redraw"


def _best_insertion(rest, others, budgets, excl, rng):
    """Splice the leftover chain `rest` into a gap u->v of another cycle.
    Only 2 givers change (u and rest[-1]). Returns merged cycles or None."""
    options = []
    r0, rl = rest[0], rest[-1]
    for ci, oc in enumerate(others):
        L = len(oc)
        for t in range(L):
            u, v = oc[t], oc[(t + 1) % L]
            if _edge_ok(u, r0, excl) and _edge_ok(rl, v, excl):
                delta = (
                    abs(budgets[u] - budgets[r0])
                    + abs(budgets[rl] - budgets[v])
                    - abs(budgets[u] - budgets[v])
                )
                options.append((delta, rng.random(), ci, t))
    if not options:
        return None
    _, _, ci, t = min(options)
    oc = others[ci]
    merged = oc[: t + 1] + rest + oc[t + 1:]
    return [c for k, c in enumerate(others) if k != ci] + [merged]


def repair_dropout(
    assignment: Assignment,
    dropout: str,
    budgets: Budgets,
    exclusions: Optional[Iterable[Iterable[str]]] = None,
    seed: Optional[int] = None,
    slack: float = DEFAULT_SLACK,
    rng: Optional[random.Random] = None,
) -> RepairResult:
    """Remove `dropout` and change as few assignments as possible.

    1. reconnect: predecessor -> successor        (1 giver changes)
    2. merge:     splice leftover chain into another cycle (2 givers change)
    3. redraw:    last resort, redraw everyone remaining
    """
    if dropout not in assignment:
        raise KeyError(f"{dropout} is not in the draw")
    rng = rng or random.Random(seed)
    excl = _norm_excl(exclusions)

    cycles = _cycles(assignment)
    own = next(c for c in cycles if dropout in c)
    others = [c for c in cycles if c is not own]
    k = own.index(dropout)
    rest = own[k + 1:] + own[:k]  # successor ... predecessor

    new_cycles, strategy = None, ""
    if len(rest) >= MIN_CYCLE and _edge_ok(rest[-1], rest[0], excl):
        new_cycles, strategy = others + [rest], "reconnect"
    else:
        merged = _best_insertion(rest, others, budgets, excl, rng) if others else None
        if merged is not None:
            new_cycles, strategy = merged, "merge"

    if new_cycles is not None:
        new_assignment = _to_assignment(new_cycles)
    else:
        remaining = {i: budgets[i] for i in assignment if i != dropout}
        new_assignment = draw(remaining, excl, slack=slack, rng=rng)
        strategy = "redraw"

    changed = {g for g, r in new_assignment.items() if assignment[g] != r}
    return RepairResult(new_assignment, changed, strategy)


# ---------------------------------------------------------------- demo
if __name__ == "__main__":
    friends = {
        "Aman": 10000, "Neha": 8000, "Kabir": 5000, "Riya": 5000, "Binit": 3000,
        "Rahul": 2500, "Priya": 2000, "Sameer": 1000, "Tina": 800, "Dev": 500,
    }
    couples = [("Aman", "Neha")]
    a = draw(friends, couples, seed=7)
    validate(a, couples)
    print("DRAW")
    for cyc in _cycles(a):
        print("  cycle:", " -> ".join(cyc), "->", cyc[0])
    print("  total budget gap:", total_gap(a, friends))

    res = repair_dropout(a, "Rahul", friends, couples, seed=7)
    validate(res.assignment, couples)
    print("\nRahul drops out ->", res.strategy)
    print("  only these givers changed:", sorted(res.changed_givers))
    print("  everyone else keeps their secret:", len(res.assignment) - len(res.changed_givers))
