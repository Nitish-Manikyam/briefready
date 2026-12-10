(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.BriefReadyEngine = api;
    Object.assign(root, api);
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const SAMPLES = {
    s1: "Hi, we want a nice modern app for our restaurant like Zomato but simpler. Customers should be able to order food and pay online with UPI. It should be fast and user friendly. We need it ASAP, maybe before the festival season. Budget is not a big problem but we don’t want something too expensive. Also add some AI features to make it smart.",
    s2: "I need a portfolio website for my photography work. It must have a gallery with at least 40 photos, a contact form that emails me, and an About page. I want it to look clean and professional, kind of like the sites on Squarespace. Launch before 15 January. I will send the photos next week."
  };

  const VAGUE = [
    [/\b(nice|good|great|beautiful|modern|clean|simple|sleek|cool|premium|professional|attractive|catchy|stylish)\b/i, "Subjective style word", w => `What does “${w}” look like to you? Can you share 2–3 sites or apps you like?`],
    [/\b(fast|quick|quickly|smooth|responsive|scalable|robust|secure|reliable)\b/i, "Quality with no target", w => `How should we measure “${w}”? Is there a target such as load time or number of users?`],
    [/\b(user[- ]friendly|intuitive|easy to use|easy|seamless)\b/i, "Usability left undefined", w => `Who are the users, and what must they be able to do easily when they say “${w}”?`],
    [/\b(asap|soon|urgent|urgently|whenever|eventually|flexible|next week|before the \w+)\b/i, "Timing is not a date", w => `What is the exact deadline behind “${w}”, and what happens if it is missed?`],
    [/\b(cheap|affordable|low[- ]cost|reasonable|expensive|not a big problem|budget[- ]friendly)\b/i, "Budget is not a number", w => `What is the budget range, in a number, behind “${w}”?`],
    [/\b(like|similar to|inspired by)\s+[A-Z][\w.]*|\bsites? on [A-Z]\w+/, "Refers to another product", w => `Which parts of “${w.trim()}” do you want copied, and which should be different?`],
    [/\b(some|a few|several|many|lots of|various|etc\.?|and so on|stuff|things|features)\b/i, "Vague quantity or scope", w => `Can you list exactly what “${w}” covers?`],
    [/\b(maybe|might|perhaps|i think|not sure|probably|possibly|kind of|sort of|somehow|if possible|if needed|as needed|also)\b/i, "Hedged or undecided", w => `Is “${w}” a firm requirement or only an idea?`],
    [/\b(ai|smart|intelligent|advanced|latest|innovative|cutting[- ]edge)\b/i, "Capability not defined", w => `What should “${w}” actually do, in one concrete example?`]
  ];

  const REQV = /\b(need|needs|want|must|should|require|required|will|include|support|allow|let|build|create|make|add|show|send|track|have|has|accept|pay|order|launch)\b/i;

  const MISS = [
    ["Budget", /(₹|\$|rs\.?\s?\d|inr|usd|\d+\s?k\b|budget of|budget is \d)/i, "What is the total budget, and is it fixed?"],
    ["Deadline", /(\d{1,2}(st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)|\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*\s+\d{1,2}|\d+\s+(week|month|day)s?\b|deadline)/i, "What is the launch date, and is it fixed or flexible?"],
    ["Platform", /\b(web|website|android|ios|iphone|mobile app|desktop|pwa|browser)\b/i, "Which platforms must it run on: web, Android, iOS?"],
    ["Target users", /\b(customers?|users?|audience|students?|visitors?|clients?|staff|admins?|members?|patients?)\b/i, "Who will use this, and roughly how many people?"],
    ["Content and assets", /\b(logo|content|copy|text|photos?|images?|branding|brand|videos?)\b/i, "Who provides the logo, text and images, and when?"],
    ["Hosting and ownership", /\b(host|hosting|domain|server|cloud|aws|vercel|source code|ownership)\b/i, "Who pays for hosting and the domain, and who owns the source code?"],
    ["Integrations", /\b(payment|stripe|razorpay|upi|paypal|api|login|sign[- ]?in|google|whatsapp|email|sms|crm)\b/i, "Which outside services (payments, login, email) must connect?"],
    ["Success measure", /\b(goal|success|kpi|target|increase|reduce|\d+\s?%)\b/i, "What result would tell you this project worked?"],
    ["Decision maker", /\b(approve|approval|sign[- ]?off|decision|owner|stakeholder|manager)\b/i, "Who gives the final approval on each stage?"],
    ["Support after launch", /\b(maintenance|support|updates?|warranty|training)\b/i, "What support is expected after launch, and for how long?"]
  ];

  const DELIV = [
    [/\b(website|site|portfolio|landing)\b/i, ["Page structure and sitemap", "Responsive design for phone, tablet and desktop", "Live site on the agreed domain"]],
    [/\b(app|android|ios|mobile)\b/i, ["App screens and navigation flow", "Working app build for each platform", "App store listing, if required"]],
    [/\b(order|cart|shop|store|checkout|e-?commerce|food)\b/i, ["Catalogue or menu management", "Cart and checkout flow", "Order confirmation messages"]],
    [/\b(pay|payment|upi|razorpay|stripe)\b/i, ["Payment gateway integration", "Test transactions and refund handling"]],
    [/\b(gallery|photos?|images?|portfolio)\b/i, ["Image gallery with fast loading", "Image optimisation"]],
    [/\b(contact form|form|email|enquir)/i, ["Contact form with email delivery", "Spam protection"]],
    [/\b(login|sign[- ]?in|account|register|admin)\b/i, ["User accounts and login", "Admin area to manage content"]],
    [/\b(ai|smart|recommend|chatbot)\b/i, ["Written definition of the AI feature", "Test cases to check its output"]],
    [/\b(dashboard|report|analytics|track)\b/i, ["Dashboard views and reports", "Data export"]]
  ];

  const GEN = [
    "Written scope and sign-off from the client",
    "Testing on common browsers and devices",
    "Source code and handover notes",
    "Training or a short how-to guide"
  ];

  function split(t) {
    const out = [];
    String(t || "").split(/\n+/).forEach(line => {
      line.split(/(?<=[.!?])\s+/).forEach(s => {
        const trimmed = s.trim();
        if (trimmed.length > 3) out.push(trimmed);
      });
    });
    return out;
  }

  function analyse(text) {
    const input = String(text || "");
    const confirmed = [];
    const unclear = [];
    const missing = [];

    split(input).forEach(s => {
      let hit = null;
      for (const [re, why, ask] of VAGUE) {
        const m = s.match(re);
        if (m) {
          hit = { why, ask: ask(m[0].trim()), w: m[0] };
          break;
        }
      }
      if (hit) {
        unclear.push({ quote: s, why: hit.why, question: hit.ask });
      } else if (REQV.test(s) || /\d/.test(s)) {
        confirmed.push({ text: s, quote: s });
      }
    });

    MISS.forEach(([topic, re, question]) => {
      if (!re.test(input)) missing.push({ topic, question });
    });

    const seen = new Set();
    DELIV.forEach(([re, items]) => {
      if (re.test(input)) items.forEach(i => seen.add(i));
    });
    GEN.forEach(i => seen.add(i));

    const deliverables = [...seen];
    const questions = [
      ...unclear.map(x => x.question),
      ...missing.map(x => x.question)
    ];

    return {
      confirmed,
      unclear,
      missing,
      deliverables,
      questions,
      mode: "rules"
    };
  }

  return { SAMPLES, VAGUE, REQV, MISS, DELIV, GEN, split, analyse };
});
