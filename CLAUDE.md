# Lavender House Cleaning — website

Read this first every session. Add a rule here whenever the owner corrects the same thing twice.

## How we work
- Plan first: for anything bigger than a small fix, write a one-paragraph plan and get the owner's OK before changing code.
- Test on an iPhone-size screen (WebKit) and desktop before pushing. Intercept API POSTs in tests: never create real bookings, applications or payments.
- Pushing to `main` goes live in about 1–2 minutes. Confirm the change is live afterwards.
- When a shared CSS/JS file changes, bump its `?v=` query string on every page that loads it.
- Commit messages stay short and neutral.

## One live site (owner's rule, Dec 2026)
- The only live site is https://lavenderhousecleaning.company, built from `main`. Every finished change goes to `main`.
- Do not create new branches, Cloudflare preview links (*.pages.dev) or direct uploads without the owner's OK. If a preview is approved, send her the link, say it is a test copy, merge it into `main` when approved, then delete the branch.
- When reporting work, always give the live link, never a pages.dev link.

## No Google (owner's rule, Dec 2026)
- The business must not appear on Google. Never create or link a Google Business Profile, Google Ads, Analytics, Tag Manager, Search Console, Maps, Fonts, reCAPTCHA or any other Google service.
- Keep `<meta name="googlebot" content="noindex, nofollow">` on every page (add it to new pages) and the googlebot rules in `_headers` and `robots.txt`.
- Do not mention Google Pay on the site.
- The app is Apple App Store only (owner, Dec 29, 2026): no Google Play account or listing. Android customers add the website to their Home Screen (steps on `app.html`).

## Launch checklist (owner's permanent rule, Dec 2026)
- Every page and form follows this: privacy policy, terms and cookie notice match what the site really collects; every form says what the data is for and links the privacy policy; alt text, contrast, labels, keyboard and screen reader access work; images and fonts are ones we have rights to; claims can be backed up; refund and contact details are easy to find.
- The owner confirmed twice that the three homepage reviews are real, from homes she has cleaned and organized (Dec 21, 2026). Keep them; do not ask again.
- Keep the "background-checked" crew wording (owner, Dec 21, 2026): every crew member is checked before their first job. "Top-rated", "most booked" and "homes we've cleaned" stay off until she has proof.
- The before/after rooms are generated illustrations (12 homes, no people). The note under the homepage pictures was removed at the owner's request (Dec 22, 2026): do not add it back there. Keep the notes on the gallery, estimate, organizing and packet, the image alt text, and the line under the homepage floor plan, until real job photos replace them.
- If a form, cookie or outside service changes, update `privacy.html` (and `commercial/privacy.html`) in the same change.
- Refunds: 50/50 payment, room photos and customer sign-off before the crew leaves, one correction per cleaning during the same visit only (owner, Dec 28, 2026), no refund on completed work. No fee for hiring our cleaners.
- AI interviews: applicants are told first and can ask for a person. The owner makes every final decision.
- Text-message consent boxes always start unticked.
- Colorado job posts must show pay, benefits, how to apply, and the deadline (or say applications are ongoing).

## Safety and access (owner's rule, Dec 22, 2026)
- "Nothing blind. Everything must be verified." Every client's ID is checked before a visit is approved; every cleaner's ID and background check is recorded before a visit is given to them; door codes must match before entry. Rules live in the API (`src/safety.js`).
- Pages: `safety.html` (public, "Verified clients. Verified crew."; `#rules` holds the Safety Rules, which `terms.html#safety` makes part of the terms; `privacy.html#protect` opens the privacy page), `verify.html` + `assets/verify.js` (private link after `#`, noindex, never in the menu), `assets/staff-safety.js` (dashboard). `apiFetch` remembers `lh_verify` after a booking.
- Never say "100% safe" or "guaranteed safe". Never ask for ID photos or numbers by form, text or email. Keep the in-person or video choice next to every online ID check. Say "every client", never single anyone out.
- Private-site switch: `functions/_middleware.js`, off unless the owner saves the secret `SITE_ACCESS_CODE` in the Pages project (then redeploy). Share link: `/?access=CODE`. It records nothing about visitors. Do not add visitor tracking.

## Leads, applications and reviews (owner turned these on, Dec 23, 2026)
- Leads: `faq.html#ask` sends questions to `/api/questions`. The dashboard's Leads tab (`assets/staff-leads.js`) shows questions and pending bookings with a reply ready; nothing is sent until the owner presses Send. Never keep a second price list: replies use the price the site worked out.
- Applications: `apply.html` asks about areas, days, times, hours, start, transport, pets. The match score is a guide and never turns anyone down; pets, hours and experience are not scored. Keep the "How a computer helps us review" notice (Colorado SB 26-189, Jan 1, 2027), `privacy.html#hiring-scores` and the score in `src/hiring.js` in step.
- Reviews: `reviews.html` + `assets/ask-review.js`. Publish every real review; leave out only for the listed reasons, never for stars (FTC 16 CFR 465). No edits, no pay or upgrades for reviews.

## Room photos and client sign-off (owner's rule, Dec 28, 2026)
- Every visit: a Before section and an After section for each room (`assets/visit-photos.js` in the dashboard). The client gets an email with a private link to `signoff.html` (`assets/signoff.js`) and has 15 minutes to approve or ask for one fix, made while the cleaner is still there; then 5 minutes to look at the fix. No answer closes the visit and the photos are the record. Nobody returns after the visit. The cleaner can check out only then (or after asking for help, or when the owner releases them).
- These numbers and rules must match in `terms.html#sign-off`, `refund-policy.html#sign-off`, `faq.html`, `about.html`, `assets/packet.js`, `privacy.html` and the API (`src/visit-photos.js`).
- The photo checker compares after photos with the cleaning level bought. It is a hint for the cleaner: it never blocks a visit and is never used to rate, pay or discipline a cleaner. Its lists live in the API's `src/photo-check.js` and must match `services.html`.
- `signoff.html` is private like `verify.html`: noindex, never in the menu or sitemap. Photos are erased after 180 days.

## Commercial & government section (owner's rule, Dec 2026)
- `commercial/` is a separate section with its own design (`commercial/commercial.css`, `commercial/commercial.js`). Pages: Office & Commercial (`index.html`) and Government Contracting (`government.html`).
- The capability statement is NOT public (owner's rule). Visitors request it with the form at `government.html#request`; the owner emails the PDF herself. Never put the PDF or a statement page on the site; the old URL redirects to the form.
- The only link between the two sides is one footer link each way (owner's choice): house pages "Commercial & Government Services →" and commercial pages "← Home Cleaning". No other links or shared content. Office/commercial work is not offered on the house-cleaning pages.
- Commercial prices live in `COMM` at the top of `commercial/commercial.js` and must match the table in `commercial/index.html`.
- SAM.gov, UEI, CAGE and Colorado VSS show "In progress" until the owner sends real numbers. No certifications yet: never list any she has not confirmed.
- Legal name is Lavender House Cleaning LLC (owner, Dec 29, 2026; not "Inc"), shown only on the commercial pages, email footer and signed papers. It has its own EIN (never write the number anywhere); ORKD Corp is the holding company and never appears on the site.

## Stack
- Static HTML/CSS/JS, no build step. Hosted on Cloudflare Pages from this repo's `main` branch. `.html` URLs redirect (308) to clean URLs.
- Backend: separate repo `lavender-house-cleaning-api` (Cloudflare Worker + D1 database) at `https://api.lavenderhousecleaning.company`. Front-end helper: `assets/api.js` (`apiFetch`).
- Design: "The Floor Plan" look (owner's choice, Dec 2026) in `look.css`, loaded last on every house page over the tokens in `style.css` (lavender `#995ec9`, mauve, cream). Square corners, 1.5px ink lines, Jost lettering (self-hosted), diamond markers, no shadows, gradients or emoji icons. Text and buttons use `--lav-700`, never `#995ec9`. Keep the colors.
- Separate pages, not one long scroll (owner, Dec 21, 2026): Home, Services, Estimate, Open Times (`openings.html`), Before & After (`gallery.html`), Service Areas, Booking, Organizing, About, Questions (`faq.html`), Pay, Careers, Packages (`packages.html`), Refer a Friend (`refer.html`), Reviews (`reviews.html`), Safety & Rules (`safety.html`), Products We Use (`products.html`), Cleaning Packet (`packet.html`), Login. Every page appears in the three-bar menu (desktop: main links plus "More"); a new page goes in that menu on every page, the footer and `sitemap.xml`.
- Big corner logo (owner, Dec 21, 2026): about an apple on a computer (290px), about a silver dollar on a phone (200px) on photo pages (`body.has-photo`: Home, Estimate); a little smaller on other pages; shrinks on scroll. Sizes are `--logo` in `look.css`.
- Homepage top: the first picture is always the CLEAN room; tapping a room below it opens that room's before/after. Rooms are the `data-room` buttons in `index.html` (files `photos/<room>-before.jpg` and `-after.jpg`).
- Planned pictures (owner, Dec 21, 2026): white Colorado penthouse with Pikes Peak view, extra-large white linen modular sofa, wide-plank hardwood, dark green high-pile wool rug, sheepskins, stone tables, huge vivid forest tapestry floating off the wall; matching all-white bedroom and ultra-modern white kitchen; each clean and before.
- Answers follow the customer between pages in `sessionStorage` (`lh_plan`, `lh_fp`, `lh_est`, `lh_pack`, `lh_pkg`), described in the Cookie Notice.
- Printed QR codes (owner, Dec 28, 2026) point to `connect.html` (/connect: call, text, book) and `app.html` (/app). Never rename or remove these two addresses: they are on printed material. They stay out of the menu and sitemap. Both codes (`brand/qr-connect.webp`, `brand/qr-app.webp`) also show on Home (`#scan`) and on their own pages. When the phone number changes, update `connect.html`; when the app is in the Apple App Store, put its link on `app.html`.
- `assets/floorplan.js` — homepage floor plan builder: rooms, questions, price (from `features-config.js`), then hands the answers to the Instant Estimate through `LH_fillEstimate`.
- Feature files:
  - `assets/features.js` + `assets/features-config.js` — Instant Estimate (8 steps, PDF via jsPDF) and Open Cleaning Slots. Owner-editable settings live in the config file.
  - `assets/packet.js` + `packet.html` — Your Cleaning Packet (owner, Dec 22, 2026): one customized packet for every client, on screen, printed and as a PDF. It is also the estimate download; never make a second version. Filled from the browser tab (`lh_pack`) or a booking (`packet.html?booking=ID`, customer account or staff dashboard). Room checklist, prices and agreement summary must match `services.html`, `features-config.js`, `terms.html` and `refund-policy.html`.
  - `assets/packages.js` + `packages.html` — Cleaning Packages (owner, Dec 22, 2026): starter packages, swap and customize, paid upfront at flat rates, no discounts. Free upgrades: 3+ cleanings $25, 6+ $50, 12+ $100. Settings: `packages`, `packageUpgrades`, `referral` in `features-config.js`. Rules in `terms.html#packages` and `refund-policy.html`.
  - `refer.html` — referral program (owner, Dec 22, 2026): friends who book and pay earn free upgrades, never cash or money off: 1 friend $25, 2 friends $50, 3 friends $100; clients with a package get $35 more. Amounts also appear in the referral band, `faq.html`, `terms.html#referrals` and the chat. "Did a client refer you?" is on every booking form and lands in the booking notes (Details in the dashboard).
  - Referral look: pale opal with fine diamond flakes (`assets/opal-*.svg`), subtle, never a bright or gold banner. Live sparkle in `assets/sparkle.js` (owner, Dec 22, 2026): keep it soft, keep the pause button, and keep it still for reduced motion. The band is on Home (above the floor plan), Services, Estimate, Booking, Pay, Packages and Packet only. Home also has two quiet `.opal` accents: a slim ribbon and the closing section. Do not add more (owner: "not everywhere").
  - `assets/subcontract.js` — partner page settings (split, plans, examples).
  - `payment.html` — `STRIPE` block (payment link, `deposit_rate`).
  - `assets/chat-widget.js` — chat assistant replies.

## Brand and privacy rules
- The company name is always "Lavender House Cleaning", never "Lavender House" alone.
- The owner's personal name, personal phone and personal email never appear on the site, in code, or in commits.
- Do not mention the parent company on customer-facing pages.

## Business facts
- Service area: Pueblo (incl. Pueblo West), Briargate, the Broadmoor, Black Forest, Peyton, Woodland Park, Limon and Durango, Colorado — plus nearby communities (Colorado Springs, Castle Rock, etc.).
- Never turn a customer away. Core ZIPs: "Great news, we serve…". Elsewhere in Colorado: "growing near you". Outside Colorado: a kind "coming soon to your area". Always collect their details. Core ZIPs are in `features-config.js`; the full list customers tap is on `service-areas.html`. List every ZIP for a town, not a sample (owner, Dec 21, 2026). Briargate is 80920, 80924 and 80908.
- Home organizing (`organizing.html`, owner, Dec 21, 2026) is a separate service from cleaning: closets, kitchens, playrooms, offices. $65/hour, 2-hour minimum. No hoarding work: say kindly that a specialist team is the right fit.
- "Est. 2017" in the logo is right: the owner's first paid cleaning job was 2017 (confirmed Dec 21, 2026). Do not ask again.
- Bonded and insured.
- Deposit is 50% of the estimate; the rest is due after the cleaning. Customers pay through a Stripe Payment Link where they enter the amount.
- Home prices are set by square footage (7 tiers, 4,000+ is estate "from" pricing). The `services.html` table, `payment.html` table and `PRICES`, and `features-config.js` rates must all match.
- EMPLOYEES ONLY for now (owner, Dec 28, 2026): one hiring path, `hiring.html` then `apply.html`. Pay path (owner, Dec 28, 2026): $25 to start, $26 at the 30-day review, $28 at 6 months, $30 at 1 year, then yearly reviews; a bonus per client they bring in, bigger for a large package, paid quarterly after the client pays (amounts not set yet). It is a focal point on `hiring.html#raises` and Home. The company supplies everything. No 1099, contractor, partner or own-supplies wording on the house pages until the owner has the structure and a lawyer's OK. The application still sends `payTrack: COMPANY_SUPPLIES` because the API expects it.
- The 1099 program is PAUSED, not deleted: `subcontract.html`, `contractor-test.html` and their scripts stay in the repo, and `_redirects` sends both pages to `/hiring`. The partner and contractor rules below apply only if she turns it back on. Government subcontracting on the commercial side is separate and stays.
- Keep the application quiz and the background check. The site says we cover the check's cost; do not change that to employee repayment without a lawyer's OK (Colorado limits paycheck deductions to items that mainly benefit the employee).
- Products (owner, Dec 28, 2026): `products.html` lists the plant-based kit (Mrs. Meyer's leads) and the regular kit; `staff/supplies.html` is the cleaners' printable buying list for Costco, Sam's Club and Walmart. Keep both the same. Say "plant-based", never "organic", "non-toxic", "chemical-free" or "safe for allergies". The client picks one kit on every booking form: regular is included, plant-based adds $35 each cleaning (owner asked for an upcharge, Dec 28, 2026). The price is `kit` in `features-config.js`; the "+$35" text is also on estimate, openings, booking, payment, packages, services, products, about and faq.
- Nothing is free: no free plans, "free to join", $0 tiers or free trials. All services and partner plans are paid. The one exception is the "free upgrades" earned with packages and referrals (owner, Dec 22, 2026).
- Positive language only: never tell visitors what they can't or won't do (e.g. no "contracts you can't get alone").
- Partner page (`subcontract.html`): 1099 subcontracting only, 50/50 split. No merging, acquisitions, selling client lists or running locations.
- The contractor agreement and its standards are NOT public (owner, Dec 21, 2026): applicants see them only after passing the test and verifying their ID. Never put the text in this repo or on a public page. Flow: `subcontract.html` form, `contractor-test.html`, owner approval in the dashboard's Contractors tab, `contractor-agreement.html` (Stripe ID check, person or company details, read, sign), owner countersigns. Private links work for 24 hours (owner's rule). The form uses email until the API's `/api/contractor/status` says enabled. Always let contractors save or print the agreement (C.R.S. 24-71.3-108), and always offer an in-person ID check (C.R.S. 6-1-1314). When writing it, set results and product specs, never methods, hours, exclusivity, hourly pay or constant location tracking (Colorado 8-70-115). No client non-solicit clause.
- Open slots: the whole schedule is open, every window, every day (owner, Dec 21, 2026). Add booked times to `taken` in `features-config.js`. No clients or hires yet.
- Phone 442.588.0028 is a VoIP number being replaced. When the new number arrives, swap it everywhere (tel:, sms:, display text, chat widget, structured data, API email templates).
- Email: info@ (bookings) and newhire@ (hiring) are live IONOS mailboxes (Dec 22, 2026). The website sends its automatic emails through them from the API; the dashboard Emails tab (owner only) shows status and sends tests. DNS stays at Cloudflare: never remove the IONOS MX, SPF or DKIM records.
