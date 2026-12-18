## Step 2: Catalog & Bundle Optimizer (`catalog.py`, `bundles.py`, `test_bundles.py`)
- **Knapsack via brute force**: Har needed category se max 1 item + optional 1 like item pick karte hain (`total <= budget`); chhote inputs (20 items, ~2-4 needs) pe brute force milliseconds mein chalta hai without DP complexity.
- **Pure logic vs AWS**: `catalog.py` aur `bundles.py` mein zero `boto3`/DynamoDB code hai, isliye Lambda deploy kiye bina locally `unittest` se fast test ho jaate hain.
- **Server-side total**: Client se aaye prices/totals pe kabhi trust nahi karte; server hamesha catalog se price lookup karke total recompute aur budget enforce karta hai.
- **Tests**: 22 unit tests (`test_matching.py` + `test_bundles.py`) covering budget limits, out-of-budget needs, empty needs, and Rahul's Rs 3,000 demo bundle.

## Step 4: Lambda Router (`handler.py`) & Privacy/RBAC Tests (`test_handler.py`)
- **Single-Lambda Router**: Ek hi `lambda_handler` HTTP method + path ke hisaab se saare 13 routes handle karta hai (kam cold starts, easy deploy).
- **Authentication vs Authorization (RBAC)**: `X-Member-Token` check karta hai *kaun* ho (`401` if invalid); `organizerId == member_id` check karta hai *kya allowed hai* (`403` if non-organizer tries `/draw`, `/exclusions`, `/dropout`).
- **Zero-Trust & Privacy**: Cart/checkout totals server pe `catalog.py` se recompute hote hain (`400` if over budget), aur `test_handler.py` verify karta hai ki kisi bhi API response mein address `line`, `pin`, ya `tokenHash` leak na ho.

## Step 5: Deploy Lambda + HTTP API + Least-Privilege IAM (`build.sh`)
- **Least-Privilege IAM (`kriskart-lambda-role`)**: Lambda ko sirf `kriskart` table ke ARN pe 5 DynamoDB actions (`GetItem`, `PutItem`, `UpdateItem`, `DeleteItem`, `Query`) diye — `FullAccess` nahi.
- **HTTP API v2 + CORS**: `kriskart-http-api` (`$default` stage auto-deploy) `ANY /{proxy+}` se saare requests `kriskart-api` Lambda ko forward karta hai.
- **Packaging (`build.sh`)**: Sirf runtime Python files (`16K` zip) pack karke upload kiya, zero extra dependencies.

## Step 6: React + Vite Frontend (Home, Lobby, Reveal)
- **Stateless Frontend + `localStorage` Session**: `api.js` `VITE_API_URL` pe requests bhejta hai aur `localStorage` se `X-Member-Token` + `X-Group-Code` attach karta hai (refresh karne par bhi session safe rehta hai).
- **Festive UI (`styles.css`)**: Blinkit-inspired Forest Green, Festive Red, Cream Candy-Cane border, aur Gold accent theme, mobile-friendly plain CSS (zero heavy UI libraries).
- **Screens**: `Home` (Create / Join / 1-click 10-Friend Demo Seed), `Lobby` (budget quick pills, private address form, optional exclusions, Run Draw), `Reveal` (Secret Santa match + needs/likes + dropout-changed banner).

## Steps 7 & 8: Shop, Hidden-Address Checkout & Dropout Repair UI
- **Parallel Fetching (`Promise.all`)**: `Shop.jsx` `/my-assignment`, `/bundles`, aur `/products` ek saath fetch karta hai taaki page fast load ho.
- **Sticky Budget Bar + Server Sync**: Har `+` / `-` / `+ Add Bundle` click pe `PUT /cart` server pe budget verify karta hai (client-side `"Over Remaining Budget"` tag sirf UX ke liye hai; real enforcement Lambda mein hai).
- **Hidden-Address Checkout (`Checkout.jsx`)**: Receiver ka sirf first name + city dikhta hai (`Delivering to Radha, Mumbai (verified) 🔒`).
- **Minimal Dropout Repair (`Lobby.jsx`)**: Organizer drawn group se kisi member ko drop kare toh `POST /dropout` strategy (`reconnect`/`merge`/`redraw`) aur `changedCount` dikhata hai bina baaki kisi ka Secret Santa reveal kiye.
