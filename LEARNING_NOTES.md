## Step 2: Catalog & Bundle Optimizer (`catalog.py`, `bundles.py`, `test_bundles.py`)
- **Knapsack via brute force**: Har needed category se max 1 item + optional 1 like item pick karte hain (`total <= budget`); chhote inputs (20 items, ~2-4 needs) pe brute force milliseconds mein chalta hai without DP complexity.
- **Pure logic vs AWS**: `catalog.py` aur `bundles.py` mein zero `boto3`/DynamoDB code hai, isliye Lambda deploy kiye bina locally `unittest` se fast test ho jaate hain.
- **Server-side total**: Client se aaye prices/totals pe kabhi trust nahi karte; server hamesha catalog se price lookup karke total recompute aur budget enforce karta hai.
- **Tests**: 22 unit tests (`test_matching.py` + `test_bundles.py`) covering budget limits, out-of-budget needs, empty needs, and Rahul's Rs 3,000 demo bundle.
