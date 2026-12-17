import random
import unittest

from matching import _cycles, draw, repair_dropout, total_gap, validate

FRIENDS = {
    "Aman": 10000, "Neha": 8000, "Kabir": 5000, "Riya": 5000, "Binit": 3000,
    "Rahul": 2500, "Priya": 2000, "Sameer": 1000, "Tina": 800, "Dev": 500,
}
COUPLES = [("Aman", "Neha"), ("Binit", "Priya")]


class DrawTests(unittest.TestCase):
    def test_valid_for_many_seeds(self):
        for seed in range(100):
            a = draw(FRIENDS, seed=seed)
            self.assertTrue(validate(a))
            self.assertEqual(set(a), set(FRIENDS))

    def test_no_mutual_pairs(self):
        for seed in range(100):
            a = draw(FRIENDS, seed=seed)
            for g, r in a.items():
                self.assertNotEqual(a[r], g, "mutual pair would reveal the Santa")

    def test_budget_fairness_beats_random(self):
        rng = random.Random(0)
        ids = list(FRIENDS)
        gaps = []
        for _ in range(200):
            rng.shuffle(ids)
            order = list(ids)
            rand_assign = {order[i]: order[(i + 1) % len(order)] for i in range(len(order))}
            gaps.append(total_gap(rand_assign, FRIENDS))
        baseline = sum(gaps) / len(gaps)
        ours = total_gap(draw(FRIENDS, seed=1), FRIENDS)
        self.assertLess(ours, baseline * 0.5)

    def test_exclusions_respected(self):
        for seed in range(100):
            a = draw(FRIENDS, COUPLES, seed=seed)
            validate(a, COUPLES)

    def test_many_group_sizes(self):
        rng = random.Random(3)
        for n in range(3, 31):
            budgets = {f"p{i}": rng.choice([500, 1000, 2000, 5000, 10000]) for i in range(n)}
            validate(draw(budgets, seed=n))

    def test_too_few_people(self):
        with self.assertRaises(ValueError):
            draw({"a": 1, "b": 2})

    def test_impossible_exclusions(self):
        with self.assertRaises(ValueError):
            draw({"a": 1, "b": 2, "c": 3}, [("a", "b")])

    def test_seed_reproducible(self):
        self.assertEqual(draw(FRIENDS, seed=5), draw(FRIENDS, seed=5))


class DropoutTests(unittest.TestCase):
    def test_every_member_can_drop_with_tiny_change(self):
        for seed in range(20):
            a = draw(FRIENDS, COUPLES, seed=seed)
            for d in FRIENDS:
                r = repair_dropout(a, d, FRIENDS, COUPLES, seed=seed)
                validate(r.assignment, COUPLES)
                self.assertNotIn(d, r.assignment)
                self.assertNotIn(d, r.assignment.values())
                self.assertEqual(len(r.assignment), len(FRIENDS) - 1)
                self.assertLessEqual(len(r.changed_givers), 2)
                for g in r.assignment:
                    if g not in r.changed_givers:
                        self.assertEqual(r.assignment[g], a[g])

    def test_reconnect_changes_one_giver(self):
        budgets = {"a": 100, "b": 110, "c": 120, "d": 130}  # one cycle of 4
        a = draw(budgets, seed=1)
        r = repair_dropout(a, "a", budgets, seed=1)
        self.assertEqual(r.strategy, "reconnect")
        self.assertEqual(len(r.changed_givers), 1)
        validate(r.assignment)

    def test_small_cycle_is_merged(self):
        budgets = {"a": 100, "b": 110, "c": 120, "d": 5000, "e": 5100, "f": 5200}  # two 3-cycles
        a = draw(budgets, seed=1)
        self.assertEqual(sorted(len(c) for c in _cycles(a)), [3, 3])
        r = repair_dropout(a, "a", budgets, seed=1)
        self.assertEqual(r.strategy, "merge")
        self.assertEqual(len(r.changed_givers), 2)
        self.assertEqual(len(_cycles(r.assignment)), 1)
        validate(r.assignment)

    def test_three_people_dropout_impossible(self):
        budgets = {"a": 1, "b": 2, "c": 3}
        a = draw(budgets, seed=1)
        with self.assertRaises(ValueError):
            repair_dropout(a, "a", budgets, seed=1)

    def test_unknown_dropout(self):
        a = draw(FRIENDS, seed=1)
        with self.assertRaises(KeyError):
            repair_dropout(a, "Nobody", FRIENDS)


if __name__ == "__main__":
    unittest.main()
