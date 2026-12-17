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
    [/\b(nice|good|great|beautiful|modern|clean|simple|sleek|cool|premium|professional|attractive|catchy|stylish|aesthetic)\b/gi, "Subjective style word", terms => `What ${terms.length > 1 ? "do" : "does"} ${formatTerms(terms)} look like to you? Can you share 2–3 sites or apps you like?`],
    [/\b(fast|quick|quickly|smooth|responsive|scalable|robust|secure|reliable)\b/gi, "Quality with no target", terms => `How should we measure ${formatTerms(terms)}? Is there a target such as load time or number of users?`],
    [/\b(user[- ]friendly|intuitive|easy to use|easy|seamless)\b/gi, "Usability left undefined", terms => `Who are the users, and what must they be able to do easily when they say ${formatTerms(terms)}?`],
    [/\bbudget(?:\s+is)?\s+(?:flexible|negotiable|open|tight|low|limited|not a big problem)\b|\b(cheap|affordable|low[- ]cost|reasonable(?:\s+budget)?|expensive|not a big problem|budget[- ]friendly|rough cost)\b/gi, "Budget is not a number", terms => `What is the budget range, in a number, behind ${formatTerms(terms)}?`],
    [/\b(asap|soon|urgent|urgently|whenever|eventually|shortly|(?:timing|timeline|deadline|launch|schedule|date|delivery)\s+(?:is\s+)?flexible|flexible\s+(?:timing|timeline|deadline|launch|schedule|date)|no\s+deadline(?:\s+yet)?|deadline\s+(?:is\s+|are\s+)?(?:not\s+(?:set|decided|fixed|clear|known)|tbd|to be decided|open)|this\s+(?:week|month|year)|next\s+(?:week|month|year|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|by\s+(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|(?:the\s+)?end\s+of\s+(?:the\s+)?(?:week|month)|eow|eom)|in\s+a\s+(?:few|couple(?:\s+of)?)\s+(?:days?|weeks?|months?)|before\s+the\s+[a-z]+(?:\s+season)?)\b/gi, "Timing is not a date", terms => `What is the exact deadline behind ${formatTerms(terms)}, and what happens if it is missed?`],
    [/(?:\b(?:kind of|sort of)\s+)?\b(?:like|similar to|inspired by)\s+(?:the\s+)?sites?\s+on\s+[A-Z]\w+|(?:\b(?:kind of|sort of)\s+)?\b(?:like|similar to|inspired by)\s+[A-Z][\w.]*|\bsites?\s+on\s+[A-Z]\w+/g, "Refers to another product", terms => `Which parts of ${formatTerms(terms)} do you want copied, and which should be different?`],
    [/\b(some|a few|several|many|lots of|various)\s+(?:ai\s+)?(?:features?|items?|pages?|things?|stuff|options?)\b|\b(ai|smart|intelligent|advanced|latest|innovative|cutting[- ]edge)\b/gi, "Capability not defined", terms => `What should ${formatTerms(terms)} actually do, in one concrete example?`],
    [/\b(some|a few|several|many|lots of|various|etc\.?|and so on|stuff|things|features)\b/gi, "Vague quantity or scope", terms => `Can you list exactly what ${formatTerms(terms)} covers?`],
    [/\b(maybe|might|perhaps|i think|not sure|probably|possibly|kind of|sort of|somehow|if possible|if needed|as needed)\b/gi, "Hedged or undecided", terms => `Is ${formatTerms(terms)} a firm requirement or only an idea?`]
  ];

  function formatTerms(terms) {
    const unique = [...new Set((Array.isArray(terms) ? terms : [terms]).map(t => `“${t}”`))];
    if (unique.length <= 1) return unique[0] || "";
    if (unique.length === 2) return `${unique[0]} and ${unique[1]}`;
    return `${unique.slice(0, -1).join(", ")}, and ${unique[unique.length - 1]}`;
  }

  const REQV = /\b(need|needs|want|must|should|require|required|will|include|support|allow|let|build|create|make|add|show|send|track|have|has|accept|pay|order|launch|book|booking)\b/i;
  const RESPV = /\b(provide|provides|provided|providing|supply|supplies|supplied|supplying|responsible|handles?|handling|owns?|owning|approves?|approving|gives?\s+(?:final\s+)?approval|manages?|managing|writes?|writing|delivers?|delivering|hosts?|hosting|maintains?|maintaining|sets?\s+up)\b/i;

  // Concrete feature/integration/numeric signals so mixed sentences still preserve stated facts.
  const CONCRETE_DETAIL = /\b(book|booking|appointment|slots?|whatsapp|upi|razorpay|stripe|paypal|pay\s+online|order\s+food|online\s+ordering|cart|checkout|contact\s+form|gallery|login|sign[- ]?in|register|registration|reminders?|notifications?|sms|email|qr|ticket|upload|csv|excel|export|dashboard)\b|\d/i;
  const HEDGED = /\b(maybe|might|perhaps|i think|not sure|probably|possibly|kind of|sort of|somehow|if possible)\b/i;
  const NEGATION_RE = /\b(?:do\s+not|don't|does\s+not|doesn't|did\s+not|didn't|won't|will\s+not|cannot|can't|not\s+(?:need(?:ed)?|required|wanted|looking\s+for)|no\s+need\s+(?:for|of)|no\s+(?:login|admin|payments?|deadline|budget|account|accounts)|without\s+(?:any\s+)?(?:login|admin|payments?|accounts?)|haven't\s+decided)\b/i;

  function stripHtmlTags(str) {
    return String(str || "")
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
      .replace(/<\/?[a-zA-Z][^>]*>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  const MISS = [
    ["Budget", /(₹|\$|rs\.?\s?\d|inr|usd|\d+\s?k\b|budget of|budget is \d)/i, "What is the total budget, and is it fixed?"],
    ["Deadline", /\b(\d{1,2}(?:st|nd|rd|th)?\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*\s+\d{1,2}|\d{4}-\d{2}-\d{2}|\d+\s+(?:week|month|day)s?|deadline\s*(?:is|:|=)\s*(?:\d|by\s+\d|in\s+\d|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*\s+\d))/i, "What is the launch date, and is it fixed or flexible?"],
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
    [/\b(book|booking|appointment|slots?|schedul|calendar)\b/i, ["Booking calendar and time-slot selection", "Booking confirmation workflow"]],
    [/\b(whatsapp|sms|notifications?|reminders?)\b/i, ["Automated reminder/notification integration (e.g. WhatsApp/SMS/email)"]],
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

  const PROJECT_FEATURE_ONLY = /\b(?:must|should|will|can)\s+(?:support|allow|enable|send|include|pay|order|have\s+a\s+booking)\b/i;
  const PROJECT_TYPE_EXPLICIT = /\b(?:app\s+is\s+for|website\s+(?:is\s+)?for|(?:static\s+(?:html\s+)?|\d+[- ]page\s+)site|portfolio\s+website|booking\s+website|landing\s+page|e-?commerce|online\s+store|dashboard|portal|redesign|mvp|prototype)\b/i;

  // Strictly grounded deliverables traceable directly to Confirmed items.
  const CONFIRMED_DELIV = [
    [/\b(website|web\s?site|(?:static\s+(?:html\s+)?|\d+[- ]page\s+)site|portfolio|landing\s?page)\b/i, "Website / landing page build", haystack => !PROJECT_FEATURE_ONLY.test(haystack) || PROJECT_TYPE_EXPLICIT.test(haystack)],
    [/\b(android|ios|iphone|ipad|mobile\s+app)\b/i, "Mobile app build for stated platform(s)"],
    [/\b(\d+[- ]pages?|about\s+page|services?\s+pages?|pricing\s+page|contact\s+page|home\s+page|faq\s+page)\b/i, "Stated pages / page structure"],
    [/\b(book|booking|appointment|slots?|schedul)\b/i, "Online booking workflow"],
    [/\b(whatsapp|sms|notifications?|reminders?)\b/i, "Automated reminder / notification integration"],
    [/\b(order(?:\s+food)?|cart|checkout|e-?commerce)\b/i, "Online ordering / checkout flow"],
    [/\b(pay|payment|upi|razorpay|stripe|paypal)\b/i, "Online payment integration (as specified)"],
    [/\b(gallery|at\s+least\s+\d+\s+photos?)\b/i, "Image gallery (matching stated scope)"],
    [/\b(contact\s+form|emails?\s+me|email\s+delivery)\b/i, "Contact form with email delivery"],
    [/\b(login|sign[- ]?in|account|register|admin)\b/i, "User login / admin access"],
    [/\b(dashboard|report|analytics|export|csv|excel)\b/i, "Dashboard views and data export"]
  ];

  // Builds main Confirmed-only checklist items, explicit To be confirmed items,
  // and separate unconfirmed suggestions that are never exported as confirmed brief deliverables.
  function buildDeliverables(confirmed, unclear, missing, extraSuggestions) {
    const confItems = Array.isArray(confirmed) ? confirmed : [];
    const unclearItems = Array.isArray(unclear) ? unclear : [];
    const missingItems = Array.isArray(missing) ? missing : [];
    const extra = Array.isArray(extraSuggestions) ? extraSuggestions : [];

    const confirmedChecklist = [];
    const seenConf = new Set();

    for (const item of confItems) {
      if (!item || typeof item !== "object") continue;
      const text = typeof item.text === "string" ? item.text.trim() : "";
      const quote = typeof item.quote === "string" ? item.quote.trim() : "";
      const cleanRaw = stripHtmlTags(text || quote);
      const clauses = extractClauses(cleanRaw, /.*/).filter(c => !NEGATION_RE.test(c));
      const haystack = clauses.length ? clauses.join("; ") : cleanRaw;
      if (!haystack || (NEGATION_RE.test(cleanRaw) && clauses.length === 0)) continue;

      for (const [re, label, guard] of CONFIRMED_DELIV) {
        if (re.test(haystack) && (!guard || guard(haystack))) {
          const key = label.toLowerCase();
          if (!seenConf.has(key)) {
            seenConf.add(key);
            confirmedChecklist.push({
              text: label,
              sourceQuote: quote || text,
              confirmed: true
            });
          }
        }
      }
    }

    const tbcChecklist = [];
    const seenTbc = new Set();
    const addTbc = label => {
      const k = label.toLowerCase();
      if (!seenTbc.has(k)) {
        seenTbc.add(k);
        tbcChecklist.push({ text: label, confirmed: false });
      }
    };

    if (confirmedChecklist.length === 0) {
      addTbc("Core project deliverables — To be confirmed");
    }

    const missingTopics = missingItems.map(m => String(m && m.topic || "").toLowerCase());
    if (missingTopics.some(t => t.includes("platform"))) {
      addTbc("Target platform build — To be confirmed");
    }
    if (unclearItems.some(u => /\b(ai|smart|intelligent)\b/i.test(`${u && u.quote || ""} ${u && u.why || ""}`))) {
      addTbc("AI / smart feature deliverables — To be confirmed");
    }
    if (missingTopics.some(t => t.includes("content"))) {
      addTbc("Content and asset delivery — To be confirmed");
    }
    if (missingTopics.some(t => t.includes("host") || t.includes("domain")) || !/\b(host|domain|vercel|netlify|aws|server)\b/i.test(confItems.map(x => `${x.text} ${x.quote}`).join(" "))) {
      addTbc("Hosting, deployment, and handover deliverables — To be confirmed");
    }

    const suggested = [];
    const seenSug = new Set();
    const addSug = s => {
      const clean = typeof s === "string" ? s.trim() : "";
      if (!clean) return;
      const k = clean.toLowerCase();
      if (seenConf.has(k) || seenTbc.has(k) || seenSug.has(k)) return;
      seenSug.add(k);
      suggested.push(clean);
    };

    // Include unconfirmed AI/rule suggestions + unclear-triggered DELIV + GEN purely as non-confirmed suggestions.
    extra.forEach(addSug);
    const allConfAndUnclear = [
      ...confItems.map(x => `${x && x.text || ""} ${x && x.quote || ""}`),
      ...unclearItems.map(x => `${x && x.quote || ""} ${x && x.why || ""}`)
    ].join("\n");
    DELIV.forEach(([re, items]) => {
      if (re.test(allConfAndUnclear)) items.forEach(addSug);
    });
    GEN.forEach(addSug);

    return {
      confirmedChecklist,
      tbcChecklist,
      suggested
    };
  }

  const DRAFT_BRIEF_FIELDS = [
    {
      key: "projectType",
      label: "Project type or deliverable",
      splitClauses: true,
      re: /\b(website|web\s?app|mobile\s?app|android\s?app|ios\s?app|app|portfolio|landing\s?page|e-?commerce|online\s?store|shop|portal|dashboard|platform|crm|cms|blog|saas|microsite|redesign|prototype|mvp|(?:static\s+(?:html\s+)?|(?:web|\d+[- ]page)\s+)site)\b/i,
      guard: haystack => !PROJECT_FEATURE_ONLY.test(haystack) || PROJECT_TYPE_EXPLICIT.test(haystack)
    },
    {
      key: "pagesOrScope",
      label: "Pages or scope",
      splitClauses: true,
      re: /(\b\d+[- ]pages?\b|\bpages?\b|\b(home|about|services?|pricing|faq|blog|menu|catalogue|catalog|profile|admin\s?panel|screens?|views?|modules?|sections?)\b|\bcontact(?!\s+form)\b|\bfor\s+\d+\s+(users?|students?|doctors?|photos?|products?|reps?|events?)\b|\bat\s+least\s+\d+\b|\bacross\s+\d+\b)/i
    },
    {
      key: "keyFeatures",
      label: "Key features",
      splitClauses: true,
      re: /\b(order|cart|checkout|pay|payment|upi|razorpay|stripe|paypal|gallery|contact\s?form|form|email|emails|sms|whatsapp|booking|book|appointment|slots?|reminders?|login|sign[- ]?in|register|registration|qr|ticket|upload|csv|excel|export|search|filter|track|dashboard|analytics|report|admin|notifications?|chat|chatbot|recommend)\b/i
    },
    {
      key: "contentProvidedBy",
      label: "Content provided by",
      splitClauses: true,
      re: /(?:(?:client|we|i|you|team|agency|owner|they|designer|developer)\s+(?:will\s+|must\s+|is\s+responsible\s+for\s+|are\s+responsible\s+for\s+)?(?:provide|provides|provided|providing|send|supply|supplies|supplying|write|writes|shoot|create|deliver|have|owns?|upload|handle|handles)\b.*?\b(?:logo|content|copy|text|photos?|images?|videos?|branding|assets?|media)\b|\b(?:logo|content|copy|text|photos?|images?|videos?|branding|assets?|media)\b.*?\b(?:provided\s+by|supplied\s+by|uploaded\s+by|written\s+by|handled\s+by|ready\s+in|ready\b|already\s+have|from\s+(?:client|us|me|you))|\bgoogle\s+drive\b)/i
    },
    {
      key: "responsibilities",
      label: "Responsibilities",
      splitClauses: true,
      re: /\b((?:the\s+)?(?:client|we|i|you|team|agency|owner|they|vendor|developer|designer|dr\.?\s+\w+|manager)\s+(?:will\s+|must\s+|is\s+|are\s+)?(?:responsible\s+for|provide|provides|send|supply|supplies|handles?|owns?|gives?\s+(?:final\s+)?approval|approves?|manages?|writes?|hosts?|maintains?|sets?\s+up)|(?:provided|supplied|handled|managed|hosted|approved|owned|written|uploaded)\s+by\b|final\s+approval)\b/i
    },
    {
      key: "deadline",
      label: "Deadline",
      splitClauses: true,
      re: /\b(\d{1,2}(?:st|nd|rd|th)?\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*\s+\d{1,2}|\d{4}-\d{2}-\d{2}|(?:before|by|until|in)\s+(?:\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*(?:\s+\d{1,2})?|\d+\s+(?:week|month|day)s?)|within\s+\d+\s+(?:week|month|day)s?|\d+\s+(?:week|month|day)s?)\b/i
    },
    {
      key: "definitionOfDone",
      label: "Definition of done",
      splitClauses: true,
      re: /\b(approval|sign[- ]?off|final\s+approval|definition\s+of\s+done|acceptance|kpi|success\s+measure|goal|target|increase|reduce|\d+\s?%|handover|source\s+code|testing|live\s+on|tested\s+on)\b/i
    },
    {
      key: "budget",
      label: "Budget",
      splitClauses: true,
      re: /(₹|\$|€|£|\brs\.?\s*\d|\d[\d,]*\s*(?:inr|usd|eur|gbp|k)\b|\bbudget\s+(?:is|of)\s+[^\s]*\d|\bfixed\s+(?:price|fee|budget)\b)/i
    },
    {
      key: "revisions",
      label: "Revisions",
      splitClauses: true,
      re: /\b(revisions?|rounds?\s+of\s+(?:feedback|revisions?|changes?|edits?)|iterations?|re-?works?|edits?\s+included)\b/i
    },
    {
      key: "platformOrHosting",
      label: "Platform or hosting",
      splitClauses: true,
      re: /\b(android|ios|iphone|ipad|mobile\s+app|desktop|pwa|webflow|wordpress|shopify|static\s+html|react|next\.?js|host|hosting|hosted|domain|server|cloud|aws|vercel|netlify|github\s+pages)\b/i
    }
  ];

  function extractClauses(display, re) {
    const parts = display
      .split(/\s*,\s+(?:and\s+)?|\s*;\s*/)
      .map(p => p.trim().replace(/^and\s+/i, "").replace(/\.$/, "").trim())
      .filter(Boolean);
    if (parts.length <= 1) return [display];
    const matching = parts.filter(p => re.test(p));
    return matching.length > 0 ? matching : [display];
  }

  // Built strictly from confirmed items; never reads unclear, missing, or guesses.
  function buildDraftBrief(confirmed) {
    const items = Array.isArray(confirmed) ? confirmed : [];
    return DRAFT_BRIEF_FIELDS.map(field => {
      const matched = [];
      const seen = new Set();
      for (const item of items) {
        if (!item || typeof item !== "object") continue;
        const text = typeof item.text === "string" ? item.text.trim() : "";
        const quote = typeof item.quote === "string" ? item.quote.trim() : "";
        const display = stripHtmlTags(text || quote);
        if (!display) continue;
        const positiveDisplay = extractClauses(display, /.*/).filter(c => !NEGATION_RE.test(c));
        const usableDisplay = (field.key === "pagesOrScope" || field.key === "keyFeatures")
          ? positiveDisplay.join("; ")
          : display;
        if (!usableDisplay) continue;
        const cleanQuote = stripHtmlTags(quote);
        const positiveQuote = (field.key === "pagesOrScope" || field.key === "keyFeatures")
          ? extractClauses(cleanQuote, /.*/).filter(c => !NEGATION_RE.test(c)).join("; ")
          : cleanQuote;
        const haystack = `${usableDisplay} ${positiveQuote}`.trim();
        if (field.re.test(haystack) && (!field.guard || field.guard(haystack))) {
          const candidates = field.splitClauses ? extractClauses(usableDisplay, field.re) : [usableDisplay];
          for (const candidate of candidates) {
            if ((field.key === "pagesOrScope" || field.key === "keyFeatures") && NEGATION_RE.test(candidate)) continue;
            const norm = candidate.toLowerCase();
            if (!seen.has(norm)) {
              seen.add(norm);
              matched.push(candidate);
            }
          }
        }
      }
      const value = matched.length === 0
        ? "To be confirmed"
        : (matched.length === 1 ? matched[0] : matched.map(v => v.replace(/\.$/, "")).join("; "));
      return {
        key: field.key,
        label: field.label,
        value,
        isConfirmed: matched.length > 0
      };
    });
  }

  const ABBREV_END = /\b(?:Rs|Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|No|vs|etc|approx|e\.g|i\.e)\.$/i;

  function split(t) {
    const out = [];
    String(t || "").split(/\n+/).forEach(line => {
      const rawParts = line.split(/(?<=[.!?;])\s+/);
      const merged = [];
      for (const part of rawParts) {
        if (merged.length > 0 && ABBREV_END.test(merged[merged.length - 1].trim())) {
          merged[merged.length - 1] = merged[merged.length - 1] + " " + part;
        } else {
          merged.push(part);
        }
      }
      merged.forEach(s => {
        const trimmed = s.trim();
        if (trimmed.length > 3) out.push(trimmed);
      });
    });
    return out;
  }

  function splitCompoundClauses(sentence) {
    const clean = String(sentence || "").trim();
    if (!clean) return [];
    const parts = clean
      .split(/\s*[,;]\s+|\s+and\s+(?=(?:also\s+|budget|modern|fast|nice|clean|simple|sleek|maybe|might|perhaps|probably|some|we|i|they|client|launch|want|need|do not|don't)\b)/i)
      .map(p => p.trim())
      .filter(p => p.length > 3);
    return parts.length > 0 ? parts : [clean];
  }

  function analyse(text) {
    const input = String(text || "");
    const confirmed = [];
    const unclear = [];
    const missing = [];
    const groupedQuestions = [];
    const seenQuestions = new Set();

    const addQuestion = q => {
      const key = String(q || "").trim().toLowerCase();
      if (key && !seenQuestions.has(key)) {
        seenQuestions.add(key);
        groupedQuestions.push(q.trim());
      }
    };

    split(input).forEach(s => {
      const matchedRanges = [];
      const sentenceUnclear = [];

      for (const [re, why, ask] of VAGUE) {
        const globalRe = new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g");
        let m;
        while ((m = globalRe.exec(s)) !== null) {
          const start = m.index;
          const end = start + m[0].length;
          if (matchedRanges.some(r => start < r.end && end > r.start)) continue;
          matchedRanges.push({ start, end });
          const term = m[0].trim();
          sentenceUnclear.push({
            index: start,
            quote: term,
            why,
            askFn: ask,
            question: ask([term])
          });
        }
      }

      sentenceUnclear.sort((a, b) => a.index - b.index);
      const byCategory = new Map();
      for (const u of sentenceUnclear) {
        unclear.push({ quote: u.quote, why: u.why, question: u.question });
        if (!byCategory.has(u.why)) {
          byCategory.set(u.why, { askFn: u.askFn, terms: [] });
        }
        byCategory.get(u.why).terms.push(u.quote);
      }

      for (const group of byCategory.values()) {
        addQuestion(group.askFn(group.terms));
      }

      if (sentenceUnclear.length === 0) {
        if (!NEGATION_RE.test(s) && (REQV.test(s) || RESPV.test(s) || /\d/.test(s))) {
          const display = stripHtmlTags(s) || s;
          confirmed.push({ text: display, quote: s });
        }
      } else if (!HEDGED.test(s) && !NEGATION_RE.test(s) && (REQV.test(s) || RESPV.test(s)) && CONCRETE_DETAIL.test(s)) {
        const display = stripHtmlTags(s) || s;
        confirmed.push({ text: display, quote: s });
      } else if (s.length >= 60 || HEDGED.test(s)) {
        const clauses = splitCompoundClauses(s);
        for (const clause of clauses) {
          if (HEDGED.test(clause) || NEGATION_RE.test(clause)) continue;
          const clauseVague = VAGUE.some(([re]) => {
            const testRe = new RegExp(re.source, re.flags.replace("g", ""));
            return testRe.test(clause);
          });
          if (!clauseVague && (REQV.test(clause) || RESPV.test(clause)) && CONCRETE_DETAIL.test(clause)) {
            const display = stripHtmlTags(clause) || clause;
            confirmed.push({ text: display, quote: clause });
          } else if ((REQV.test(clause) || RESPV.test(clause)) && CONCRETE_DETAIL.test(clause) && /\b(website|online ordering|contact form|booking|upi|razorpay|stripe)\b/i.test(clause)) {
            const trimmedClause = clause.replace(/\s+and\s+(?:modern|fast|nice|clean|simple|sleek)\b.*$/i, "").trim();
            if (trimmedClause && !HEDGED.test(trimmedClause) && !NEGATION_RE.test(trimmedClause) && input.includes(trimmedClause)) {
              const display = stripHtmlTags(trimmedClause) || trimmedClause;
              confirmed.push({ text: display, quote: trimmedClause });
            }
          }
        }
      }
    });

    const hasBudgetUnclear = unclear.some(u => u.why === "Budget is not a number");
    const hasTimingUnclear = unclear.some(u => u.why === "Timing is not a date");

    MISS.forEach(([topic, re, question]) => {
      if (!re.test(input)) {
        missing.push({ topic, question });
        if (topic === "Budget" && hasBudgetUnclear) return;
        if (topic === "Deadline" && hasTimingUnclear) return;
        addQuestion(question);
      }
    });

    const deliv = buildDeliverables(confirmed, unclear, missing, []);

    return {
      confirmed,
      unclear,
      missing,
      deliverables: deliv.confirmedChecklist.map(d => d.text),
      questions: groupedQuestions,
      mode: "rules"
    };
  }

  return {
    SAMPLES,
    VAGUE,
    REQV,
    RESPV,
    CONCRETE_DETAIL,
    HEDGED,
    MISS,
    DELIV,
    CONFIRMED_DELIV,
    GEN,
    DRAFT_BRIEF_FIELDS,
    buildDraftBrief,
    buildDeliverables,
    split,
    stripHtmlTags,
    analyse
  };
});
