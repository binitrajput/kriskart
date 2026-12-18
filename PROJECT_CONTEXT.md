# KrisKart: full project context (read this first, every session)

> Tagline: Secret Santa with budget-fair matching and a hidden-address checkout.
> One-liner: friends join a group, set their own gift budget and needs, get a secret draw where nobody can guess their Santa, then shop for their person in an Amazon-style store and check out to an address they never see.

## 0. How the AI agent must work with me

- I am a solo student, a beginner on AWS, and I can read and edit React and Python but I cannot write everything from scratch. Keep code **small, simple and commented**.
- After every change, tell me in 3-5 lines: what changed, which files, how to run or test it. I must be able to explain every part in a 3-minute demo video and in an Amazon interview.
- Build **one small step at a time** and make it work before the next. Never generate the whole app at once.
- Do not rewrite `backend/matching.py` or `backend/test_matching.py`. They are finished and tested (13 tests). Only import and call them.
- Do not add libraries without asking. Backend: Python standard library + `boto3` only. Frontend: React + Vite, plain CSS (no UI framework needed).
- Never create paid or heavy AWS resources: no EC2, RDS, NAT Gateway, SageMaker, OpenSearch. Never put secrets, keys or the AWS account id in code or commits. `.env` stays out of git.
- If something is ambiguous, pick the simplest option, say what you picked, and continue.

## 1. Hackathon facts (AWS WinterHacks by WeMakeDevs)

- Online, India. **Starts Thu Dec 17, 8 AM IST. Submission closes Sun Dec 20, midnight IST.** Target: submit by Sunday 9-10 PM.
- Solo entry. I am a verified student, final year (batch 2027), so I am eligible for the Amazon fast-track interview (top 10 students; a prize win is not required, terms apply).
- Prizes: 8 teams get AWS credits. 1st $3,000, 2nd-8th $1,000 each. Certificate for everyone who submits.
- Submission = **public GitHub repo + writeup + demo video under 3 minutes**. There is **no live demo**: the video is all the judges see.
- Using AWS services or AWS open-source projects is **mandatory to win a prize**. Show where AWS fits in the video.
- Judging: (1) Idea and impact, (2) Built on AWS, (3) Design and usability, (4) Execution (it must work: "one feature that runs beats five that almost do"), (5) Demo video.
- The organizers' idea list contains "Secret Santa, Sorted" (hard part: a valid draw with off-limits pairs, then handling a late dropout without revealing assignments). Many people will build a basic version, so our edge is depth on the hard parts plus the Amazon-style hidden-address checkout.

## 2. Product scope

**Must have (demo fails without these)**
1. Create group, join with group code + nickname (no passwords, no Cognito).
2. Each member sets: gift budget (their own limit), needs (e.g. winter jacket, speaker), likes (e.g. cricket, music), delivery address (private).
3. Organizer can mark excluded pairs (couples/siblings), then runs the **draw**.
4. Budget-fair draw with secrecy (cycles of at least 3). Each member sees only who they give to.
5. **Dropout repair** that changes as few assignments as possible.
6. Shop page for the receiver: sticky budget bar, product sections by need/like, **best bundles under budget** ("You saved Rs 500"), cart.
7. **Hidden-address checkout**: the order ships to the receiver's saved address, but the address is never sent to the buyer. The UI shows only "Delivering to Krishna, Mumbai (verified)".

**Nice to have, only after all Must items work end to end and are deployed**
- Cognito login instead of group code + token.
- AWS Strands Agents "gift concierge" that writes a one-line "why this fits" for the bundle already computed by the optimizer (see section 8). Must have a plain template fallback.
- S3 for product images.

**Out of scope (do not build)**: real payments, real Amazon integration, real shipping, email/SMS, user accounts with passwords, admin dashboards, anything needing a paid service.

## 3. Architecture

```
React (Vite)  ->  API Gateway (HTTP API)  ->  ONE Python Lambda (router)  ->  DynamoDB (one table)
      |
  Amplify Hosting (frontend)
```

- Region: **ap-south-1 (Mumbai)** for everything.
- One Lambda `kriskart-api` routes by HTTP method + path. One DynamoDB table `kriskart`.
- Lambda role: least privilege, only `GetItem, PutItem, UpdateItem, DeleteItem, Query` on the `kriskart` table (not FullAccess).
- API Gateway: CORS enabled for the frontend origin and `http://localhost:5173`, headers `Content-Type, X-Member-Token`.
- Env vars: Lambda `TABLE_NAME=kriskart`. Frontend `VITE_API_URL=<api gateway url>` in `frontend/.env` (not committed).
- Existing practice resources `krishna-1` (Lambda) and `Krishna-2` (table) are throwaway practice. Do not reuse them. New resources are named `kriskart-*`. The practice API is open to the internet, so delete it before submitting.
- Billing alert is already set. Keep everything inside the free tier.

## 4. Repo layout

```
kriskart/
  PROJECT_CONTEXT.md
  README.md                 (writeup: problem, architecture diagram, AWS usage, how to run)
  .gitignore
  backend/
    matching.py             DONE, do not rewrite
    test_matching.py        DONE
    catalog.py              20 hardcoded products
    bundles.py              bundle optimizer (section 8)
    store.py                DynamoDB read/write helpers
    handler.py              Lambda entry point + router
    test_bundles.py
    build.sh                zips backend files for upload
  frontend/
    (React + Vite app)
```

## 5. matching.py API (already finished, tested, pure Python)

```python
draw(budgets: dict[str, float], exclusions: list[tuple[str, str]] | None = None, seed=None) -> dict[str, str]
    # returns {giver_id: receiver_id}. Every chain is a cycle of >= 3 people (no mutual pairs),
    # similar budgets end up in the same cycle, excluded pairs are never connected.
    # raises ValueError if fewer than 3 people or no valid draw exists.

repair_dropout(assignment, dropout_id, budgets, exclusions=None, seed=None) -> RepairResult
    # RepairResult.assignment      new {giver: receiver} without the dropout
    # RepairResult.changed_givers  set of givers whose receiver changed (usually 1-2 people)
    # RepairResult.strategy        "reconnect" | "merge" | "redraw"
    # raises KeyError if dropout is not in the draw, ValueError if fewer than 3 would remain.

validate(assignment, exclusions=None) -> True   # raises ValueError if any rule is broken
total_gap(assignment, budgets) -> float         # sum of |giver budget - receiver budget|
```

IDs are member ids (strings). Always call `validate` after `draw` and `repair_dropout` before saving.

## 6. DynamoDB: one table `kriskart` (PK string, SK string, on-demand billing)

| PK | SK | Fields |
|---|---|---|
| `GROUP#<code>` | `META` | name, status (`open` or `drawn`), organizerId, exclusions (list of [idA, idB]), createdAt |
| `GROUP#<code>` | `MEMBER#<memberId>` | nickname, budget, needs[], likes[], address {line, city, pin}, tokenHash, active (bool), changed (bool) |
| `GROUP#<code>` | `ASSIGN#<giverId>` | receiverId |
| `GROUP#<code>` | `CART#<giverId>` | items [{productId, qty}] |
| `GROUP#<code>` | `ORDER#<giverId>` | items, total, receiverId, status, createdAt |

- Group code: 6 chars, uppercase letters and digits without confusing ones (no 0/O/1/I).
- Member id: short random id. Token: `secrets.token_urlsafe(24)`, returned once, stored only as a SHA-256 hash.
- Read a whole group with one `Query` on `PK = GROUP#<code>`.

## 7. API contract (single Lambda, JSON, header `X-Member-Token` for member routes)

| Route | Who | Does |
|---|---|---|
| `POST /group` `{name, nickname}` | anyone | creates group, creator becomes organizer. Returns `{groupCode, memberId, token}` |
| `POST /join` `{groupCode, nickname}` | anyone | adds member. Returns `{memberId, token}` |
| `PUT /profile` `{budget, needs, likes, address}` | member | saves own profile. Validates budget > 0 |
| `GET /group` | member | public group view: name, status, members as `{id, nickname, profileComplete}`. **No budgets, no addresses** |
| `POST /exclusions` `{a, b}` | organizer | adds an off-limits pair. Only while status is `open` |
| `POST /draw` | organizer | needs >= 3 members with complete profiles. Calls `draw`, `validate`, saves assignments, sets status `drawn` |
| `POST /dropout` `{memberId}` | organizer | calls `repair_dropout`, saves, marks `changed=true` on givers whose receiver changed, sets dropout `active=false`. Returns only `{strategy, changedCount}` |
| `GET /my-assignment` | member | returns `{receiver: {nickname, needs, likes, city}, yourBudget, changed}`. Never the address |
| `GET /products` | member | catalog |
| `GET /bundles` | giver after draw | best bundles for my receiver within my budget (section 8) |
| `PUT /cart` `{items}` | giver | saves cart. Server recomputes the total from the catalog and rejects it if it is over budget |
| `POST /checkout` | giver | creates the order to the receiver's saved address. Returns `{status, total, saved, deliveringTo: "Krishna, Mumbai (verified)"}` |
| `POST /demo/seed` | anyone | creates a demo group with the 10 sample friends (below) so the video can start instantly. Disable or remove after submission |

Errors: JSON `{error: "message"}` with 400/401/403/404. Wrong or missing token = 401. Non-organizer on an organizer route = 403.

## 8. Privacy and security rules (the signature feature, do not break)

1. The receiver's **address is never in any API response**. Only first-name + city for the "Delivering to" line. Add a test that fails if any response JSON contains the address line or pin.
2. **Never return the full assignment map** to any client, not even to the organizer. A giver sees only their own receiver. The organizer cannot see who is whose Santa either.
3. Budgets of other members are never exposed. The giver sees only their own budget and a derived "saved" amount.
4. The server trusts nothing from the client: recompute cart totals and enforce the budget in the Lambda.
5. Tokens are stored hashed. Keep CORS limited to known origins. Validate and length-limit all inputs (nickname, lists, address).
6. No secrets in git. No account id in screenshots or the README.

## 9. Gift bundle optimizer (`bundles.py`, plain algorithm, no AI needed)

- Input: receiver needs[] and likes[], giver budget, catalog. Each product has `id, name, price, category, tags[], emoji`.
- Goal: choose at most one product per needed category (and optionally one extra "like" product) to maximize score with `total <= budget`. Small knapsack: brute force over the few candidates per category is fine.
- Score: +10 per need covered, +3 per liked tag matched, tiny tie-break preferring a total closer to the budget.
- Return the top 3 bundles as `{items, total, saved: budget - total, matchPercent}`.
- Optional AI layer (only at the very end): a Strands Agents call that takes an already chosen bundle and returns one friendly sentence, "why this fits". If it errors or is slow, return a template sentence. The optimizer stays the source of truth, the AI only explains.

## 10. Catalog (`catalog.py`): 20 hardcoded winter-themed products

Categories: winter-jacket, thermals, gloves-cap, speaker, earbuds, cricket-gear, books, spiritual, kitchen, desk, skincare, snacks. Prices from about Rs 300 to Rs 2,500, spread so bundles in the Rs 500-10,000 budget range always exist. Use emojis as images (no S3 needed). Make sure every common need word (jacket, speaker, bat, gloves, book, diary, candle, mug) maps to a category.

## 11. Demo data (for `POST /demo/seed` and the video)

Budgets (Rs): Krishna 10000, Radha 8000, Ram 5000, Sita 5000, Bharadwaj 3000, Lakshmi 2500, Narayan 2000, Rukmini 1000, Shyam 800, Lakshman 500.
Exclusions: (Krishna, Radha), (Krishna, Rukmini), (Ram, Sita), (Lakshmi, Narayan). Bharadwaj has no partner/exclusion. Krishna needs a winter jacket and a speaker, likes music and spiritual (his shopping page is the video centerpiece). The demo script drops Shyam after the draw to show the repair.

## 12. Frontend screens (React, mobile friendly, Amazon-like look but our own branding "KrisKart", never use the Amazon name or logo)

1. **Home**: top bar, a poster carousel with a "KrisKart Secret Santa" banner, buttons Create group and Join with code.
2. **Lobby**: group code to share, member list with "profile done" ticks, my profile form (budget, needs, likes, address), organizer-only exclusions picker and **Draw** button, and a "Load demo group" button.
3. **Reveal**: "You are Secret Santa for Krishna" with a small reveal animation, his needs/likes, and a "changed" banner if my assignment was repaired.
4. **Shop**: sticky budget bar (limit, in cart, remaining), "Best bundles" row with "You saved Rs X" and one-click add, product sections by need/like, over-budget items tagged, cart drawer.
5. **Checkout**: order summary and the line "Delivering to Krishna, Mumbai (verified) 🔒 Address hidden for privacy", place order, confirmation screen.
6. Keep the design clean and consistent (red/green festive accent, big readable buttons). Store the token and ids in `localStorage`. Handle loading and error states (a demo that shows a blank screen loses points).

## 13. Build order (stop and test after each step)

1. Project skeleton, `.gitignore`, repo, tests pass (`python -m unittest -v` inside `backend/`).
2. `catalog.py`, `bundles.py` + tests (local, no AWS).
3. DynamoDB table `kriskart` + `store.py` helpers.
4. `handler.py`: `/group`, `/join`, `/profile`, `/group`, `/exclusions`, `/draw`, `/my-assignment` (test locally with a small script, then deploy).
5. Deploy the Lambda + HTTP API + CORS, test with the browser/curl.
6. Frontend: Home, Lobby, Reveal wired to the API.
7. `/products`, `/bundles`, `/cart`, `/checkout` + Shop and Checkout screens (hidden address test).
8. `/dropout` + UI to demonstrate it. `/demo/seed`.
9. Deploy the frontend on Amplify Hosting (or S3 static). Test the live URL on a phone.
10. Polish, README with architecture diagram, record the video, submit.
11. Only if time remains: Strands concierge, Cognito.

Target schedule: Thu night steps 1-4, Fri steps 5-8, Sat steps 9 + polish, Sun morning record the video, submit by 9-10 PM.

## 14. Definition of done

- The public URL works on a phone from a fresh browser: create group, 10 members via demo seed, draw, view assignment, shop, checkout, see "Delivering to ... (verified)".
- Dropout demo shows "only 2 assignments changed, the other secrets are untouched".
- A test proves no API response contains an address.
- README has: problem, who it is for, architecture diagram, which AWS services and why (Lambda, API Gateway, DynamoDB, Amplify, optionally Strands/Cognito), how to run locally, honest limitations (fake catalog, simulated payment).

## 15. Demo video (under 3 minutes, shows what it does, who it is for, where AWS fits)

- 0:00-0:20 Problem: Secret Santa among friends is awkward (budgets differ, you must guess gifts, addresses are private).
- 0:20-1:00 Create a group, 10 friends with different budgets, draw. Show the cycles idea in one slide: no pairs, similar budgets together.
- 1:00-1:45 Shop for Krishna: needs, sticky budget bar, best bundle, "You saved Rs 500", checkout with the hidden address.
- 1:45-2:15 Dropout: Shyam leaves, only two assignments change, everyone else stays secret.
- 2:15-2:45 AWS architecture slide: React on Amplify, API Gateway, Lambda (matching engine), DynamoDB; mention the serverless scaling honestly (no Amazon-scale claims).
- 2:45-3:00 Close: who it is for, tagline.