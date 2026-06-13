# ✦ Proposable

An end-to-end proposal generation platform. Sign in, describe what you need in a
sentence or two, and **Google Gemini** drafts a polished, client-ready
proposal. Share one link — your client reviews it, **signs** it, and **pays** it
(via Stripe), then gets a delightful success moment. No login required for
clients.

---

## ✨ Features

- **AI generation** — a short brief becomes a complete, structured proposal
  (cover, executive summary, scope, timeline, pricing, terms) using
  `gemini-2.5-flash` (free tier) with structured JSON output.
- **Dashboard** — list, edit, and manage every proposal you create.
- **Live editor** — tweak any section, pricing line item, or terms with an
  instant preview before sending.
- **Shareable public pages** — each proposal gets an unguessable URL
  (`/p/<id>`) that anyone can open — no auth.
- **E-signature** — clients sign by drawing or typing their name.
- **Stripe payments** — clients pay right after signing via Stripe Checkout.
- **Success animation** — confetti + an animated checkmark once signed & paid.
- **Supabase Auth + Postgres** with Row Level Security.

## 🧱 Tech stack

Next.js 16 (App Router) · TypeScript · Tailwind v4 · Supabase (Auth + DB) ·
Stripe · Google Gemini (`@google/generative-ai`) · Framer Motion (`motion`) ·
canvas-confetti

---

## 🚀 Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Supabase (Auth + Database)

You already have a project. From **Project Settings → API**, copy the Project
URL, the `anon` public key, and the `service_role` key.

1. Open the **SQL Editor** and run the contents of [`supabase/schema.sql`](supabase/schema.sql).
   This creates the `proposals` table, indexes, an `updated_at` trigger, and RLS
   policies (owners manage their own rows; the public page/webhook use the
   service-role key server-side).
2. **Auth → URL Configuration**: set **Site URL** to `http://localhost:3000`
   (and your production URL later). Add `http://localhost:3000/auth/callback`
   to **Redirect URLs** (needed for magic-link / email-confirmation sign-in).
3. *(Optional, for instant local testing)* **Auth → Providers → Email**: turn
   **off** "Confirm email" so password sign-up logs you in immediately. Leave it
   on in production.

### 3. Google Gemini (AI)

Create a **free** API key at
[aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey).
The generator uses `gemini-2.5-flash` by default (configurable via
`GEMINI_MODEL`).

### 4. Stripe (payments)

From the Stripe Dashboard (test mode) copy your **Secret key** and
**Publishable key**. For the webhook, run the Stripe CLI locally:

```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

It prints a `whsec_…` signing secret — use it for `STRIPE_WEBHOOK_SECRET`.
(The app also confirms payment on redirect, so payments work in local dev even
without the webhook — but the webhook is the production source of truth.)

### 5. Environment variables

Fill in [`.env.local`](.env.local) (see [`.env.example`](.env.example) for
descriptions):

```bash
NEXT_PUBLIC_SITE_URL=http://localhost:3000

NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...

GEMINI_API_KEY=...
GEMINI_MODEL=gemini-2.5-flash

STRIPE_SECRET_KEY=...
STRIPE_WEBHOOK_SECRET=...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=...
```

### 6. Run

```bash
npm run dev
```

Open <http://localhost:3000>.

---

## 🔁 The flow

1. **Sign in** at `/login` (password or magic link).
2. On the **dashboard**, click **New proposal**.
3. Enter a one/two-paragraph brief (+ optional client, budget, etc.) and hit
   **Generate** — Gemini drafts the full proposal (usually a few seconds).
4. You land on the proposal **editor**: refine any section/pricing, then
   **Copy link** and send it to your client.
5. The client opens `/p/<id>`, reviews, clicks **Approve & Sign**, draws/types a
   signature, and is taken to **Stripe Checkout** to pay.
6. After paying they're returned to the page → 🎉 **confetti + success**. Status
   flips to *Completed* on your dashboard.

---

## 🗂️ Project structure

```
src/
├── app/
│   ├── login/                     # auth screen
│   ├── auth/{callback,signout}/   # Supabase auth routes
│   ├── dashboard/                 # protected: list, /new (AI), /proposals/[id]
│   ├── p/[publicId]/              # PUBLIC proposal page (sign + pay)
│   └── api/
│       ├── proposals/generate/    # Gemini generation + insert (maxDuration 300)
│       ├── proposals/[id]/        # PATCH / DELETE
│       ├── public/[publicId]/     # sign · checkout · confirm  (service-role)
│       └── stripe/webhook/        # payment confirmation
├── components/                    # ProposalView, editor, sign/pay, success
├── lib/
│   ├── supabase/{client,server,admin,middleware}.ts
│   ├── gemini.ts                  # generation + structured-output schema
│   ├── proposal-template.ts       # default template + prompt  ← swap in yours
│   └── stripe.ts
├── types/                         # proposal + Database types
└── middleware.ts                  # auth gate + session refresh
supabase/schema.sql                # run this in Supabase
```

---

## 🎨 Using your own template

Your identity — company, name, bio, and the "Why Work With Us" reasons — lives in
[`src/lib/sender-profile.ts`](src/lib/sender-profile.ts). Edit that one file to
change who proposals are from; the generator and the New Proposal form both read it.

The default "house" template lives in
[`src/lib/proposal-template.ts`](src/lib/proposal-template.ts). To match the
high-quality template you use: edit `SECTION_BLUEPRINT` (section names + writing
guidance) and the `system` prompt in `buildGenerationMessages`. The output shape
is defined once in `RESPONSE_SCHEMA`
([`src/lib/gemini.ts`](src/lib/gemini.ts)) — keep section/pricing fields
in sync if you change the structure.

## ☁️ Deploying (Vercel)

1. Import the repo, add all env vars from `.env.local`, and set
   `NEXT_PUBLIC_SITE_URL` to your production URL.
2. Add your production `/auth/callback` URL to Supabase **Redirect URLs** and
   update the **Site URL**.
3. Create a Stripe webhook endpoint pointing at
   `https://<your-domain>/api/stripe/webhook` and use its signing secret.

## 📝 Notes

- **Security:** the `service_role` key is used only server-side (public page,
  webhooks) and is never exposed to the browser. RLS protects authenticated
  access; public reads/writes go through scoped, validated API routes.
- **Model:** change `GEMINI_MODEL` (e.g. to a newer Gemini model) if
  `gemini-2.5-flash` is ever retired — no code change needed.
- **`middleware` → `proxy`:** Next 16 prints a deprecation notice for the
  `middleware.ts` convention. It still works; rename to `proxy.ts` (function
  `proxy`) when you upgrade further.
