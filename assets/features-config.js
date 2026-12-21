/* ============================================================
   OWNER SETTINGS — Instant Estimate + Open Cleaning Slots
   Edit the values below, save, and push. No other file needs
   to change. Prices match the table on services.html.
   ============================================================ */
window.LH_CONFIG = {

  /* ---------- Service area ----------
     Core ZIPs (shown "Great news, we serve ..."). Ranges are inclusive.
     Pueblo 81001–81008 · Briargate 80920 · Broadmoor 80906 · Black Forest 80908 · Peyton 80831
     Woodland Park 80863, 80866 · Limon 80828 · Durango 81301–81303 */
  zipRanges: [[81001, 81008], [80920, 80920], [80906, 80906], [80908, 80908], [80831, 80831], [80863, 80863], [80866, 80866], [80828, 80828], [81301, 81303]],
  /* Nearby ZIPs we'll happily try to serve (all of Colorado) */
  nearbyRanges: [[80001, 81658]],
  nearbyMessage: "Good news, we're growing near you! Finish your estimate and we'll reach out to get you on the schedule.",
  /* Everyone else: we still collect their details */
  outOfAreaMessage: "Thank you for thinking of us! Lavender House Cleaning is coming soon to your area. Finish your estimate and you'll be the first to know when we arrive.",

  /* ---------- Flat rates by square footage (services.html table) ----------
     Order: Under 800, 800–1,200, 1,200–1,800, 1,800–2,500, 2,500–3,200, 3,200–4,000, 4,000+ (estate "from" price) */
  sizeTiers: ["Under 800 sq ft", "800–1,200 sq ft", "1,200–1,800 sq ft", "1,800–2,500 sq ft", "2,500–3,200 sq ft", "3,200–4,000 sq ft", "4,000+ sq ft (Estate)"],
  rates: {
    basic:    [195, 205, 245, 285, 335, 385, 435],
    standard: [215, 250, 295, 350, 410, 475, 605],
    deep:     [350, 395, 460, 550, 650, 750, 1060],
    move:     [425, 500, 600, 725, 850, 995, 1210],
    airbnb:   [165, 195, 235, 275, 325, 375, 425]
  },
  serviceNames: {
    basic: "Basic Cleaning", standard: "Detailed Standard Cleaning", deep: "Deep Cleaning",
    move: "Move In / Move Out", airbnb: "AirBnB Turnover"
  },

  /* How the home's condition widens the range: [low %, high %] added to the base */
  condition: {
    tidy:  { label: "Condition: Pretty tidy",      range: [0, 0.08] },
    lived: { label: "Condition: Lived-in",         range: [0.05, 0.15] },
    love:  { label: "Condition: Needs some love",  range: [0.15, 0.30] },
    while: { label: "Condition: It's been a while", range: [0.25, 0.45] }
  },

  /* Recurring discount (fraction). Set to 0 to turn one off. */
  recurring: { once: 0, weekly: 0.15, biweekly: 0.10, monthly: 0.05 },

  /* Add-ons (services.html) */
  addons: [
    { id: "oven",    name: "Oven deep clean",         price: 65 },
    { id: "fridge",  name: "Inside refrigerator",     price: 55 },
    { id: "cab",     name: "Inside cabinets",         price: 60 },
    { id: "grout",   name: "Bathroom deep scrub",     price: 35, note: "grout, tile & hard water, per bath" },
    { id: "windows", name: "Interior windows",        price: 50 },
    { id: "laundry", name: "Laundry, 1 load",         price: 30, note: "wash, dry & fold" },
    { id: "dishes",  name: "Dishes washed",           price: 25 },
    { id: "blinds",  name: "Wet-wipe blinds",         price: 15, note: "per window" },
    { id: "linens",  name: "Change bed linens",       price: 10, note: "per bed" },
    { id: "pethair", name: "Heavy pet hair",          price: 25 },
    { id: "garage",  name: "Garage or patio sweep",   price: 35 }
  ],

  /* ---------- Open Cleaning Slots ----------
     Time windows shown as calendar rows. */
  windows: {
    morning:   { label: "Morning",   time: "8 – 11 am",   start: 8 },
    midday:    { label: "Midday",    time: "11 am – 2 pm", start: 11 },
    afternoon: { label: "Afternoon", time: "2 – 6 pm",    start: 14 }
  },
  areas: ["Pueblo", "Briargate", "Broadmoor", "Black Forest", "Peyton", "Woodland Park", "Limon", "Durango"],

  /* Your normal weekly openings. Repeats every week automatically.
     day: 0=Sun 1=Mon 2=Tue 3=Wed 4=Thu 5=Fri 6=Sat
     crewNearby: true = discounted slot (a team is already in that area)
     Anything NOT listed here shows as "Booked". */
  weeklyOpenings: [
    { day: 1, window: "morning",   area: "Pueblo" },
    { day: 1, window: "afternoon", area: "Briargate", crewNearby: true, discount: 0.15 },
    { day: 2, window: "midday",    area: "Black Forest" },
    { day: 2, window: "afternoon", area: "Woodland Park", crewNearby: true, discount: 0.10 },
    { day: 3, window: "morning",   area: "Peyton" },
    { day: 3, window: "afternoon", area: "Pueblo", crewNearby: true, discount: 0.10 },
    { day: 4, window: "midday",    area: "Broadmoor", crewNearby: true, discount: 0.15 },
    { day: 5, window: "morning",   area: "Limon" },
    { day: 5, window: "afternoon", area: "Durango", crewNearby: true, discount: 0.10 },
    { day: 6, window: "morning",   area: "Woodland Park" },
    { day: 0, window: "midday",    area: "Pueblo" }
  ],

  /* One-off changes. Dates are YYYY-MM-DD.
     taken:  slots that just got booked  -> { date: "2026-12-15", window: "morning" }
     extra:  last-minute openings / cancellations -> { date, window, area, crewNearby, discount }
     closed: whole days off -> "2026-12-25" */
  taken:  [],
  extra:  [],
  closed: ["2026-12-25", "2027-01-01"],

  weeksAhead: 3,          /* how many weeks customers can browse */
  sameDayCutoffHours: 2   /* hide today's slots that start sooner than this */
};
