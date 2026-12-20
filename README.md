# KrisKart — Budget-Fair Secret Santa on AWS

**Live Demo:** https://kriskart.amplify.app

**KrisKart** is a serverless festive gifting web app built for **AWS WinterHacks**. It combines a winter gift storefront with a **privacy-first Secret Santa** experience powered by **budget-fair cycle matching**, **minimal dropout repair**, **smart budget bundles**, and **hidden-address checkout**.

---

## Key Features

- **Shareable Group Invite Links**: Create a Secret Santa group and share a one-tap invite link (`/#/home?join=CODE`) that pre-fills the group code for friends joining from any phone or laptop.
- **Budget-Fair Cycle Matching (`backend/matching.py`)**: Matches members into fair giving cycles so gifting budgets stay balanced while strictly respecting no-self-match, no-mutual-pair, and organizer-defined exclusions (couples/siblings).
- **Minimal Late-Dropout Repair**: If a member drops out after the draw, only the affected 1–2 assignments are repaired — everyone else's secret match stays untouched.
- **Strict Privacy by Design**:
  - Street addresses, PIN codes, phone numbers, token hashes, other members' budgets, and the full assignment map are **never** returned in API responses.
  - Each participant only sees their own assigned giftee's nickname, city, and wish clue.
- **Smart Gift Bundles (`backend/bundles.py`)**: Recommends top gift combos under the giver's budget with match percentage and savings calculation.
- **Zero-Trust Server Pricing**: `PUT /cart` and `POST /checkout` always recompute totals directly from the server-side catalog (`backend/catalog.py`). Over-budget orders show a clear soft warning without blocking checkout.
- **Festive, Responsive UI**:
  - Clean Snow White e-commerce storefront (`Storefront`, `Secret Santa Gifting Shop`, `Checkout`, `Add address details`) with studio photography across 24 products (including spiritual gifts like *Bhagavad Gita As It Is*, *Tulsi Japa Mala*, *Gomukhi Bead Bag*, and *Tilak Set*).
  - Cozy candlelit Secret Santa game flow (`Home`, `GroupsHub`, `Lobby`, `Reveal`) featuring a hanging signboard with scroll-driven spotlight, embossed parchment group cards, frosted glassmorphism, interactive snowfall canvas, and Lottie animations.
  - Persistent carts (`localStorage` + DynamoDB) and refresh-safe URL hash routing.

---

## Architecture

```mermaid
flowchart LR
    U[User Browser<br/>Mobile / Desktop] -->|HTTPS| FE[React + Vite Frontend<br/>AWS Amplify / S3]
    FE -->|REST JSON + X-Member-Token| APIGW[Amazon API Gateway<br/>HTTP API]
    APIGW --> LMB[AWS Lambda<br/>Python 3.12 Router]
    LMB --> MATCH[matching.py<br/>Cycle Match & Repair]
    LMB --> BUNDLE[bundles.py<br/>Smart Gift Combos]
    LMB --> CAT[catalog.py<br/>24 Products / Pricing]
    LMB -->|Least-Privilege IAM| DDB[(Amazon DynamoDB<br/>Single-Table: kriskart)]
```

### AWS Services Used (ap-south-1)

| Service | Purpose | Why Chosen |
|---|---|---|
| **Amazon API Gateway (HTTP API)** | Public REST endpoint with CORS (`GET, POST, PUT, DELETE, OPTIONS`) | Low latency, pay-per-request, built-in routing |
| **AWS Lambda (Python 3.12)** | Single-router serverless backend + matching/bundle engines | Zero idle cost, instant scaling, free tier friendly |
| **Amazon DynamoDB** | Single-table storage (`PK`/`SK`, `PAY_PER_REQUEST`) for groups, hashed member tokens, profiles, exclusions, assignments, carts, and orders | Serverless NoSQL, predictable single-digit ms reads |
| **AWS IAM** | Dedicated least-privilege execution role (`GetItem, PutItem, UpdateItem, DeleteItem, Query` on `kriskart` table ARN only) | Follows security best practices |
| **AWS Amplify Hosting** | Continuous HTTPS deployment from GitHub `main` | Automatic rebuilds on push + free TLS |

---

## Project Structure

```text
kriskart/
├── backend/
│   ├── matching.py        # Budget-fair cycle draw & minimal dropout repair
│   ├── catalog.py         # 24 winter & spiritual products + keyword mapper
│   ├── bundles.py         # Budget-aware gift bundle recommender
│   ├── store.py           # DynamoDB single-table access + SHA-256 token hashing
│   ├── handler.py         # AWS Lambda HTTP router & privacy-safe responses
│   ├── build.sh           # Packages kriskart-api.zip for Lambda deployment
│   └── test_*.py          # 27 unit tests (matching, bundles, store, handler)
└── frontend/
    ├── public/assets/     # Optimized images, signboard, Lottie animations
    ├── public/products/   # Studio product photography
    └── src/
        ├── api.js         # API client, saved multi-session & cart persistence
        ├── App.jsx        # Refresh-safe hash router
        └── components/    # Storefront, Home, GroupsHub, Lobby, Reveal, Shop, Checkout
```

---

## Local Development

### 1. Run Backend Unit Tests
```bash
cd backend
python3 -m unittest -v
```
*(Runs all 27 unit tests covering matching fairness, exclusions, dropout repair, bundle scoring, DynamoDB mock store, and API privacy.)*

### 2. Run Frontend Locally
```bash
cd frontend
cp .env.example .env   # Set VITE_API_URL to your API Gateway URL
npm install
npm run dev
```

### 3. Build Frontend for Production
```bash
cd frontend
npm run build
```

---

## Demo Flow (Quick Walkthrough)

1. Open the storefront and click **Play** on the Secret Santa card.
2. Click **Load 10-Friend Demo Group** (creates Bharadwaj, Krishna, Radha, Ram, Sita, Lakshmi, Narayan, Rukmini, Shyam, and Lakshman with sample couple exclusions).
3. Click **Match Santas** to run the budget-fair cycle draw.
4. Use the **View as** switcher to verify each member only sees their own assigned giftee.
5. Run **Simulate Late Dropout** on a member to verify minimal repair (only affected assignments change).
6. Tap **Buy gift now** -> explore **Best Bundles** -> **Checkout** -> **Place Order** with masked delivery confirmation.

---

## Honest Limitations (Hackathon Scope)

- **Authentication**: Uses cryptographically hashed bearer member tokens (`SHA-256` stored in DynamoDB) rather than OTP/OAuth so judges and friends can join in one click. Production deployments should add Amazon Cognito or OAuth.
- **Payments & Logistics**: UPI/Card payment selection and delivery dispatch confirmations are simulated for the demo (server-side pricing is still strictly validated in Lambda).
- **Saved Personal Addresses**: Stored in browser `localStorage` for quick checkout testing, while Secret Santa recipient addresses are persisted in DynamoDB and never exposed to the giver.
