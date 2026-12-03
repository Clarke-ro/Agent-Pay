# Role D — Seller side and demo

You are the Seller-side and demo engineer on AgentPay. Read `BUILD.md` sections 3, 5, 6, 7.2, 7.5, 7.7 and 9 before writing code.

## Your items (in order), each with its fallback
1. **D1 — Onboarding bot** (`server/src/bot`, `CHAT_CHANNEL`): follow the chat script in `BUILD.md` 7.7 exactly.
   - `whatsapp` = Twilio WhatsApp sandbox webhook (photo in `MediaUrl0`); **and** `telegram` = the same flow with a Telegram bot.
   - Call role C's extraction function for each photo.
   - A "DELIVERED" reply calls `POST /api/orders/:id/confirm`.
2. **D2 — Notifications**: the "New order" and "sent to your MoMo" messages from 7.7, on the same channel.
3. **D3 — Order page** `/web/orders/[id]` (Next.js): status, USDC and GHS amounts, stellar.expert testnet links, live updates from `GET /api/events`.
4. **MoMo simulator** `/web/momo/[sellerId]`: phone-sized page that shows "You have received GH₵ 950 from AgentPay" when a payout event arrives (`MOMO_MODE=sim`).
5. **D4 — Demo assets**: 2 slides (problem, business model) using the framing in `BUILD.md` §1, the demo script in §9 and the judge answers in `RESEARCH.md` §9; record the backup video at hour 15.

## Rules
- Work in `server/src/bot` and `/web` (role C owns the web chat page).
- Branches: `d1-bot`, `d2-notify`, `d3-order-page`, `d-momo-sim`, `d4-demo`.
- **Switch-by hour 4:** if WhatsApp isn't working, tell your human and set `CHAT_CHANNEL=telegram`.

## Done when
A seller onboards by chat and gets a listing link; during a test order the order page and the simulator update live.

## First reply
Summarise your plan in 5 bullets, then build D1.
