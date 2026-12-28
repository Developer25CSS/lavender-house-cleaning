/* ============================================================
   Site chat widget — fully scripted, zero ongoing cost (no LLM
   API calls). Answers common questions via keyword matching and
   quick-reply buttons, and hands off to a human for anything else.
   ============================================================ */
(function () {
  var TOPICS = [
    {
      label: "Pricing",
      keywords: ["price", "cost", "how much", "rate", "pricing"],
      reply: "Flat rates by square footage, starting at $195 for a basic clean of a home under 800 sq ft. Deep cleans start at $350. See the full table on our <a href=\"services.html\">Services &amp; Pricing</a> page, or get an instant quote on <a href=\"payment.html\">Book &amp; Pay</a>.",
    },
    {
      label: "Book a cleaning",
      keywords: ["book", "schedule", "appointment", "reserve"],
      reply: "You can book online in under a minute at <a href=\"payment.html\">Book &amp; Pay</a>, or fill out a quote request on our <a href=\"booking.html\">Booking</a> page and we'll text you back.",
    },
    {
      keywords: ["safe", "verify", "verified", "security", "license", "door code", "id check", "background"],
      reply: "We check every client's ID before a visit is approved, and every cleaner is checked before their first job. On the day, you and your cleaner match door codes before entry. <a href=\"safety.html\">See how it works</a>.",
    },
    {
      keywords: ["review", "testimonial", "feedback"],
      reply: "Read client reviews or write your own on our <a href=\"reviews.html\">Reviews page</a>. We publish every real review.",
    },
    {
      label: "Packages",
      keywords: ["package", "bundle", "upgrade", "referral", "refer ", "refer a", "friend"],
      reply: "Buy 3 or more cleanings together and choose free upgrades: $25 for 3, $50 for 6 or $100 for 12 cleanings. Refer friends who book and pay, and your next cleaning gets $25 for one friend, $50 for two or $100 for three in free upgrades. <a href=\"packages.html\">Build your package</a> or <a href=\"refer.html\">refer a friend</a>.",
    },
    {
      keywords: ["packet", "prepare for", "get ready for", "checklist"],
      reply: "Your Cleaning Packet has it all: your plan and price, how to prepare, the room checklist and ideas for next time. It fills in from your estimate or booking, and you can print or download it. <a href=\"packet.html\">Open your packet</a>.",
    },
    {
      label: "Organizing",
      keywords: ["organiz", "organis", "closet", "declutter", "playroom", "pantry"],
      reply: "Yes! Home organizing is a separate service from cleaning: closets, kitchens, playrooms and offices, $65 an hour with a 2-hour minimum. See <a href=\"organizing.html\">Home Organizing</a>.",
    },
    {
      label: "Service areas",
      keywords: ["area", "location", "city", "town", "pueblo", "briargate", "broadmoor", "black forest", "peyton", "woodland park", "limon", "durango", "colorado springs", "castle rock", "do you serve", "cover", "zip"],
      reply: "We clean in Pueblo, Briargate, the Broadmoor, Black Forest, Peyton, Woodland Park, Limon and Durango, plus nearby communities like Colorado Springs and Castle Rock. See every ZIP code on our <a href=\"service-areas.html\">Service Areas</a> page.",
    },
    {
      label: "Minimum / hours",
      keywords: ["minimum", "how long", "hours"],
      reply: "There's a 2-hour minimum on every booking. Most standard cleans run 2-4 hours depending on home size.",
    },
    {
      label: "Careers / pay",
      keywords: ["job", "hire", "hiring", "apply", "career", "work for", "pay rate"],
      reply: "We're hiring in Pueblo, Briargate, the Broadmoor, Black Forest, Peyton, Woodland Park, Limon and Durango starting at $25/hr as an employee, reaching $30/hr in a year with good reviews. All supplies provided. Check out <a href=\"hiring.html\">Careers</a> and take the quick application quiz.",
    },
    {
      label: "Payment",
      keywords: ["pay online", "deposit", "card", "stripe", "refund"],
      reply: "You can pay online by card via <a href=\"payment.html\">Book &amp; Pay</a> A 50% deposit holds your spot, or you can pay in full. See our <a href=\"refund-policy.html\">Refund Policy</a> for cancellations.",
    },
  ];

  var FALLBACK = "I'm not sure about that one — want to talk to a person instead? " +
    "<a href=\"tel:14425880028\">Call 442.588.0028</a> or <a href=\"sms:14425880028\">text us</a>.";

  function matchTopic(text) {
    var lower = text.toLowerCase();
    for (var i = 0; i < TOPICS.length; i++) {
      if (TOPICS[i].keywords.some(function (k) { return lower.indexOf(k) !== -1; })) {
        return TOPICS[i];
      }
    }
    return null;
  }

  function build() {
    var bubble = document.createElement('button');
    bubble.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="miter" aria-hidden="true" focusable="false"><path d="M3 4h18v12H9l-5 4v-4H3z"/></svg>';
    bubble.setAttribute('aria-label', 'Open chat');
    bubble.setAttribute('aria-expanded', 'false');
    bubble.className = 'cw-bubble';
    bubble.style.cssText = 'position:fixed;right:20px;width:56px;height:56px;border-radius:0;' +
      'background:var(--lav-700,#6f57b4);color:#fff;border:none;font-size:24px;cursor:pointer;' +
      'display:flex;align-items:center;justify-content:center;z-index:9999;';

    var panel = document.createElement('div');
    panel.className = 'cw-panel';
    panel.setAttribute('role', 'region');
    panel.setAttribute('aria-label', 'Chat assistant');
    panel.style.cssText = 'position:fixed;right:20px;width:320px;max-width:calc(100vw - 40px);' +
      'max-height:70vh;background:#fff;border-radius:0;border:4px solid #4a4260;box-shadow:none;' +
      'display:none;flex-direction:column;overflow:hidden;z-index:9999;font-family:inherit;';

    panel.innerHTML =
      '<div style="background:var(--lav-700,#6f57b4);color:#fff;padding:14px 16px;font-weight:700;">Ask Lavender</div>' +
      '<div id="cwLog" role="log" aria-live="polite" tabindex="0" aria-label="Chat messages" style="flex:1;overflow-y:auto;padding:12px;font-size:.9rem;max-height:320px;"></div>' +
      '<div id="cwQuick" style="padding:8px 12px;display:flex;flex-wrap:wrap;gap:6px;border-top:1px solid #eee;"></div>' +
      '<form id="cwForm" style="display:flex;border-top:1px solid #eee;">' +
      '<input id="cwInput" type="text" aria-label="Type a question" placeholder="Type a question…" style="flex:1;min-width:0;border:none;padding:10px;font-size:1rem;">' +
      '<button type="submit" style="border:none;background:var(--lav-700,#6f57b4);color:#fff;padding:0 16px;cursor:pointer;">Send</button>' +
      '</form>';

    document.body.appendChild(bubble);
    document.body.appendChild(panel);

    var log = panel.querySelector('#cwLog');
    var quick = panel.querySelector('#cwQuick');
    var form = panel.querySelector('#cwForm');
    var input = panel.querySelector('#cwInput');

    function addMessage(html, fromUser) {
      var msg = document.createElement('div');
      msg.style.cssText = 'margin-bottom:10px;padding:8px 12px;border-radius:0;max-width:85%;' +
        (fromUser ? 'background:var(--cream,#f4eef8);margin-left:auto;' : 'background:#f1f1f1;');
      // What the visitor types is shown as plain text, never as HTML (stops XSS).
      if (fromUser) msg.textContent = html; else msg.innerHTML = html;
      log.appendChild(msg);
      log.scrollTop = log.scrollHeight;
    }

    function respond(text) {
      addMessage(text, true);
      var topic = matchTopic(text);
      setTimeout(function () { addMessage(topic ? topic.reply : FALLBACK, false); }, 300);
    }

    TOPICS.forEach(function (t) {
      var btn = document.createElement('button');
      btn.textContent = t.label;
      btn.style.cssText = 'font-size:.78rem;padding:5px 10px;border-radius:0;border:1.5px solid #4a4260;background:#fff;cursor:pointer;';
      btn.addEventListener('click', function () { respond(t.label); });
      quick.appendChild(btn);
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!input.value.trim()) return;
      respond(input.value.trim());
      input.value = '';
    });

    panel.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { bubble.click(); bubble.focus(); }
    });

    bubble.addEventListener('click', function () {
      var isOpen = panel.style.display === 'flex';
      panel.style.display = isOpen ? 'none' : 'flex';
      bubble.setAttribute('aria-expanded', String(!isOpen));
      bubble.setAttribute('aria-label', isOpen ? 'Open chat' : 'Close chat');
      if (!isOpen) input.focus({ preventScroll: true });
      if (!isOpen && !log.children.length) {
        addMessage("Hi! I'm the Lavender House Cleaning assistant. Ask me about pricing, booking, service areas, or pick a topic below.", false);
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', build);
  } else {
    build();
  }
})();
