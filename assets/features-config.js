/* ============================================================
   OWNER SETTINGS — Instant Estimate + Open Cleaning Slots
   Edit the values below, save, and push. No other file needs
   to change. Prices match the table on services.html.
   ============================================================ */
window.LH_CONFIG = {

  /* ---------- Service area ----------
     ZIP codes we serve. Ranges are inclusive.
     Limon 80828 · Durango 81301–81303 · Montrose 81401–81403 · Telluride 81435 · Woodland Park 80863, 80866 */
  zipRanges: [[80828, 80828], [81301, 81303], [81401, 81403], [81435, 81435], [80863, 80863], [80866, 80866]],
  outOfAreaMessage: "Right now we only clean in Limon, Durango, Telluride, Montrose and Woodland Park. You can keep going and we'll let you know when we expand.",

  /* ---------- Flat rates (services.html table) ----------
     Order: Studio/1 Bed, 2 Bed, 3 Bed, 4 Bed */
  rates: {
    basic:    [150, 190, 230, 285],
    standard: [190, 230, 285, 335],
    deep:     [275, 340, 420, 485],
    move:     [305, 380, 450, 525],
    airbnb:   [150, 180, 210, 210]
  },
  serviceNames: {
    basic: "Basic Cleaning", standard: "Detailed Standard Cleaning", deep: "Deep Cleaning",
    move: "Move In / Move Out", airbnb: "AirBnB Turnover", office: "Office / Commercial"
  },
  /* 5+ bedrooms or 4,000+ sq ft: added on top of the 4-bed rate, per extra size step */
  largeHomeStep: 55,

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
    { id: "oven",    name: "Oven deep clean",         price: 40 },
    { id: "fridge",  name: "Inside refrigerator",     price: 35 },
    { id: "cab",     name: "Inside cabinets",         price: 40 },
    { id: "grout",   name: "Bathroom deep scrub",     price: 35, note: "grout, tile & hard water, per bath" },
    { id: "windows", name: "Interior windows",        price: 50 },
    { id: "laundry", name: "Laundry, 1 load",         price: 25, note: "wash, dry & fold" },
    { id: "dishes",  name: "Dishes washed",           price: 25 },
    { id: "garage",  name: "Garage or patio sweep",   price: 35 }
  ],

  /* ---------- Open Cleaning Slots ----------
     Time windows shown as calendar rows. */
  windows: {
    morning:   { label: "Morning",   time: "8 – 11 am",   start: 8 },
    midday:    { label: "Midday",    time: "11 am – 2 pm", start: 11 },
    afternoon: { label: "Afternoon", time: "2 – 6 pm",    start: 14 }
  },
  areas: ["Limon", "Durango", "Telluride", "Montrose", "Woodland Park"],

  /* Your normal weekly openings. Repeats every week automatically.
     day: 0=Sun 1=Mon 2=Tue 3=Wed 4=Thu 5=Fri 6=Sat
     crewNearby: true = discounted slot (a team is already in that area)
     Anything NOT listed here shows as "Booked". */
  weeklyOpenings: [
    { day: 1, window: "morning",   area: "Montrose" },
    { day: 1, window: "afternoon", area: "Durango", crewNearby: true, discount: 0.15 },
    { day: 2, window: "midday",    area: "Telluride" },
    { day: 2, window: "afternoon", area: "Woodland Park", crewNearby: true, discount: 0.10 },
    { day: 3, window: "morning",   area: "Durango" },
    { day: 3, window: "afternoon", area: "Montrose", crewNearby: true, discount: 0.10 },
    { day: 4, window: "midday",    area: "Montrose", crewNearby: true, discount: 0.15 },
    { day: 5, window: "morning",   area: "Limon" },
    { day: 5, window: "afternoon", area: "Telluride", crewNearby: true, discount: 0.10 },
    { day: 6, window: "morning",   area: "Woodland Park" },
    { day: 0, window: "midday",    area: "Durango" }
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
