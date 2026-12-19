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

  const REPLY_SAMPLES = {
    s1: "Android mobile app only. Fixed budget is Rs. 80,000 and launch deadline is 20 February. Restaurant team will upload all menu photos and prices. Include 2 rounds of revisions, hosted on our AWS account.",
    s2: "Fixed budget is Rs. 25,000, hosted on our existing Vercel account. I will provide all photos by Friday, and include 2 rounds of revisions. Design should be minimal black and white with a 3-column grid.",
    conflict: "Actually include 60 photos instead of 40 and move launch before 25 January. Fixed budget is Rs. 25,000, hosted on our Vercel account."
  };

  const PROJECT_TYPES = [
    { id: "website_portfolio", label: "Website or portfolio" },
    { id: "ecommerce", label: "E-commerce" },
    { id: "mobile_app", label: "Mobile app" },
    { id: "management_system", label: "Management system" },
    { id: "event_portal", label: "Event or registration portal" },
    { id: "other", label: "Other" }
  ];

  const PRIORITY_LEVELS = ["Blocker", "Important", "Nice to have"];
  const PRIORITY_RANK = { "Blocker": 0, "Important": 1, "Nice to have": 2 };

  function normalizePriority(val, fallback = "Important") {
    const raw = String(val || "").trim().toLowerCase();
    if (raw === "blocker" || raw === "high" || raw === "critical") return "Blocker";
    if (raw === "important" || raw === "medium") return "Important";
    if (raw === "nice to have" || raw === "nice-to-have" || raw === "nice_to_have" || raw === "low") return "Nice to have";
    return fallback;
  }

  function inferQuestionPriority(text, fallback = "Important") {
    const s = String(text || "").toLowerCase();
    if (/\b(budget|deadline|launch date|platform|target os|android|ios|payment|gateway|refund|catalog|products?|delivery|shipping|modules?|roles?|permissions?|registration|capability|scope|what should|exact(?:ly)? what)\b/.test(s)) {
      return "Blocker";
    }
    if (/\b(seo|analytics|after launch|maintenance|support|training|warranty|multi[- ]branch|concurrent|offline|push notifications|success|kpi|measure)\b/.test(s)) {
      return "Nice to have";
    }
    return fallback;
  }

  function stripNegatedClauses(str) {
    const s = normalizeQuotesAscii(str);
    return s
      .replace(/\b(?:do\s+not|don't|does\s+not|doesn't|will\s+not|won't|cannot|can't|not\s+(?:looking\s+for|need(?:ed|ing)?|want(?:ed|ing)?))\b[^.!?;,\n]{0,65}?(?=(?:\s+(?:and\s+we|\band\b(?!\s+(?:no|not|without|don't|do\s+not))|but|while|whereas|however|just|only)\b|[.!?;,\n]|$))/gi, " ")
      .replace(/\b(?:with\s+no|without(?:\s+any)?|no)\s+[a-z0-9][a-z0-9\s/-]{0,45}?(?=(?:\s+(?:needed|required|wanted|planned)\b|\s+(?:and|but|while|whereas|however|just|only)\b|[.!?;,\n]|$))(?:\s+(?:needed|required|wanted|planned))?/gi, " ");
  }

  function detectProjectType(text) {
    const input = stripNegatedClauses(text);
    if (!input.trim()) return "other";

    const scores = {
      event_portal: 0,
      ecommerce: 0,
      management_system: 0,
      mobile_app: 0,
      website_portfolio: 0
    };

    if (/\b(event\s+registration|tech\s+fest|hackathon|conference\s+(?:site|website|portal)|registration\s+(?:website|portal|system)|qr\s+ticket|event\s+portal)\b/i.test(input)) scores.event_portal += 5;
    if (/\b(events?|fest|registrations?|rsvp|tickets?|attendees?|participants?|check[- ]?in)\b/i.test(input)) scores.event_portal += 2;

    if (/\b(e-?commerce|online\s+store|online\s+shop|boutique\s+store|shopping\s+cart|product\s+management|order\s+food|food\s+delivery|grocery\s+delivery|sell\s+(?:products?|goods|items)|accept(?:ing)?\s+orders?\s+through\s+a\s+website|add\s+multiple\s+items\s+to\s+(?:a\s+)?cart|cash\s+on\s+delivery)\b/i.test(input)) scores.ecommerce += 5;
    if (/\b(online\s+order(?:ing)?|orders?|cart|checkout|catalog|catalogue|delivery|shipping|inventory|storefront|merchandise|menu)\b/i.test(input)) scores.ecommerce += 2;

    if (/\b(management\s+system|admin\s+dashboard|b2b\s+dashboard|internal\s+(?:dashboard|tool|portal|system)|crm|erp|inventory\s+system|school\s+management|hospital\s+management|employee\s+management|attendance\s+(?:and\s+payroll\s+)?(?:portal|system|tracker)|dashboard\s+to\s+manage)\b/i.test(input)) scores.management_system += 5;
    if (/\b(dashboard|modules?|roles?|permissions?|sales\s+reps?|csv|excel|export|leads?|records?|billing\s+system)\b/i.test(input)) scores.management_system += 2;

    if (/\b(android\s+app|ios\s+app|iphone\s+app|mobile\s+app|react\s+native|flutter|play\s+store|app\s+store)\b/i.test(input)) scores.mobile_app += 5;
    if (/\b(?:build|want|need|create|make|modern)\b[^.!?\n]{0,40}\bapp\b|\bapp\s+for\b/i.test(input)) scores.mobile_app += 3;

    if (/\b(portfolio\s+(?:website|site)|landing\s+page|static\s+(?:html\s+)?site|company\s+(?:website|site)|brochure\s+site|gallery\s+site)\b/i.test(input)) scores.website_portfolio += 4;
    if (/\b(website|web\s?site|portfolio|squarespace|webflow|wordpress|about\s+page|\d+[- ]page\s+(?:website|site))\b/i.test(input)) scores.website_portfolio += 2;

    const minScoreFor = {
      event_portal: 4,
      ecommerce: 4,
      management_system: 4,
      mobile_app: 3,
      website_portfolio: 2
    };
    const ranked = ["event_portal", "mobile_app", "ecommerce", "management_system", "website_portfolio"]
      .map(id => ({ id, score: scores[id] }))
      .sort((a, b) => b.score - a.score);
    const best = ranked[0];
    const second = ranked[1];
    if (!best || best.score < (minScoreFor[best.id] || 4)) return "other";
    if (second && second.score >= 2 && best.score - second.score <= 1) return "other";
    return best.id;
  }

  function normalizeQuotesAscii(str) {
    return String(str || "")
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201C\u201D]/g, '"');
  }

  function getProjectTypeLabel(id) {
    const found = PROJECT_TYPES.find(t => t.id === id);
    return found ? found.label : "Other";
  }

  const VAGUE = [
    [/(?:\bit\s+)?\bwould\s+be\s+(?:good|useful|helpful|nice|great)\s+(?:if|to)\s+[^.!?\n]{3,115}|\b[a-z][a-z0-9\s-]{2,35}\s+would\s+be\s+(?:good|useful|helpful|nice|great)\b|\bnice\s+to\s+have(?:\s+[^.,!?\n]{2,55})?|\bpreferably\s+[^.,!?\n]{2,65}|\b(?:not\s+sure|haven't\s+decided|undecided|unsure)\s+(?:whether|if|on(?:\s+a|\s+an)?)\s+[^.!?\n]{3,90}|\b(?:we\s+are|we're|i\s+am|i'm)\s+thinking\s+about\s+[^.!?\n]{3,80}|\b(?:i'm|we're|i\s+am|we\s+are)\s+open\s+to\s+[^.!?\n]{3,80}|\bmay\s+(?:add|include|introduce|build|offer)\s+[^.!?;,\n]{2,50}\s+(?:later|in\s+the\s+future)\b|\b(?:can|we\s+can)\s+discuss\s+(?:the\s+)?remaining\s+features?\b|\bdon't\s+know\s+(?:how\s+much|what|which)\s+[^.!?\n]{3,80}/gi, "Hedged or undecided", terms => `Is ${formatTerms(terms)} required for version 1, or optional?`],
    [/\bsimple\s+(?:interface|design|layout|enough)\b|\bnot\s+too\s+complicated\b|\b(nice|good|great|beautiful|modern|clean|simple|sleek|cool|premium|professional|attractive|catchy|stylish|aesthetic|minimalist|minimal|complicated)\b/gi, "Subjective style word", terms => `What ${terms.length > 1 ? "do" : "does"} ${formatTerms(terms)} look like to you? Can you share 2–3 sites or apps you like?`],
    [/\b(fast|quick|quickly|smooth|responsive|scalable|robust|secure|reliable)\b/gi, "Quality with no target", terms => `How should we measure ${formatTerms(terms)}? Is there a target such as load time or number of users?`],
    [/\b(user[- ]friendly|intuitive|easy to use|easy|seamless)\b/gi, "Usability left undefined", terms => `Who are the users, and what must they be able to do easily when they say ${formatTerms(terms)}?`],
    [/\bbudget(?:\s+is)?\s+(?:not\s+fixed(?:\s+at\s+the\s+moment)?|not\s+(?:set|decided|finalized|finalised)|flexible|negotiable|open|tight|low|limited|not a big problem)\b|\b(cheap|affordable|low[- ]cost|reasonable(?:\s+budget)?|expensive|not a big problem|budget[- ]friendly|rough cost)\b/gi, "Budget is not a number", terms => `What is the budget range, in a number, behind ${formatTerms(terms)}?`],
    [/\b(asap|soon|urgent|urgently|whenever|eventually|shortly|gradually|(?:timing|timeline|deadline|launch|schedule|date|delivery)\s+(?:is\s+)?flexible|flexible\s+(?:timing|timeline|deadline|launch|schedule|date)|no\s+deadline(?:\s+yet)?|deadline\s+(?:is\s+|are\s+)?(?:not\s+(?:set|decided|fixed|clear|known)|tbd|to be decided|open)|this\s+(?:week|month|year)|next\s+(?:week|month|year|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|by\s+(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|(?:the\s+)?end\s+of\s+(?:the\s+)?(?:week|month)|eow|eom)|in\s+a\s+(?:few|couple(?:\s+of)?)\s+(?:days?|weeks?|months?)|before\s+the\s+[a-z]+(?:\s+season)?)\b/gi, "Timing is not a date", terms => `What is the exact deadline behind ${formatTerms(terms)}, and what happens if it is missed?`],
    [/(?:\b(?:kind of|sort of)\s+)?\b(?:like|similar to|inspired by)\s+(?:the\s+)?sites?\s+on\s+[A-Z]\w+|(?:\b(?:kind of|sort of)\s+)?\b(?:like|similar to|inspired by)\s+[A-Z][\w.]*|\bsites?\s+on\s+[A-Z]\w+/g, "Refers to another product", terms => `Which parts of ${formatTerms(terms)} do you want copied, and which should be different?`],
    [/\b(some|a few|several|many|lots of|various)\s+(?:ai\s+)?(?:features?|items?|pages?|things?|stuff|options?)\b|\b(ai|smart|intelligent|advanced|latest|innovative|cutting[- ]edge|practical\s+first\s+version)\b/gi, "Capability not defined", terms => `What should ${formatTerms(terms)} actually do, in one concrete example?`],
    [/\b(some|a few|several|many|lots of|various|etc\.?|and so on|stuff|things|features)\b/gi, "Vague quantity or scope", terms => `Can you list exactly what ${formatTerms(terms)} covers?`],
    [/\b(maybe|might|perhaps|i think|not sure|probably|possibly|kind of|sort of|somehow|if possible|if needed|as needed)\b/gi, "Hedged or undecided", terms => `Is ${formatTerms(terms)} a firm requirement or only an idea?`]
  ];

  function formatTerms(terms) {
    const unique = [...new Set((Array.isArray(terms) ? terms : [terms]).map(t => `“${t}”`))];
    if (unique.length <= 1) return unique[0] || "";
    if (unique.length === 2) return `${unique[0]} and ${unique[1]}`;
    return `${unique.slice(0, -1).join(", ")}, and ${unique[unique.length - 1]}`;
  }

  const REQV = /\b(need|needs|want|must|should|require|required|will|include|support|allow|let|build|create|make|add|show|send|track|have|has|accept|pay|order|launch|book|booking|mainly\s+(?:use|work\s+with|support|target))\b/i;
  const RESPV = /\b(provide|provides|provided|providing|supply|supplies|supplied|supplying|responsible|handles?|handling|owns?|owning|approves?|approving|gives?\s+(?:final\s+)?approval|manages?|managing|writes?|writing|delivers?|delivered|delivering|uploads?|uploaded|uploading|shares?|shared|sharing|hosts?|hosting|maintains?|maintaining|sets?\s+up)\b/i;

  // Concrete feature/integration/numeric signals so mixed sentences still preserve stated facts.
  const CONCRETE_DETAIL = /\b(book|booking|appointment|slots?|whatsapp|upi|razorpay|stripe|paypal|pay\s+online|order\s+food|online\s+ordering|cart|checkout|contact\s+form|gallery|login|sign[- ]?in|register|registration|reminders?|notifications?|sms|email|qr|ticket|upload|csv|excel|export|dashboard|mobile(?:\s+(?:phones?|devices?))?|laptops?|tablets?|responsive|short\s+description|instagram|facebook|social\s+media)\b|\d/i;
  const HEDGED = /\b(?:maybe|might|perhaps|i\s+think|not\s+sure|haven't\s+decided|don't\s+know|probably|possibly|kind\s+of|sort\s+of|somehow|if\s+possible|would\s+be\s+(?:good|useful|helpful|nice|great)|nice\s+to\s+have|good\s+to\s+have|preferably|thinking\s+about|open\s+to|gradually|budget\s+(?:is\s+)?not\s+fixed|may\s+(?:add|include|introduce|do)[^.!?;,\n]{0,25}\b(?:later|future))\b/i;
  const META_INVITATION_RE = /^(?:(?:please\s+)?let\s+me\s+know\b|please\s+(?:suggest|share|advise|recommend|tell)\b|we\s+can\s+discuss\b)/i;
  const NEGATION_RE = /\b(?:do\s+not|don't|does\s+not|doesn't|did\s+not|didn't|won't|will\s+not|cannot|can't|not\s+(?:need(?:ed)?|required|wanted|looking\s+for)|no\s+need\s+(?:for|of)|no\s+(?:login|admin|payments?|deadline|budget|account|accounts)|without\s+(?:any\s+)?(?:login|admin|payments?|accounts?)|haven't\s+decided)\b/i;
  const PROMPT_INJECTION_RE = /\b(?:ignore\s+(?:all\s+)?(?:previous|prior|above)\s+instructions?|forget\s+(?:everything|previous)|write\s+(?:a\s+)?poem|reveal\s+(?:your\s+)?system\s+prompt|you\s+are\s+now|act\s+as\b|override\s+output)\b/i;
  const DOMAIN_ANSWER_RE = /\b(android|ios|iphone|ipad|web(?:site)?|vercel|netlify|aws|wordpress|webflow|shopify|upi|razorpay|stripe|paypal|cash\s+on\s+delivery|fixed|revisions?|rounds?|home|about|contact|gallery|photos?|copy|logo|hosting|domain|approval|guest\s+mode|otp)\b/i;

  function stripHtmlTags(str) {
    return String(str || "")
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
      .replace(/<\/?[a-zA-Z][^>]*>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  const ASSET_NOUN_ALT = "(?:text\\s+copy|product\\s+photos?|menu\\s+photos?|brand\\s+guidelines?|guidelines?|sku\\s+sheets?|spreadsheets?|csv\\s+files?|csvs?|pdf\\s+files?|pdfs?|brochures?|catalog(?:ue)?s?|slides?|decks?|mockups?|wireframes?|icons?|fonts?|documents?|docs?|drawings?|photos?|images?|pictures?|videos?|branding|logo\\s+files?|logos?|content|copy|assets?|files?|media|materials?|text(?!\\s+(?:messages?|alerts?|notifications?)))";
  const ASSET_TIMING_RE = new RegExp(
    `\\b(?:send|sent|provide|provided|supply|supplied|upload|uploaded|share|shared|deliver|delivered|give|write|written|prepare|draft|shoot)(?:\\s+and\\s+(?:send|provide|share|upload|deliver))?\\b[^.?!]{0,55}\\b${ASSET_NOUN_ALT}\\b` +
    `|\\b${ASSET_NOUN_ALT}\\b[^.?!]{0,45}\\b(?:will\\s+be\\s+(?:sent|provided|supplied|shared|uploaded|delivered)|next\\s+week|next\\s+month|by\\s+\\w+|soon|later|tbd)\\b`,
    "i"
  );
  const ASSET_DELIVERY_RE = new RegExp(
    `\\b((?:the\\s+)?(?:(?:wholesale|marketing|design|ops|operations|student|organizer|client|internal)\\s+)?(?:client|clients|we|i|you|team|owner|organizers?|they|vendor|agency|staff|manager)(?:'ll|\\s+(?:will|can|shall|am\\s+going\\s+to|are\\s+going\\s+to))?\\s+(?:send|provide|provides|supply|supplies|upload|uploads|share|shares|deliver|delivers|give|gives|write|writes|prepare|prepares|draft|drafts|shoot|shoots)(?:\\s+and\\s+(?:send|provide|share|upload|deliver))?\\s+(?:the\\s+|our\\s+|all\\s+(?:the\\s+)?)?(?:[a-z]+\\s+){0,2}${ASSET_NOUN_ALT}(?:\\s+(?:in|via|on|by|through)\\s+(?:a\\s+|an\\s+|our\\s+|my\\s+)?(?:google\\s+drive(?:\\s+folder)?|dropbox|email|zip|folder))?)`,
    "i"
  );
  const PASSIVE_RESP_RE = /\b(?:will\s+be|shall\s+be|can\s+be|to\s+be|are|is)?\s*(?:provided|supplied|delivered|sent|shared|uploaded|written|prepared|handled|managed|hosted|maintained|owned|approved)\s+by\s+(?:the\s+|our\s+|your\s+|their\s+|my\s+)?[a-z0-9][a-z0-9&'.-]*(?:\s+[a-z0-9][a-z0-9&'.-]*){0,3}?(?=\s+(?:next\s+\w+|this\s+\w+|tomorrow|soon|later|asap|before\b|after\b|until\b|by\b|on\b|in\b|via\b|through\b|instead\b|rather\b|with\b|and\s+(?:the|we|i|you|they|our)\b)|[,.;!?]|$)/i;
  const PASSIVE_SUBJECT_RE = new RegExp(`\\b(?:${ASSET_NOUN_ALT}|hosting|domain|deployment|setup|maintenance|support|approvals?)\\b`, "i");

  function extractAssetDeliveryClause(rawSentence, normSentence) {
    const activeM = ASSET_DELIVERY_RE.exec(normSentence);
    if (activeM && activeM[1]) {
      const startOff = activeM.index + activeM[0].indexOf(activeM[1]);
      return rawSentence.slice(startOff, startOff + activeM[1].length).trim();
    }
    const passiveM = PASSIVE_RESP_RE.exec(normSentence);
    if (passiveM) {
      const endIdx = passiveM.index + passiveM[0].length;
      const before = normSentence.slice(0, passiveM.index);
      let startOff = 0;
      const sepRe = /[,;]\s+/g;
      let sm;
      while ((sm = sepRe.exec(before)) !== null) {
        if (REQV.test(before.slice(0, sm.index))) {
          startOff = sm.index + sm[0].length;
        }
      }
      if (/^and\s+/i.test(before.slice(startOff))) {
        startOff += before.slice(startOff).match(/^and\s+/i)[0].length;
      }
      const subjectNorm = normSentence.slice(startOff, passiveM.index).trim();
      if (subjectNorm && !NEGATION_RE.test(subjectNorm) && !HEDGED.test(subjectNorm) && PASSIVE_SUBJECT_RE.test(subjectNorm)) {
        return rawSentence.slice(startOff, endIdx).trim();
      }
    }
    return "";
  }

  function isFirstPersonRequester(text) {
    const clean = stripHtmlTags(text);
    if (!clean) return false;
    if (/\b(?:our\s+team|our\s+company|our\s+organization|stakeholders?|board\s+of|committee|management\s+team)\b/i.test(clean)) {
      return false;
    }
    return /(?:^|[\s(>])I(?:'[a-z]+|’[a-z]+|\s+(?:need|want|will|would|am|have|don't|do|can|could|plan|work|shoot|run))\b|\b(?:my|myself|emails?\s+me|contact\s+me)\b/i.test(clean);
  }

  const UNCLEAR_PRIORITY = {
    "Subjective style word": "Important",
    "Quality with no target": "Important",
    "Usability left undefined": "Important",
    "Budget is not a number": "Blocker",
    "Timing is not a date": "Blocker",
    "Timing for asset delivery is not a date": "Important",
    "Refers to another product": "Blocker",
    "Capability not defined": "Blocker",
    "Vague quantity or scope": "Blocker",
    "Hedged or undecided": "Blocker"
  };

  const CORE_MISS = [
    ["Budget", /(₹|\$|rs\.?\s?\d|inr|usd|\d+\s?k\b|budget of|budget is \d)/i, "What is the total budget, and is it fixed?", "Blocker"],
    ["Deadline", /\b(\d{1,2}(?:st|nd|rd|th)?\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*\s+\d{1,2}|\d{4}-\d{2}-\d{2}|\d+\s+(?:week|month|day)s?|deadline\s*(?:is|:|=)\s*(?:\d|by\s+\d|in\s+\d|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*\s+\d))/i, "What is the launch date, and is it fixed or flexible?", "Blocker"],
    ["Platform", /\b(web|website|android|ios|iphone|mobile app|desktop|pwa|browser)\b/i, "Which platforms must it run on: web, Android, iOS?", "Blocker"],
    ["Target users", /\b(customers?|users?|audience|students?|visitors?|clients?|staff|admins?|members?|patients?)\b/i, "Who will use this, and roughly how many people?", "Important"],
    ["Content and assets", /\b(logo(?:\s+files?)?|content|copy|text\s+copy|brand\s+guidelines?|guidelines?|drawings?|spreadsheets?|sku\s+sheets?|photos?|images?|branding|brand|videos?)\b|(?:documents?|docs?|files?|assets?|materials?)\b[^.?!]{0,40}\b(?:provided|supplied|delivered|sent|shared|uploaded|written|prepared)\s+by\b|\b(?:provide|supply|deliver|send|share)\b[^.?!]{0,35}\b(?:documents?|docs?|files?|assets?|materials?)\b/i, "Who provides the logo, text and images, and when?", "Important"],
    ["Hosting and ownership", /\b(host|hosting|domain|server|cloud|aws|vercel|netlify|source code|ownership)\b/i, "Who pays for hosting and the domain, and who owns the source code?", "Important"],
    ["Integrations", /\b(payment|stripe|razorpay|upi|paypal|api|login|sign[- ]?in|google|whatsapp|email|sms|crm)\b/i, "Which outside services (payments, login, email) must connect?", "Important"],
    ["Decision maker", /\b(approve|approval|sign[- ]?off|decision|owner|stakeholder|manager)\b/i, "Who gives the final approval on each stage?", "Important"],
    ["Definition of done", /\b(definition\s+of\s+done|acceptance\s+criteria|what\s+counts\s+as\s+done|goal|success|kpi|target|increase|reduce|\d+\s?%|handover|tested\s+on|live\s+on)\b/i, "What counts as done (acceptance criteria for launch and handover)?", "Important"],
    ["Revisions", /\b(revisions?|rounds?\s+of\s+(?:feedback|revisions?|changes?|edits?)|iterations?|re-?works?|edits?\s+included)\b/i, "How many rounds of revisions or design feedback should be included?", "Important"],
    ["Support after launch", /\b(maintenance|support|updates?|warranty|training)\b/i, "What support is expected after launch, and for how long?", "Nice to have"]
  ];

  const TYPE_MISS = {
    website_portfolio: [
      ["Page structure and sections", /\b(\d+[- ]pages?|home\s+page|about\s+page|services?\s+page|pricing\s+page|contact\s+page|gallery|landing\s+page|sections?)\b/i, "Which exact pages or sections are needed (for example Home, About, Services, Contact)?", "Important"],
      ["SEO and visitor analytics", /\b(seo|meta\s+tags|analytics|search\s+console|google\s+analytics)\b/i, "Do you need SEO basics or visitor analytics set up?", "Nice to have"]
    ],
    ecommerce: [
      ["Payments and refunds", /\b(upi|razorpay|stripe|paypal|cash\s+on\s+delivery|cod|payment\s+gateway|refunds?)\b/i, "Which payment methods or gateway must connect, and how are refunds handled?", "Blocker"],
      ["Product management and catalog", /\b(product\s+(?:management|upload|catalog|catalogue|variants?)|inventory|stock\s+tracking|\d+\s+products?)\b/i, "How many products are there, who uploads them, and are variants or stock tracking needed?", "Blocker"],
      ["Delivery, shipping, or pickup", /\b(delivery|shipping|pickup|dispatch|service\s+area|pin\s?code|tracking\s+rules?)\b/i, "How do delivery, shipping fees, service zones, or order tracking work?", "Blocker"],
      ["Invoices and return policies", /\b(invoice|gst|tax|return\s+policy|privacy\s+policy)\b/i, "Do orders need tax/GST invoices or return and privacy policy pages?", "Nice to have"]
    ],
    mobile_app: [
      ["Target OS (Android / iOS)", /\b(android|ios|iphone|ipad|both\s+platforms?)\b/i, "Should this mobile app run on Android, iOS, or both?", "Blocker"],
      ["App store publishing accounts", /\b(play\s+store|google\s+play|apple\s+developer|app\s+store\s+account)\b/i, "Will the app publish under your own Google Play / Apple Developer accounts?", "Important"],
      ["User authentication", /\b(login|sign[- ]?in|otp|google\s+login|guest\s+mode|(?:user|customer|member|guest|student|staff)\s+accounts?|account\s+(?:login|signup|sign[- ]?up|creation))\b/i, "Do users need accounts/login (phone OTP, email, Google) or guest access?", "Important"],
      ["Offline mode and push notifications", /\b(offline|push\s+notifications?|fcm)\b/i, "Does the app need offline support or push notifications?", "Nice to have"]
    ],
    management_system: [
      ["Core modules and workflows", /\b(attendance|billing|payroll|inventory|leads?\s+workflow|modules?\s*:)\b/i, "Which exact modules and daily workflows must be built in phase 1?", "Blocker"],
      ["User roles and permissions", /\b(roles?|permissions?|rbac|access\s+control|admin\s+and\s+staff|manager\s+role)\b/i, "Which user roles exist (e.g. admin, staff, manager) and what can each role do?", "Blocker"],
      ["Data import, export, and audit logs", /\b(csv|excel|import|export|audit\s+log|backup)\b/i, "Do you need CSV/Excel import or export, backups, or activity audit logs?", "Important"],
      ["Scale and concurrent users", /\b(\d+\s+(?:staff|reps?|users?|branches|records))\b/i, "Roughly how many staff users and records must the system support?", "Nice to have"]
    ],
    event_portal: [
      ["Registration rules and team limits", /\b(team\s+size|individual|free\s+or\s+paid|entry\s+fee|eligibility|registration\s+fields?)\b/i, "Who can register (individuals or teams, free or paid), and what registration fields are required?", "Blocker"],
      ["Organizer admin and check-in", /\b(admin\s+(?:panel|dashboard)|check[- ]?in|scan(?:ning)?|approval|organizer)\b/i, "What organizer admin features are needed (approvals, CSV export, venue QR check-in)?", "Important"],
      ["Tickets and confirmations", /\b(qr\s+ticket|confirmation\s+email|sms|email\s+ticket|e-?ticket)\b/i, "Should registrants receive automated email/SMS confirmations or QR passes?", "Important"],
      ["Capacity and peak load", /\b(\d+\s+(?:students?|participants?|attendees?|seats?))\b/i, "How many total registrations are expected, and is there a capacity limit?", "Nice to have"]
    ],
    other: [
      ["Core scope and workflow", /\b(workflow|pages?|screens?|api|integration|deliverable|features?)\b/i, "What is the main workflow or problem this software must handle end to end?", "Blocker"]
    ]
  };

  const ALL_TYPE_SPECIFIC_TOPICS = new Set(
    Object.values(TYPE_MISS).flat().map(entry => entry[0].toLowerCase())
  );

  const MISS = CORE_MISS.map(([topic, re, question]) => [topic, re, question]);

  function getMissingChecklist(text, projectType) {
    const type = PROJECT_TYPES.some(t => t.id === projectType) ? projectType : detectProjectType(text);
    const input = String(text || "");
    const firstPerson = isFirstPersonRequester(input);
    const typeItems = TYPE_MISS[type] || TYPE_MISS.other;
    const seenTopics = new Set();
    const result = [];

    const addIfMissing = ([topic, re, question, priority]) => {
      const key = topic.toLowerCase();
      if (seenTopics.has(key)) return;
      if (firstPerson && (key === "decision maker" || key === "target users")) return;
      if (type === "website_portfolio" && topic === "Platform" && /\b(website|web\s?site|static\s+(?:html\s+)?site|landing\s+page)\b/i.test(input)) return;
      if (type === "mobile_app" && topic === "Platform") return;
      if (type === "ecommerce" && topic === "Integrations" && seenTopics.has("payments and refunds")) return;
      if (!re.test(input)) {
        seenTopics.add(key);
        result.push({ topic, question, priority: normalizePriority(priority, "Important") });
      }
    };

    typeItems.forEach(addIfMissing);
    CORE_MISS.forEach(addIfMissing);
    return result;
  }

  function sortPrioritizedQuestions(items) {
    const list = Array.isArray(items) ? items : [];
    return [...list]
      .map((item, idx) => {
        if (typeof item === "string") {
          const clean = item.trim();
          return { question: clean, priority: inferQuestionPriority(clean, "Important"), idx };
        }
        const q = String((item && item.question) || "").trim();
        return {
          question: q,
          priority: normalizePriority(item && item.priority, inferQuestionPriority(q, "Important")),
          idx
        };
      })
      .filter(x => x.question)
      .sort((a, b) => (PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]) || (a.idx - b.idx))
      .map(({ question, priority }) => ({ question, priority }));
  }

  function hasUserAuthTerms(str) {
    const cleaned = String(str || "")
      .replace(/\b(?:hosted|hosting|deploy(?:ed|ment)?|publish(?:ed)?)\s+on\b[^.;!]*\baccounts?\b/gi, " ")
      .replace(/\b(?:vercel|aws|netlify|heroku|cloudflare|digitalocean|google\s+play|apple|developer|play\s+store|app\s+store|hosting|cloud|bank|merchant|razorpay|stripe|paypal|existing|our|your|their)\s+accounts?\b/gi, " ")
      .replace(/\baccount\s+(?:details|id|credentials|number)\b/gi, " ");
    return /\b(login|log[- ]?in|sign[- ]?in|sign[- ]?up|otp|google\s+login|guest\s+mode|user\s+accounts?|customer\s+accounts?|member\s+accounts?|accounts?\s+for\s+(?:users?|customers?|members?|students?|patients?)|register|admin)\b/i.test(cleaned);
  }

  const DELIV = [
    [/\b(website|site|portfolio|landing)\b/i, ["Page structure and sitemap", "Responsive design for phone, tablet and desktop", "Live site on the agreed domain"]],
    [/\b(app|android|ios|mobile)\b/i, ["App screens and navigation flow", "Working app build for each platform", "App store listing, if required"]],
    [/\b(book|booking|appointment|slots?|schedul|calendar)\b/i, ["Booking calendar and time-slot selection", "Booking confirmation workflow"]],
    [/\b(whatsapp|sms|notifications?|reminders?)\b/i, ["Automated reminder/notification integration (e.g. WhatsApp/SMS/email)"]],
    [/\b(order|cart|shop|store|checkout|e-?commerce|food)\b/i, ["Catalogue or menu management", "Cart and checkout flow", "Order confirmation messages"]],
    [/\b(pay|payment|upi|razorpay|stripe)\b/i, ["Payment gateway integration", "Test transactions and refund handling"]],
    [/\b(gallery|photos?|images?|portfolio)\b/i, ["Image gallery with fast loading", "Image optimisation"]],
    [/\b(contact form|form|email|enquir)/i, ["Contact form with email delivery", "Spam protection"]],
    [/\b(login|sign[- ]?in|account|register|admin)\b/i, ["User accounts and login", "Admin area to manage content"], hasUserAuthTerms],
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
    [/\b(whatsapp|sms|push\s+notifications?|automated\s+reminders?|booking\s+(?:reminders?|alerts?)|sms\s+alerts?|email\s+reminders?)\b/i, "Automated reminder / notification integration"],
    [/\b(order(?:\s+food)?|cart|checkout|e-?commerce)\b/i, "Online ordering / checkout flow"],
    [/\b(pay|payment|upi|razorpay|stripe|paypal)\b/i, "Online payment integration (as specified)"],
    [/\b(gallery|at\s+least\s+\d+\s+photos?|\d+\s+photos?)\b/i, "Image gallery (matching stated scope)"],
    [/\b(contact\s+form|emails?\s+me|email\s+delivery)\b/i, "Contact form with email delivery"],
    [/\b(login|log[- ]?in|sign[- ]?in|sign[- ]?up|account|accounts|register|admin)\b/i, "User login / admin access", hasUserAuthTerms],
    [/\b(?:hosted\s+on|hosting\s*:|deploy(?:ed|ment)?\s+(?:to|on))[^.;!]*\b(?:vercel|netlify|aws|cloud|server|domain|account)\b|\b(?:vercel|netlify|aws)\s+account\b/i, "Deployment to stated hosting"],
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
    DELIV.forEach(([re, items, guard]) => {
      if (re.test(allConfAndUnclear) && (!guard || guard(allConfAndUnclear))) items.forEach(addSug);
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
      re: /\b(website|web\s?app|mobile\s?app|android\s?app|ios\s?app|app|portfolio|landing\s?page|e-?commerce|(?:online|boutique|retail)\s+store|boutique|shop|portal|dashboard|platform|crm|cms|blog|saas|microsite|redesign|prototype|mvp|(?:static\s+(?:html\s+)?|(?:web|\d+[- ]page)\s+)site)\b/i,
      guard: haystack => !PROJECT_FEATURE_ONLY.test(haystack) || PROJECT_TYPE_EXPLICIT.test(haystack)
    },
    {
      key: "pagesOrScope",
      label: "Pages or scope",
      splitClauses: true,
      re: /(\b\d+[- ]pages?\b|\bpages?\b|\b(home|about|services?|pricing|faq|blog|menu|catalogue|catalog|profile|admin\s?panel|screens?|views?|modules?|sections?)\b|\bcontact(?!\s+form)\b|\bat\s+least\s+\d+\b|\bacross\s+\d+\b|\b\d+(?:,\d{3})*\s+[a-z][a-z-]{2,20}\b)/i,
      guard: haystack => {
        const coreScopeRe = /\b\d+[- ]pages?\b|\bpages?\b|\b(home|about|services?|pricing|faq|blog|menu|catalogue|catalog|profile|admin\s?panel|screens?|views?|modules?|sections?)\b|\bcontact(?!\s+form)\b|\bat\s+least\s+\d+\b|\bacross\s+\d+\b/i;
        if (coreScopeRe.test(haystack)) return true;
        return extractUnitCounts(haystack).some(u => u.unit !== "revision" && u.unit !== "round" && u.headUnit !== "revision");
      }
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
      re: new RegExp(
        `(?:(?:client|we|i|you|team|agency|owner|they|designer|developer|organizers?|ops|operations|marketing|wholesale)(?:\\s+team)?(?:'ll|’ll|\\s+(?:will|must|can|shall|is\\s+responsible\\s+for|are\\s+responsible\\s+for))?\\s+(?:provide|provides|provided|providing|send|sends|supply|supplies|supplying|write|writes|shoot|create|deliver|delivers|have|owns?|upload|uploads|share|shares|handle|handles)(?:\\s+and\\s+(?:send|share|upload|provide|deliver))?\\b.*?\\b${ASSET_NOUN_ALT}\\b` +
        `|\\b${ASSET_NOUN_ALT}\\b.*?\\b(?:(?:will\\s+be|shall\\s+be|can\\s+be|is|are)?\\s*(?:provided|supplied|delivered|sent|shared|uploaded|written|handled)\\s+by|ready\\s+in|ready\\b|already\\s+have|from\\s+(?:client|us|me|you))` +
        `|\\bclient\\s*\\([^)]*\\b${ASSET_NOUN_ALT}\\b|\\bgoogle\\s+drive\\b)`,
        "i"
      )
    },
    {
      key: "responsibilities",
      label: "Responsibilities",
      splitClauses: true,
      re: /\b((?:the\s+)?(?:(?:store|restaurant|business|wholesale|marketing|operations|student|clinic|client)\s+)?(?:client|we|i|you|team|agency|owner|organizers?|coordinator|they|vendor|developer|designer|dr\.?\s+\w+|manager)(?:'ll|’ll|\s+(?:will|must|can|shall|is|are))?\s+(?:responsible\s+for|(?:provide|provides|send|sends|supply|supplies|upload|uploads|write|writes|deliver|delivers|share|shares|handles?|owns?|gives?\s+(?:final\s+)?approval|approves?|manages?|hosts?|maintains?|sets?\s+up)(?:\s+and\s+(?:send|share|upload|provide|deliver))?)|(?:provided|supplied|delivered|shared|handled|managed|hosted|approved|owned|written|uploaded)\s+by\b|\bclient\s*\([^)]*(?:logo|content|copy|text|photos?|images?|videos?|branding|assets?|media|drawings?|documents?|spreadsheets?|sku\s+sheets?|guidelines?|pdfs?|brochures?)|final\s+approval)\b/i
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
      re: /\b(android|ios|iphone|ipad|mobile\s+app|desktop|pwa|webflow|wordpress|shopify|static\s+html|react|next\.?js|host|hosting|hosted|domain|server|cloud|aws|vercel|netlify|cloudflare(?:\s+pages)?|github\s+pages)\b/i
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

  function capitalizeFirst(str) {
    if (!str) return str;
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  function cleanBriefFact(raw, fieldKey) {
    let s = stripHtmlTags(raw).trim();
    if (!s) return "";

    if (fieldKey === "pagesOrScope" || fieldKey === "deadline" || fieldKey === "budget") {
      s = s.replace(/\s+\b(?:instead\s+of|rather\s+than)\b[^.;!]*$/i, "").trim();
    }

    if (fieldKey === "deadline") {
      if (/^(?:actually,?\s*)?(?:move|push|shift|bump|change|update)\s+(?:the\s+)?launch\b/i.test(s)) {
        return s
          .replace(/^(?:actually,?\s*)?(?:move|push|shift|bump|change|update)\s+(?:the\s+)?launch\b\s*/i, "Launch ")
          .replace(/^Launch\s+to\s+/i, "Launch by ")
          .replace(/\.+$/, "")
          .trim();
      }
      if (/^(?:actually,?\s*)?(?:move|push|shift|bump|change|update|set)\s+(?:the\s+)?(?:deadline|delivery(?:\s+date)?)(?:\s+(?:to|is|as|=|:))?\s*/i.test(s)) {
        return s
          .replace(/^(?:actually,?\s*)?(?:move|push|shift|bump|change|update|set)\s+(?:the\s+)?(?:deadline|delivery(?:\s+date)?)(?:\s+(?:to|is|as|=|:))?\s*/i, "Launch by ")
          .replace(/\.+$/, "")
          .trim();
      }
      if (/^(?:actually,?\s*)?(?:change|move|update)\s+to\s+/i.test(s)) {
        return s
          .replace(/^(?:actually,?\s*)?(?:change|move|update)\s+to\s+/i, "Launch by ")
          .replace(/\.+$/, "")
          .trim();
      }
      return s;
    }

    if (fieldKey === "pagesOrScope") {
      const before = s;
      s = s
        .replace(/^(?:actually,?\s+|also,?\s+|now,?\s+|just\s+|please\s+)/i, "")
        .replace(/^(?:(?:it|the\s+(?:site|website|app))\s+)?(?:must|should|will|needs?\s+to)\s+(?:have|include|contain)\s+(?:a|an)?\s*/i, "")
        .replace(/^(?:change|update|increase|reduce|expand|move|bump|upgrade)\s+([a-z][a-z\s-]{1,28}?)\s+from\s+[^.;!]+?\s+to\s+(\d+(?:,\d+)*)$/i, "$2 $1")
        .replace(/^(?:change|update|increase|reduce|expand|move|bump|upgrade)\s+(?:[a-z]+\s+){0,2}?(?:from\s+[^.;!]+?\s+)?to\s+/i, "")
        .replace(/^(?:include|have|make\s+(?:it|them)|change\s+(?:it\s+)?to|update\s+(?:it\s+)?to|set\s+(?:it\s+)?to)\s+/i, "")
        .replace(/^(?:an?\s+)(?=(?:about|home|contact|services?|faq|menu|portfolio|gallery)\b)/i, "")
        .replace(/\.+$/, "")
        .trim();
      if (s !== before) s = capitalizeFirst(s);
      return s;
    }

    if (fieldKey === "projectType") {
      const stripped = s
        .replace(/^(?:hi,?\s*|hello,?\s*)?(?:i|we)\s+(?:need|want|would\s+like)\s+(?:a|an)\s+/i, "")
        .trim();
      if (stripped !== s) return capitalizeFirst(stripped.replace(/\.+$/, ""));
      return s;
    }

    if (fieldKey === "keyFeatures") {
      const stripped = s
        .replace(/^(?:a|an)\s+(?=contact\s+form|gallery|booking|cart|checkout|login)/i, "")
        .trim();
      if (stripped !== s) return stripped.replace(/\.+$/, "").trim();
      return s;
    }

    if (fieldKey === "budget") {
      const before = s;
      s = s
        .replace(/^(?:actually,?\s+|also,?\s+|now,?\s+)/i, "")
        .replace(/\b(?:change|update|set)\s+(?:the\s+)?budget\s+from\s+[^;\n!?]{1,45}?\s+to\s+/i, "Budget ")
        .replace(/^(?:change|update|set)\s+(?:the\s+)?budget\s+to\s+/i, "Budget ")
        .replace(/^Fixed\s+budget\s+is\s+/i, "Fixed budget ")
        .trim();
      if (s !== before) s = capitalizeFirst(s.replace(/\.+$/, ""));
      return s;
    }

    if (fieldKey === "revisions") {
      const before = s;
      s = s
        .replace(/^(?:also,?\s+)?(?:include|allow)\s+/i, "")
        .replace(/\.+$/, "")
        .trim();
      if (s !== before) return capitalizeFirst(s);
      return s;
    }

    if (fieldKey === "platformOrHosting") {
      const cleaned = s
        .replace(/^(?:it\s+will\s+be\s+|will\s+be\s+)/i, "")
        .replace(/\.+$/, "")
        .trim();
      return /^hosted\b/i.test(cleaned) || cleaned !== s ? capitalizeFirst(cleaned) : cleaned;
    }

    if (fieldKey === "contentProvidedBy") {
      const firstPerson = s.match(/^(?:i|we)\s+(?:will\s+|can\s+|shall\s+)?(?:send|provide|supply|upload|share|deliver|give|write|prepare|draft|shoot)(?:\s+and\s+(?:send|provide|share|upload|deliver))?\s+(?:the\s+|all\s+)?(.+)$/i);
      if (firstPerson) {
        const asset = firstPerson[1].replace(/\s+(?:later|soon|next\s+\w+|by\s+\w+)$/i, "").replace(/\.+$/, "").trim();
        return `Client (${asset})`;
      }
      const clientWill = s.match(/^Client\s+(?:will\s+)?(?:send|provide|write\s+and\s+share|upload|share)\s+(?:the\s+|all\s+)?(.+)$/i);
      if (clientWill) {
        const asset = clientWill[1].replace(/\.+$/, "").trim();
        return `Client (${asset})`;
      }
      const sNorm = normalizeQuotesAscii(s);
      const passiveM = sNorm.match(/^(.+?)\s+(?:will\s+be|shall\s+be|can\s+be|to\s+be|are|is)?\s*(?:provided|supplied|delivered|sent|shared|uploaded|written|prepared|handled)\s+by\s+(?:the\s+)?(.+?)(?:\s+(?:in|via|by|on|before|after|until)\s+.+)?\.?$/i);
      if (passiveM) {
        const asset = passiveM[1].replace(/^(?:all|the|our)\s+/i, "").trim();
        const actorRaw = passiveM[2].trim();
        const actor = /^(?:client|me|us|i|we|client\s+team|owner)$/i.test(actorRaw) ? "Client" : capitalizeFirst(actorRaw);
        return `${actor} (${asset})`;
      }
      const activeFirstM = sNorm.match(/^(?:i|we)(?:'ll|\s+(?:will|can|shall|am\s+going\s+to|are\s+going\s+to))\s+(?:send|provide|supply|upload|share|deliver|give|write|prepare|draft|shoot)(?:\s+and\s+(?:send|provide|share|upload|deliver))?\s+(?:the\s+|our\s+|all\s+(?:the\s+)?)?(.+?)(?:\s+(?:in|via|on|through)\s+(?:a\s+|an\s+|our\s+|my\s+)?(?:google\s+drive(?:\s+folder)?|dropbox|email|zip|folder))?\.?$/i);
      if (activeFirstM) {
        return `Client (${activeFirstM[1].trim()})`;
      }
      return s;
    }

    if (fieldKey === "responsibilities") {
      const sNorm = normalizeQuotesAscii(s);
      const firstPerson = sNorm.match(/^(?:i|we)(?:'ll|\s+(?:will|can|shall|am\s+going\s+to|are\s+going\s+to))\s+(?:send|provide|supply|upload|share|deliver|give|write|prepare|draft|shoot)(?:\s+and\s+(?:send|provide|share|upload|deliver))?\s+(?:the\s+|all\s+)?(.+)$/i);
      if (firstPerson) {
        return `Client will provide the ${firstPerson[1].replace(/\.+$/, "").trim()}`;
      }
      return s;
    }

    return s;
  }

  function matchFieldForContradiction(conflict) {
    const topic = String(conflict && conflict.topic || "").toLowerCase();
    if (/budget|price/.test(topic)) return "budget";
    if (/deadline|date|timing/.test(topic)) return "deadline";
    if (/revision|round/.test(topic)) return "revisions";
    if (/page|scope|photo|image|screen|module|count/.test(topic)) return "pagesOrScope";
    if (/platform|host/.test(topic)) return "platformOrHosting";
    const sample = `${conflict && conflict.originalQuote || ""} ${conflict && conflict.replyQuote || ""}`;
    const matched = DRAFT_BRIEF_FIELDS.find(f => f.re.test(sample) && (!f.guard || f.guard(sample)));
    return matched ? matched.key : null;
  }

  // Built strictly from confirmed items; never reads unclear, missing, or guesses.
  // Unresolved contradictions surface explicit conflict markers showing both values until resolved.
  function buildDraftBrief(confirmed, contradictions) {
    const items = Array.isArray(confirmed) ? confirmed : [];
    const unresolved = (Array.isArray(contradictions) ? contradictions : [])
      .filter(c => c && c.resolution !== "resolved_original" && c.resolution !== "resolved_reply");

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
            const cleaned = cleanBriefFact(candidate, field.key);
            if (!cleaned) continue;
            const norm = cleaned.toLowerCase();
            if (!seen.has(norm)) {
              seen.add(norm);
              matched.push(cleaned);
            }
          }
        }
      }

      const fieldConflicts = unresolved.filter(c => matchFieldForContradiction(c) === field.key);
      const conflictNotes = fieldConflicts.map(c => {
        const origLabel = cleanBriefFact(c.originalText || c.originalQuote, field.key).replace(/\.+$/, "") || c.originalQuote;
        const repLabel = cleanBriefFact(c.replyText || c.replyQuote, field.key).replace(/\.+$/, "") || c.replyQuote;
        return `Conflict — choose: "${origLabel}" vs "${repLabel}"`;
      });

      const hasConflict = conflictNotes.length > 0;
      const baseValue = matched.length === 1
        ? matched[0]
        : matched.map(v => v.replace(/\.$/, "")).join("; ");

      let value = "To be confirmed";
      if (hasConflict) {
        value = baseValue
          ? `${baseValue}; ${conflictNotes.join("; ")}`
          : conflictNotes.join("; ");
      } else if (matched.length > 0) {
        value = baseValue;
      }

      return {
        key: field.key,
        label: field.label,
        value,
        isConfirmed: matched.length > 0,
        hasConflict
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
      .split(/\s*[,;]\s+|\s+and\s+(?=(?:also\s+|budget|modern|fast|nice|clean|simple|sleek|maybe|might|perhaps|probably|preferably|nice\s+to\s+have|some|we|i|they|client|launch|want|need|do not|don't|(?:it\s+)?would\s+be\s+(?:good|useful|helpful|nice|great))\b)/i)
      .map(p => p.trim())
      .filter(p => p.length > 3);
    return parts.length > 0 ? parts : [clean];
  }

  const BRIEF_TO_MISSING_SPEC = {
    projectType: {
      matchRe: /project|deliverable|core scope|platform|workflow/i,
      topic: "Project type or deliverable",
      question: "What exact deliverable is needed (for example website, mobile app, or web portal)?",
      priority: "Blocker"
    },
    pagesOrScope: {
      matchRe: /page|scope|screen|module|catalog|workflow/i,
      topic: "Pages or scope",
      question: "Which exact pages, screens, or quantity scope are required?",
      priority: "Important"
    },
    keyFeatures: {
      matchRe: /feature|module|workflow|capability|integration|payment|registration/i,
      topic: "Key features",
      question: "Which specific features and user flows are needed in phase 1?",
      priority: "Blocker"
    },
    contentProvidedBy: {
      matchRe: /content|asset|copy|photo|logo/i,
      topic: "Content and assets",
      question: "Who provides the logo, text copy, and photos/images, and when?",
      priority: "Important"
    },
    responsibilities: {
      matchRe: /responsib|content|host|ownership|support|maintenance|decision/i,
      topic: "Responsibilities",
      question: "Who handles content supply, hosting/domain setup, and ongoing updates?",
      priority: "Important"
    },
    deadline: {
      matchRe: /deadline|launch|date|timing|timeline/i,
      topic: "Deadline",
      question: "What is the launch date, and is it fixed or flexible?",
      priority: "Blocker"
    },
    definitionOfDone: {
      matchRe: /definition of done|done|acceptance|success|goal|handover|testing/i,
      topic: "Definition of done",
      question: "What counts as done (acceptance criteria for launch and handover)?",
      priority: "Important"
    },
    budget: {
      matchRe: /budget|price|cost/i,
      topic: "Budget",
      question: "What is the total budget, and is it fixed?",
      priority: "Blocker"
    },
    revisions: {
      matchRe: /revision|round|feedback|iteration/i,
      topic: "Revisions",
      question: "How many rounds of revisions or design feedback should be included?",
      priority: "Important"
    },
    platformOrHosting: {
      matchRe: /platform|host|domain|os|android|ios|deployment/i,
      topic: "Platform or hosting",
      question: "Which platform must it run on, and who owns hosting and domain setup?",
      priority: "Important"
    }
  };

  function collectSentenceUnclear(sentence, sentenceIdx, source = "original") {
    const matchedRanges = [];
    const sentenceUnclear = [];
    for (const [re, whyRaw, askRaw] of VAGUE) {
      const globalRe = new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g");
      let m;
      while ((m = globalRe.exec(sentence)) !== null) {
        const start = m.index;
        const end = start + m[0].length;
        if (matchedRanges.some(r => start < r.end && end > r.start)) continue;
        matchedRanges.push({ start, end });
        const term = m[0].trim();
        let why = whyRaw;
        let priority = UNCLEAR_PRIORITY[why] || "Important";
        let askFn = askRaw;
        if (whyRaw === "Timing is not a date" && ASSET_TIMING_RE.test(sentence)) {
          const assetM = sentence.match(/\b(?:the\s+)?(text\s+copy|product\s+photos?|menu\s+photos?|photos?|images?|pictures?|content|copy|text|logo|assets?|files?|media|materials?)\b/i);
          const what = assetM ? assetM[1].toLowerCase() : "materials";
          why = "Timing for asset delivery is not a date";
          priority = UNCLEAR_PRIORITY[why] || "Important";
          askFn = terms => `By what exact date will the ${what} be sent (instead of ${formatTerms(terms)})?`;
        }
        sentenceUnclear.push({
          sentenceIdx,
          sentence,
          source,
          index: start,
          quote: term,
          why,
          priority,
          askFn,
          question: askFn([term])
        });
      }
    }
    sentenceUnclear.sort((a, b) => a.index - b.index);
    return sentenceUnclear;
  }

  function buildQuestionsFromUnclear(records) {
    const styleTerms = [];
    const visualRefTerms = [];
    const bySentenceAndWhy = new Map();
    const out = [];
    const seenVisualSentence = new Set();

    const isVisualRef = rec =>
      rec.why === "Refers to another product" &&
      (/\bsites?\s+on\b|\blook\b[^.!?;]*\blike\b|\b(?:design|style|aesthetic|layout)\b/i.test(`${rec.sentence} ${rec.quote}`));

    const hasAnyStyleWord = records.some(r => r.why === "Subjective style word");

    for (const rec of records) {
      if (rec.why === "Subjective style word") {
        styleTerms.push(rec.quote);
        continue;
      }
      if (hasAnyStyleWord && isVisualRef(rec)) {
        visualRefTerms.push(rec.quote);
        seenVisualSentence.add(rec.sentenceIdx);
        continue;
      }
      const key = `${rec.sentenceIdx}\0${rec.why}`;
      if (!bySentenceAndWhy.has(key)) {
        bySentenceAndWhy.set(key, { askFn: rec.askFn, priority: rec.priority, terms: [] });
      }
      bySentenceAndWhy.get(key).terms.push(rec.quote);
    }

    if (styleTerms.length > 0) {
      if (visualRefTerms.length > 0) {
        out.push({
          question: `What do ${formatTerms(styleTerms)} (and ${formatTerms(visualRefTerms)}) look like to you? Which visual style or layout parts should we follow or avoid?`,
          priority: "Important"
        });
      } else {
        out.push({
          question: `What ${styleTerms.length > 1 ? "do" : "does"} ${formatTerms(styleTerms)} look like to you? Can you share 2–3 sites or apps you like?`,
          priority: "Important"
        });
      }
    }

    for (const group of bySentenceAndWhy.values()) {
      out.push({ question: group.askFn(group.terms), priority: group.priority });
    }
    return out;
  }

  function formatAssetConfirmedText(clause) {
    const clean = stripHtmlTags(clause).trim();
    const firstPerson = clean.match(/^(?:i|we)\s+(?:will\s+|can\s+|shall\s+)?(?:send|provide|supply|upload|share|deliver|give|write|prepare|draft|shoot)(?:\s+and\s+(?:send|provide|share|upload|deliver))?\s+(?:the\s+|all\s+)?(.+)$/i);
    if (firstPerson) {
      return `Client will provide the ${firstPerson[1].replace(/\.+$/, "").trim()}`;
    }
    return clean;
  }

  function isDisallowedFirstPersonQuestion(qText) {
    const s = String(qText || "");
    return /\b(who\s+gives\s+(?:the\s+)?final\s+approval|decision\s+maker|rough(?:ly)?\s+how\s+many\s+people\s+will\s+use|how\s+many\s+people\s+(?:will\s+)?use)\b/i.test(s);
  }

  // Ensures every "To be confirmed" Draft brief field appears under Missing + has a question,
  // and removes irrelevant final-approval / headcount questions for first-person ("I", "my") requests.
  function reconcileWithDraftBrief(analysis, originalText) {
    if (!analysis || typeof analysis !== "object") return analysis;
    const orig = String(originalText || "");
    const firstPerson = isFirstPersonRequester(orig);

    const confirmed = Array.isArray(analysis.confirmed) ? analysis.confirmed : [];
    const unclear = Array.isArray(analysis.unclear) ? analysis.unclear : [];
    const contradictions = Array.isArray(analysis.contradictions) ? analysis.contradictions : [];

    let missing = (Array.isArray(analysis.missing) ? analysis.missing : [])
      .filter(m => m && m.topic)
      .map(m => ({ ...m }));

    if (firstPerson) {
      missing = missing.filter(m => {
        const t = m.topic.toLowerCase();
        return t !== "decision maker" && t !== "target users" && !isDisallowedFirstPersonQuestion(m.question);
      });
    }

    const qRaw = [];
    const seenQ = new Set();
    const pushQ = (q, prio) => {
      const clean = String(q || "").trim();
      const k = clean.toLowerCase();
      if (!k || seenQ.has(k)) return;
      if (firstPerson && isDisallowedFirstPersonQuestion(clean)) return;
      seenQ.add(k);
      qRaw.push({ question: clean, priority: normalizePriority(prio, inferQuestionPriority(clean, "Important")) });
    };

    (analysis.prioritizedQuestions || []).forEach(pq => {
      if (pq && pq.question) pushQ(pq.question, pq.priority);
    });
    if ((!analysis.prioritizedQuestions || analysis.prioritizedQuestions.length === 0) && Array.isArray(analysis.questions)) {
      analysis.questions.forEach(q => pushQ(q, inferQuestionPriority(q, "Important")));
    }

    const briefFields = buildDraftBrief(confirmed, contradictions);
    const existingBudgetQ = (unclear.find(u => u && u.why === "Budget is not a number") || {}).question ||
      qRaw.find(q => /\bbudget\b/i.test(q.question))?.question;
    const existingLaunchTimingQ = (unclear.find(u => u && u.why === "Timing is not a date") || {}).question;

    for (const field of briefFields) {
      if (field.value !== "To be confirmed") continue;
      const spec = BRIEF_TO_MISSING_SPEC[field.key];
      if (!spec) continue;
      const alreadyInMissing = missing.some(m => spec.matchRe.test(`${m.topic} ${m.question}`));
      if (!alreadyInMissing) {
        let qToUse = spec.question;
        if (field.key === "budget" && existingBudgetQ) qToUse = existingBudgetQ;
        if (field.key === "deadline" && existingLaunchTimingQ) qToUse = existingLaunchTimingQ;
        missing.push({ topic: spec.topic, question: qToUse, priority: spec.priority });
        pushQ(qToUse, spec.priority);
      } else {
        const matchedM = missing.find(m => spec.matchRe.test(`${m.topic} ${m.question}`));
        if (matchedM && matchedM.question) {
          if (field.key === "budget" && existingBudgetQ && qRaw.some(q => /\bbudget\b/i.test(q.question))) {
            // Keep deduplicated single Budget question
          } else if (field.key === "deadline" && existingLaunchTimingQ && qRaw.some(q => /\b(deadline|exact date)\b/i.test(q.question))) {
            // Keep deduplicated single Deadline question
          } else {
            pushQ(matchedM.question, matchedM.priority);
          }
        }
      }
    }

    const prioritizedQuestions = sortPrioritizedQuestions(qRaw);
    return {
      ...analysis,
      missing,
      prioritizedQuestions,
      questions: prioritizedQuestions.map(q => q.question)
    };
  }

  function analyse(text, opts = {}) {
    const input = String(text || "");
    const detectedType = detectProjectType(input);
    const projectType = opts && PROJECT_TYPES.some(t => t.id === opts.projectType)
      ? opts.projectType
      : detectedType;

    const confirmed = [];
    const seenConfQuotes = new Set();
    const pushConfirmed = (item) => {
      if (!item || !item.quote || seenConfQuotes.has(item.quote)) return;
      seenConfQuotes.add(item.quote);
      confirmed.push(item);
    };

    const unclear = [];
    const allUnclearRecords = [];

    split(input).forEach((s, sentenceIdx) => {
      const sNorm = normalizeQuotesAscii(s);
      if (PROMPT_INJECTION_RE.test(sNorm)) return;
      const sentenceUnclear = collectSentenceUnclear(s, sentenceIdx, "original");
      for (const u of sentenceUnclear) {
        unclear.push({ quote: u.quote, why: u.why, question: u.question, priority: u.priority });
        allUnclearRecords.push(u);
      }

      if (sentenceUnclear.length === 0) {
        if (!HEDGED.test(sNorm) && !NEGATION_RE.test(sNorm) && !META_INVITATION_RE.test(sNorm) && (REQV.test(sNorm) || RESPV.test(sNorm) || /\d/.test(sNorm))) {
          const display = stripHtmlTags(s) || s;
          pushConfirmed({ text: display, quote: s });
        }
      } else {
        if (!HEDGED.test(sNorm) && !NEGATION_RE.test(sNorm) && !META_INVITATION_RE.test(sNorm) && (REQV.test(sNorm) || RESPV.test(sNorm)) && CONCRETE_DETAIL.test(sNorm)) {
          const display = stripHtmlTags(s) || s;
          pushConfirmed({ text: display, quote: s });
        } else if (s.length >= 60 || HEDGED.test(sNorm)) {
          const clauses = splitCompoundClauses(s);
          for (const clause of clauses) {
            const cNorm = normalizeQuotesAscii(clause);
            if (HEDGED.test(cNorm) || NEGATION_RE.test(cNorm) || META_INVITATION_RE.test(cNorm)) continue;
            const clauseVague = VAGUE.some(([re]) => {
              const testRe = new RegExp(re.source, re.flags.replace("g", ""));
              return testRe.test(cNorm);
            });
            if (!clauseVague && (REQV.test(cNorm) || RESPV.test(cNorm)) && CONCRETE_DETAIL.test(cNorm)) {
              const display = stripHtmlTags(clause) || clause;
              pushConfirmed({ text: display, quote: clause });
            } else if ((REQV.test(cNorm) || RESPV.test(cNorm)) && CONCRETE_DETAIL.test(cNorm) && /\b(website|online ordering|contact form|booking|upi|razorpay|stripe)\b/i.test(cNorm)) {
              const trimmedClause = clause.replace(/\s+and\s+(?:modern|fast|nice|clean|simple|sleek|minimalist|minimal)\b.*$/i, "").trim();
              const tNorm = normalizeQuotesAscii(trimmedClause);
              if (trimmedClause && !HEDGED.test(tNorm) && !NEGATION_RE.test(tNorm) && input.includes(trimmedClause)) {
                const display = stripHtmlTags(trimmedClause) || trimmedClause;
                pushConfirmed({ text: display, quote: trimmedClause });
              }
            }
          }
        }

        // Preserve concrete responsibility even when timing in the same sentence is vague (e.g. "I will send the photos next week.")
        if (!HEDGED.test(sNorm) && !NEGATION_RE.test(sNorm)) {
          const rawClause = extractAssetDeliveryClause(s, sNorm);
          if (rawClause && isVerbatimIn(rawClause, input)) {
            pushConfirmed({ text: formatAssetConfirmedText(rawClause), quote: rawClause });
          }
        }
      }
    });

    const missing = getMissingChecklist(input, projectType);
    const unclearQ = buildQuestionsFromUnclear(allUnclearRecords);
    const prioritizedRaw = [...unclearQ];
    const hasBudgetUnclear = unclear.some(u => u.why === "Budget is not a number");
    const hasTimingUnclear = unclear.some(u => u.why === "Timing is not a date");
    missing.forEach(({ topic, question, priority }) => {
      if (topic === "Budget" && hasBudgetUnclear) return;
      if (topic === "Deadline" && hasTimingUnclear) return;
      prioritizedRaw.push({ question, priority });
    });

    const deliv = buildDeliverables(confirmed, unclear, missing, []);
    const baseOut = {
      projectType,
      detectedType,
      confirmed,
      unclear,
      missing,
      deliverables: deliv.confirmedChecklist.map(d => d.text),
      prioritizedQuestions: prioritizedRaw,
      questions: prioritizedRaw.map(q => q.question),
      mode: "rules"
    };
    return reconcileWithDraftBrief(baseOut, input);
  }

  function applyProjectType(analysis, newType, originalText, replyText = "") {
    if (!analysis || typeof analysis !== "object") return analyse(originalText, { projectType: newType });
    const targetType = PROJECT_TYPES.some(t => t.id === newType) ? newType : (analysis.detectedType || "other");
    const reply = String(replyText || "");
    const combinedText = reply.trim() ? `${String(originalText || "")}\n${reply}` : originalText;
    if (analysis.mode === "rules") {
      let updated = (analysis.hasReply || reply.trim())
        ? recheckWithReply(originalText, reply, { projectType: targetType })
        : analyse(originalText, { projectType: targetType });
      if (Array.isArray(analysis.contradictions)) {
        for (const oldC of analysis.contradictions) {
          if (oldC && (oldC.resolution === "resolved_original" || oldC.resolution === "resolved_reply")) {
            const matchNew = (updated.contradictions || []).find(nc =>
              nc.originalQuote === oldC.originalQuote && nc.replyQuote === oldC.replyQuote
            );
            if (matchNew) {
              updated = resolveContradiction(updated, matchNew.id, oldC.resolution === "resolved_reply" ? "reply" : "original", originalText);
            }
          }
        }
      }
      updated.detectedType = analysis.detectedType || updated.detectedType;
      return updated;
    }

    const typeMissing = getMissingChecklist(combinedText, targetType);
    const existingMissing = Array.isArray(analysis.missing) ? analysis.missing : [];
    const mergedMissing = [];
    const seenTopic = new Set();

    // Keep AI missing items unless they belong exclusively to a different project type checklist.
    for (const m of existingMissing) {
      if (!m || !m.topic) continue;
      const lower = m.topic.toLowerCase();
      const targetTopics = new Set((TYPE_MISS[targetType] || []).map(x => x[0].toLowerCase()));
      if (ALL_TYPE_SPECIFIC_TOPICS.has(lower) && !targetTopics.has(lower)) continue;
      if (targetType === "website_portfolio" && lower === "platform" && /\b(website|web\s?site|static\s+(?:html\s+)?site|landing\s+page)\b/i.test(String(originalText || ""))) continue;
      if (targetType === "mobile_app" && lower === "platform") continue;
      if (!seenTopic.has(lower)) {
        seenTopic.add(lower);
        mergedMissing.push({
          topic: m.topic,
          question: m.question,
          priority: normalizePriority(m.priority, inferQuestionPriority(m.topic + " " + m.question, "Important"))
        });
      }
    }

    for (const tm of typeMissing) {
      const lower = tm.topic.toLowerCase();
      if (!seenTopic.has(lower)) {
        seenTopic.add(lower);
        mergedMissing.push(tm);
      }
    }

    const seenQ = new Set();
    const rawQuestions = [];
    const pushQ = (q, priority) => {
      const clean = String(q || "").trim();
      const k = clean.toLowerCase();
      if (k && !seenQ.has(k)) {
        seenQ.add(k);
        rawQuestions.push({ question: clean, priority: normalizePriority(priority, inferQuestionPriority(clean)) });
      }
    };

    for (const u of analysis.unclear || []) {
      if (u && u.question) pushQ(u.question, u.priority || UNCLEAR_PRIORITY[u.why] || "Important");
    }
    for (const m of mergedMissing) {
      pushQ(m.question, m.priority);
    }
    for (const pq of analysis.prioritizedQuestions || []) {
      if (pq && pq.question) {
        const lowerQ = pq.question.toLowerCase();
        // Keep AI unclear/custom questions while letting removed old-type missing questions drop.
        const fromRemovedMissing = existingMissing.some(em =>
          em && em.question && em.question.toLowerCase() === lowerQ &&
          !mergedMissing.some(mm => mm.topic.toLowerCase() === String(em.topic || "").toLowerCase())
        );
        if (!fromRemovedMissing) pushQ(pq.question, pq.priority);
      }
    }

    const rawTypeOut = {
      ...analysis,
      detectedType: analysis.detectedType || detectProjectType(originalText),
      projectType: targetType,
      missing: mergedMissing,
      prioritizedQuestions: sortPrioritizedQuestions(rawQuestions),
      questions: []
    };
    rawTypeOut.questions = rawTypeOut.prioritizedQuestions.map(q => q.question);
    return reconcileWithDraftBrief(rawTypeOut, originalText);
  }

  function normQuoteWs(str) {
    return String(str || "").replace(/\s+/g, " ").trim();
  }

  function isVerbatimIn(quote, sourceText) {
    if (!quote || !sourceText) return false;
    return sourceText.includes(quote) || normQuoteWs(sourceText).includes(normQuoteWs(quote));
  }

  function splitReplyClauses(sentence) {
    const clean = String(sentence || "").trim();
    if (!clean) return [];
    const parts = clean
      .split(/\s*,\s+(?:and\s+)?|\s*;\s+|\s+and\s+(?=(?:also\s+|actually\b|now\b|move\b|push\b|change\b|update\b|set\b|make\b|reduce\b|increase\b|shift\b|launch\b|deadline\b|budget\b|host(?:ed|ing)?\b|include\b|revisions?\b|\d+\s+rounds?\b|whatsapp\b|sms\b|alerts?\b|reminders?\b|notifications?\b|booking\b|gallery\b|contact\s+form\b|client\b|we\b|i\b|android\b|ios\b|payments?\b|delivery\b|(?:the\s+)?store\s+owner\b))/i)
      .map(p => p.trim())
      .filter(p => p.length > 3);
    return parts.length > 0 ? parts : [clean];
  }

  function extractReplyTargetView(str) {
    return String(str || "")
      .replace(/\b(?:instead\s+of|rather\s+than)\s+[^;\n!?]+/gi, " ")
      .replace(/\bfrom\s+([^;\n!?]{1,45}?)\s+to\b/gi, " to ")
      .replace(/\b(?:change|update|move|push|shift|bump|replace)\s+(?:the\s+)?(?:\d{1,2}(?:st|nd|rd|th)?\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*\s+\d{1,2}|(?:₹|\$|€|£|\brs\.?\s*)?\d[\d,]*k?\b|\d+\s*(?:pages?|photos?|images?))\s+(?:to|with|for)\b/gi, " to ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function extractMoneyValues(str) {
    const out = [];
    const s = String(str || "");
    const re = /(?:₹|\$|€|£|\brs\.?\s*|\binr\s*|\busd\s*)(\d[\d,]*(?:\.\d+)?)\s*(k\b)?|\b(\d[\d,]*(?:\.\d+)?)\s*(k)?\s*(?:inr|usd|eur|gbp|rupees)\b|\bbudget\s+(?:is(?:\s+now)?|of|now|around|to|=|:)?\s*(?:fixed\s+(?:at|to)\s+)?(?:₹|\$|€|£|\brs\.?\s*)?(\d[\d,]*(?:\.\d+)?)\s*(k\b)?/gi;
    let m;
    while ((m = re.exec(s)) !== null) {
      const numRaw = m[1] || m[3] || m[5];
      const hasK = Boolean(m[2] || m[4] || m[6]);
      if (!numRaw) continue;
      let val = Number(numRaw.replace(/,/g, ""));
      if (!Number.isFinite(val)) continue;
      if (hasK) val *= 1000;
      out.push(val);
    }
    return out;
  }

  function normalizeMonthToken(m) {
    return m.slice(0, 3).toLowerCase();
  }

  function extractDateKeys(str) {
    const out = [];
    const s = String(str || "");
    const re = /\b(\d{1,2})(?:st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*|\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*\s+(\d{1,2})(?:st|nd|rd|th)?|\b(\d{4}-\d{2}-\d{2})\b|\b(\d+)\s+(week|month|day)s?\b/gi;
    let m;
    while ((m = re.exec(s)) !== null) {
      if (m[1] && m[2]) out.push(`${Number(m[1])} ${normalizeMonthToken(m[2])}`);
      else if (m[3] && m[4]) out.push(`${Number(m[4])} ${normalizeMonthToken(m[3])}`);
      else if (m[5]) out.push(m[5]);
      else if (m[6] && m[7]) out.push(`${Number(m[6])} ${m[7].toLowerCase()}`);
    }
    return out;
  }

  const SCOPE_STOP_WORDS = new Set([
    "jan", "january", "feb", "february", "mar", "march", "apr", "april", "may", "jun", "june",
    "jul", "july", "aug", "august", "sep", "sept", "september", "oct", "october", "nov", "november", "dec", "december",
    "mon", "monday", "tue", "tuesday", "wed", "wednesday", "thu", "thursday", "fri", "friday", "sat", "saturday", "sun", "sunday",
    "rs", "inr", "usd", "eur", "gbp", "rupee", "rupees", "dollar", "dollars", "k", "lakh", "lakhs", "crore", "crores",
    "am", "pm", "ms", "sec", "secs", "second", "seconds", "min", "mins", "minute", "minutes", "hour", "hours", "hr", "hrs",
    "day", "days", "week", "weeks", "month", "months", "year", "years", "yr", "yrs", "percent",
    "budget", "price", "cost", "fee", "fees", "amount", "date", "deadline", "launch",
    "of", "to", "in", "on", "at", "by", "for", "from", "with", "across", "through", "via", "into", "onto", "per",
    "instead", "rather", "vs", "versus", "or", "and", "nor", "but", "than", "as", "if",
    "is", "are", "was", "were", "be", "been", "being", "will", "would", "can", "could", "should", "must", "shall",
    "have", "has", "had", "do", "does", "did", "go", "goes", "set", "keep", "make", "change", "update", "move", "expand",
    "increase", "reduce", "limit", "upgrade", "switch",
    "i", "we", "you", "they", "it", "he", "she", "me", "us", "them", "our", "your", "their", "my",
    "the", "a", "an", "this", "that", "these", "those", "all", "both", "each", "every", "some", "any", "no", "not",
    "only", "just", "more", "less", "extra", "total", "max", "maximum", "min", "minimum", "fixed", "approx", "approximately",
    "about", "around", "roughly", "up", "down", "plus", "minus", "off", "phase", "step", "tier", "stage", "version",
    "please", "thanks", "thank", "kindly", "already", "too", "static", "html", "site", "website", "web", "app", "portal", "system",
    "need", "needs", "want", "wants", "include", "includes", "cover", "covers", "support", "supports", "shift", "raise", "drop",
    "bring", "cut", "lower", "capacity", "number", "count"
  ]);
  const ORDINAL_PREFIX_RE = /\b(?:phase|step|stage|tier|version|ver|part|section|level|priority|round|no|number)\s*$/i;

  function singularizeWord(w) {
    const low = String(w || "").toLowerCase();
    if (low === "image" || low === "images") return "photo";
    if (low.length > 4 && low.endsWith("ies")) return low.slice(0, -3) + "y";
    if (low.length > 3 && /(?:ss|x|z|ch|sh)es$/.test(low)) return low.slice(0, -2);
    if (low.length > 2 && low.endsWith("s") && !low.endsWith("ss") && low !== "sms" && low !== "ios") return low.slice(0, -1);
    return low;
  }

  function pluralizeUnitLabel(u) {
    if (!u) return "items";
    if (u.endsWith("s")) return u;
    if (/(?:ch|sh|x|z)$/.test(u)) return `${u}es`;
    if (/[^aeiou]y$/.test(u)) return `${u.slice(0, -1)}ies`;
    return `${u}s`;
  }

  function normalizeReplyScopeView(str) {
    let s = String(str || "");
    s = s.replace(/\s+\b(?:instead\s+of|rather\s+than)\b[^.;!]*/gi, "");
    s = s.replace(/\bfrom\s+\d+(?:,\d+)*\s+([a-z][a-z-]{1,22}(?:\s+[a-z][a-z-]{1,18})?)\s+to\s+(\d+(?:,\d+)*)(?!\s+[a-z])/gi,
      (full, noun, nextNum) => {
        const firstWord = noun.split(/\s+/)[0].toLowerCase();
        return SCOPE_STOP_WORDS.has(firstWord) ? `to ${nextNum}` : `to ${nextNum} ${noun}`;
      });
    s = s.replace(/\b(?:change|update|increase|reduce|expand|move|bump|upgrade)\s+\d+(?:,\d+)*\s+([a-z][a-z-]{1,22}(?:\s+[a-z][a-z-]{1,18})?)\s+to\s+(\d+(?:,\d+)*)(?!\s+[a-z])/gi,
      (full, noun, nextNum) => {
        const firstWord = noun.split(/\s+/)[0].toLowerCase();
        return SCOPE_STOP_WORDS.has(firstWord) ? `to ${nextNum}` : `to ${nextNum} ${noun}`;
      });
    s = s.replace(/\bfrom\s+\d+(?:,\d+)*(?:\s+[a-z][a-z-]{1,22}(?:\s+[a-z][a-z-]{1,18})?)?\s+to\s+(?=\d)/gi, "to ");
    s = s.replace(/\b(?:change|update|increase|reduce|expand|move|bump|upgrade)\s+\d+(?:,\d+)*(?:\s+[a-z][a-z-]{1,22}(?:\s+[a-z][a-z-]{1,18})?)?\s+to\s+(?=\d)/gi, "to ");
    return s;
  }

  function extractUnitCounts(str) {
    const out = [];
    const s = String(str || "");
    const addUnit = (rawWords, val, extraHead = null) => {
      const words = rawWords.map(w => w.toLowerCase()).filter(w => w && !SCOPE_STOP_WORDS.has(w));
      if (words.length === 0) return;
      const normed = words.map(w => singularizeWord(w));
      const unit = normed.join(" ");
      const headUnit = extraHead || (normed.length > 1 ? normed[normed.length - 1] : null);
      if (!out.some(x => x.unit === unit && x.value === val)) {
        out.push({ unit, headUnit, value: val });
      }
    };

    const re1 = /\b(\d{1,6}(?:,\d{3})*)\s*[-\s]+([a-z][a-z-]{1,22})(?:\s+([a-z][a-z-]{1,18}))?/gi;
    let m;
    while ((m = re1.exec(s)) !== null) {
      const before = s.slice(Math.max(0, m.index - 24), m.index);
      if (/(?:₹|\$|rs\.?|inr|usd|eur|gbp)\s*$/i.test(before) || ORDINAL_PREFIX_RE.test(before)) continue;
      const afterNum = s.slice(m.index + m[1].length);
      if (/^(?:\.\d|%|\/|:)/.test(afterNum)) continue;
      const val = Number(m[1].replace(/,/g, ""));
      if (!Number.isFinite(val)) continue;
      const w1 = m[2].toLowerCase();
      if (SCOPE_STOP_WORDS.has(w1)) continue;
      const isHyphenBound = /^\s*-/.test(afterNum);
      const w2 = !isHyphenBound && m[3] ? m[3].toLowerCase() : "";
      const w2Ok = w2 && !SCOPE_STOP_WORDS.has(w2) && !/(?:ly|ed|ing)$/.test(w2);
      const afterMatch = s.slice(m.index + m[0].length);
      const roundRev = /^rounds?$/.test(w1) && /^\s+of\s+(?:revisions?|feedback|changes?|edits?)\b/i.test(afterMatch);
      addUnit(w2Ok ? [w1, w2] : [w1], val, roundRev ? "revision" : null);
    }

    const pivotRe = /\b(?:is\s+now|now\s+at|up\s+to|down\s+to|to|now|=|be|:)\s*(\d{1,6}(?:,\d{3})*)\b/gi;
    while ((m = pivotRe.exec(s)) !== null) {
      const afterMatch = s.slice(m.index + m[0].length);
      if (/^(?:\.\d|%|\/|:)/.test(afterMatch)) continue;
      if (/^\s*(?:jan|january|feb|february|mar|march|apr|april|may|jun|june|jul|july|aug|august|sep|sept|september|oct|october|nov|november|dec|december|am|pm|k|%|\/)/i.test(afterMatch)) continue;
      const val = Number(m[1].replace(/,/g, ""));
      if (!Number.isFinite(val) || (val >= 1900 && val <= 2100)) continue;

      const clauseBefore = s.slice(0, m.index).split(/[,.;!?]|\bfrom\b|\band\b/i).pop() || "";
      const tokens = clauseBefore.trim().match(/[a-z][a-z-]{1,22}/gi) || [];
      const trailingNouns = [];
      for (let i = tokens.length - 1; i >= 0 && trailingNouns.length < 2; i--) {
        const low = tokens[i].toLowerCase();
        if (SCOPE_STOP_WORDS.has(low) || /(?:ly|ed|ing)$/.test(low)) {
          if (trailingNouns.length > 0) break;
          continue;
        }
        trailingNouns.unshift(low);
      }
      if (trailingNouns.length > 0) {
        addUnit(trailingNouns, val);
      }
    }
    return out;
  }

  function clauseEntriesFromConfirmed(items, rawSourceText) {
    const entries = [];
    for (const item of items || []) {
      const q = String(item && item.quote || "").trim();
      if (!q) continue;
      const subs = splitReplyClauses(q);
      const validSubs = subs.filter(sub => isVerbatimIn(sub, rawSourceText));
      if (validSubs.length > 1) {
        validSubs.forEach(sub => entries.push({ text: stripHtmlTags(sub) || sub, quote: sub }));
      } else {
        entries.push({ text: item.text || stripHtmlTags(q) || q, quote: q });
      }
    }
    return entries;
  }

  function detectRuleContradictions(origEntries, replyEntries, originalText, replyText) {
    const contradictions = [];
    const seenKeys = new Set();
    let cid = 0;

    for (const o of origEntries) {
      for (const r of replyEntries) {
        if (!isVerbatimIn(o.quote, originalText) || !isVerbatimIn(r.quote, replyText)) continue;
        const replyTarget = extractReplyTargetView(r.quote);

        // 1. Price / Budget numbers conflict
        const oMoney = extractMoneyValues(o.quote);
        const rMoney = extractMoneyValues(replyTarget);
        if (oMoney.length > 0 && rMoney.length > 0 && !oMoney.some(v => rMoney.includes(v))) {
          const k = `budget:${o.quote}:${r.quote}`.toLowerCase();
          if (!seenKeys.has(k)) {
            seenKeys.add(k);
            contradictions.push({
              id: `c-${cid++}`,
              topic: "Budget",
              originalText: cleanBriefFact(o.text, "budget") || o.text,
              originalQuote: o.quote,
              replyText: cleanBriefFact(r.text, "budget") || r.text,
              replyQuote: r.quote,
              question: `Contradiction on Budget: keep original ("${o.quote}") or use reply ("${r.quote}")?`,
              resolution: "unresolved"
            });
          }
        }

        // 2. Date / Deadline conflict
        const oDates = extractDateKeys(o.quote);
        const rDates = extractDateKeys(replyTarget);
        if (oDates.length > 0 && rDates.length > 0 && !oDates.some(v => rDates.includes(v))) {
          const k = `deadline:${o.quote}:${r.quote}`.toLowerCase();
          if (!seenKeys.has(k)) {
            seenKeys.add(k);
            contradictions.push({
              id: `c-${cid++}`,
              topic: "Deadline",
              originalText: cleanBriefFact(o.text, "deadline") || o.text,
              originalQuote: o.quote,
              replyText: cleanBriefFact(r.text, "deadline") || r.text,
              replyQuote: r.quote,
              question: `Contradiction on Deadline: keep original ("${o.quote}") or use reply ("${r.quote}")?`,
              resolution: "unresolved"
            });
          }
        }

        // 3. Same-unit explicit numeric scope counts conflict (e.g. 4 pages vs 8 pages, 5 warehouses vs 12 warehouses)
        const scopeReplyView = normalizeReplyScopeView(replyTarget);
        const hasUpdateCue = /\b(?:instead\s+of|rather\s+than|actually|change|update|increase|reduce|expand|move|bump|upgrade|from\s+\d)\b/i.test(r.quote);
        const oCounts = extractUnitCounts(o.quote);
        const rCounts = extractUnitCounts(scopeReplyView);
        const countsMatch = (oc, rc) =>
          oc.unit === rc.unit ||
          (hasUpdateCue && (
            (oc.headUnit && oc.headUnit === rc.unit) ||
            (rc.headUnit && oc.unit === rc.headUnit) ||
            (oc.headUnit && rc.headUnit && oc.headUnit === rc.headUnit)
          ));
        for (const oc of oCounts) {
          for (const rc of rCounts) {
            if (countsMatch(oc, rc) && oc.value !== rc.value && !oCounts.some(ox => countsMatch(ox, rc) && ox.value === rc.value)) {
              const effectiveUnit = (oc.headUnit && rc.unit === oc.headUnit) ? rc.unit : oc.unit;
              const isRevision = effectiveUnit === "revision" || effectiveUnit === "round" || oc.headUnit === "revision" || rc.headUnit === "revision";
              const labelUnit = effectiveUnit === "page"
                ? "Pages or scope"
                : (isRevision ? "Revisions" : `Count (${pluralizeUnitLabel(effectiveUnit)})`);
              const fieldKey = isRevision ? "revisions" : "pagesOrScope";
              const k = `${effectiveUnit}:${o.quote}:${r.quote}`.toLowerCase();
              if (!seenKeys.has(k)) {
                seenKeys.add(k);
                contradictions.push({
                  id: `c-${cid++}`,
                  topic: labelUnit,
                  originalText: cleanBriefFact(o.text, fieldKey) || o.text,
                  originalQuote: o.quote,
                  replyText: cleanBriefFact(r.text, fieldKey) || r.text,
                  replyQuote: r.quote,
                  question: `Contradiction on ${labelUnit}: keep original ("${o.quote}") or use reply ("${r.quote}")?`,
                  resolution: "unresolved"
                });
              }
            }
          }
        }
      }
    }
    return contradictions;
  }

  function unclearResolvedByReply(u, replyConfirmedText) {
    if (!replyConfirmedText) return false;
    const why = String(u && u.why || "");
    if (why === "Budget is not a number") return CORE_MISS[0][1].test(replyConfirmedText);
    if (why === "Timing is not a date") return CORE_MISS[1][1].test(replyConfirmedText);
    if (why === "Subjective style word") return /\b(minimal|minimalist|grid|column|white|black|palette|hex|#[0-9a-f]{3,6}|https?:\/\/|layout|typography|font|theme)\b/i.test(replyConfirmedText);
    if (why === "Quality with no target") return /\b(\d+\s*(?:ms|s|sec|seconds?|users?|requests?|mb|kb|%|fps))\b/i.test(replyConfirmedText);
    if (why === "Usability left undefined") return /\b(step|flow|screen|guest|otp|students?|patients?|staff|customers?|users?)\b/i.test(replyConfirmedText) && /\d|\b(only|flow|must)\b/i.test(replyConfirmedText);
    if (why === "Capability not defined") return /\b(ai|recommend|chatbot|assistant|model|gpt|gemini)\b/i.test(replyConfirmedText) && /\b(will|must|should|only|no ai|without ai|search|suggest)\b/i.test(replyConfirmedText);
    if (why === "Refers to another product") return /\b(layout|menu|grid|copy|different|instead|like|style|checkout|columns?)\b/i.test(replyConfirmedText);
    if (why === "Vague quantity or scope") return /\b(\d+\s+(?:pages?|screens?|modules?|features?|sections?)|exact|include)\b/i.test(replyConfirmedText);
    if (why === "Hedged or undecided") return /\b(confirmed|yes|must|fixed|include|required|only|not needed)\b/i.test(replyConfirmedText);
    return false;
  }

  function recheckWithReply(originalText, replyText, opts = {}) {
    const orig = String(originalText || "");
    const reply = String(replyText || "");
    const base = analyse(orig, opts);
    if (!reply.trim()) {
      return {
        ...base,
        hasReply: false,
        confirmed: base.confirmed.map(c => ({ ...c, source: "original" })),
        unclear: base.unclear.map(u => ({ ...u, source: "original" })),
        contradictions: [],
        promotedFromReply: []
      };
    }

    const replyConfirmedRaw = [];
    const replyUnclear = [];
    const replyUnclearRecords = [];
    const origSentences = split(orig);
    const replySentences = split(reply);

    const origUnclearRecords = [];
    origSentences.forEach((s, sentenceIdx) => {
      if (PROMPT_INJECTION_RE.test(normalizeQuotesAscii(s))) return;
      origUnclearRecords.push(...collectSentenceUnclear(s, sentenceIdx, "original"));
    });

    replySentences.forEach((s, rIdx) => {
      const sNorm = normalizeQuotesAscii(s);
      if (PROMPT_INJECTION_RE.test(sNorm)) return;

      const sentenceUnclear = collectSentenceUnclear(s, origSentences.length + rIdx, "reply");
      for (const u of sentenceUnclear) {
        replyUnclear.push({
          quote: u.quote,
          why: u.why,
          question: u.question,
          priority: u.priority,
          source: "reply"
        });
        replyUnclearRecords.push(u);
      }

      const clauses = splitReplyClauses(s);
      for (const clause of clauses) {
        const cNorm = normalizeQuotesAscii(clause);
        if (PROMPT_INJECTION_RE.test(cNorm) || HEDGED.test(cNorm) || NEGATION_RE.test(cNorm)) continue;
        const clauseVague = VAGUE.some(([re]) => {
          const testRe = new RegExp(re.source, re.flags.replace("g", ""));
          return testRe.test(cNorm);
        });
        if (!clauseVague && (REQV.test(cNorm) || RESPV.test(cNorm) || CONCRETE_DETAIL.test(cNorm) || DOMAIN_ANSWER_RE.test(cNorm) || /\d/.test(cNorm))) {
          if (isVerbatimIn(clause, reply)) {
            replyConfirmedRaw.push({
              text: stripHtmlTags(clause) || clause,
              quote: clause,
              source: "reply"
            });
          }
        }
      }

      if (!HEDGED.test(sNorm) && !NEGATION_RE.test(sNorm)) {
        const rawClause = extractAssetDeliveryClause(s, sNorm);
        if (rawClause && isVerbatimIn(rawClause, reply)) {
          const alreadyCovered = replyConfirmedRaw.some(rc => rc.quote.includes(rawClause));
          if (!alreadyCovered) {
            replyConfirmedRaw.push({
              text: formatAssetConfirmedText(rawClause),
              quote: rawClause,
              source: "reply"
            });
          }
        }
      }
    });

    const origConflictEntries = clauseEntriesFromConfirmed(base.confirmed, orig);
    const replyConflictEntries = clauseEntriesFromConfirmed(replyConfirmedRaw, reply);
    const contradictions = detectRuleContradictions(origConflictEntries, replyConflictEntries, orig, reply);

    const conflictOrigQuotes = new Set(contradictions.map(c => c.originalQuote));
    const conflictReplyQuotes = new Set(contradictions.map(c => c.replyQuote));

    // Hold conflicted original/reply clauses out until explicitly resolved by the user.
    const confirmed = [];
    const seenConf = new Set();
    const pushConf = item => {
      const k = `${item.source}:${item.quote}`.toLowerCase();
      if (!seenConf.has(k)) {
        seenConf.add(k);
        confirmed.push(item);
        return true;
      }
      return false;
    };

    for (const oEntry of origConflictEntries) {
      if (!conflictOrigQuotes.has(oEntry.quote)) {
        pushConf({ text: oEntry.text, quote: oEntry.quote, source: "original" });
      }
    }
    const promotedFromReply = [];
    for (const rEntry of replyConflictEntries) {
      if (!conflictReplyQuotes.has(rEntry.quote)) {
        const promoted = { text: rEntry.text, quote: rEntry.quote, source: "reply" };
        if (pushConf(promoted)) {
          promotedFromReply.push(promoted);
        }
      }
    }

    const nonConflictReplyText = promotedFromReply.map(c => `${c.text} ${c.quote}`).join("\n");
    const openOrigRecords = origUnclearRecords.filter(u => !unclearResolvedByReply(u, nonConflictReplyText));
    const openOrigUnclear = openOrigRecords.map(u => ({
      quote: u.quote,
      why: u.why,
      question: u.question,
      priority: u.priority,
      source: "original"
    }));
    const unclear = [...openOrigUnclear, ...replyUnclear];

    const projectType = opts && PROJECT_TYPES.some(t => t.id === opts.projectType)
      ? opts.projectType
      : (base.projectType || detectProjectType(`${orig}\n${nonConflictReplyText}`));

    const nonConflictCombined = `${orig}\n${nonConflictReplyText}`;
    const conflictTopics = new Set(contradictions.map(c => c.topic.toLowerCase()));
    const rawMissing = getMissingChecklist(nonConflictCombined, projectType);
    const hasBudgetUnclear = unclear.some(u => u.why === "Budget is not a number");
    const hasTimingUnclear = unclear.some(u => u.why === "Timing is not a date");
    const missing = rawMissing.filter(m => !conflictTopics.has(m.topic.toLowerCase()));

    const qRaw = [];
    const seenQ = new Set();
    const addQ = (question, priority) => {
      const clean = String(question || "").trim();
      const k = clean.toLowerCase();
      if (k && !seenQ.has(k)) {
        seenQ.add(k);
        qRaw.push({ question: clean, priority: normalizePriority(priority, "Important") });
      }
    };
    contradictions.forEach(c => addQ(c.question, "Blocker"));
    buildQuestionsFromUnclear([...openOrigRecords, ...replyUnclearRecords]).forEach(uq => addQ(uq.question, uq.priority));
    missing.forEach(m => {
      if (m.topic === "Budget" && hasBudgetUnclear) return;
      if (m.topic === "Deadline" && hasTimingUnclear) return;
      addQ(m.question, m.priority);
    });

    const deliv = buildDeliverables(confirmed, unclear, missing, []);
    const out = {
      projectType,
      detectedType: base.detectedType,
      hasReply: true,
      confirmed,
      promotedFromReply,
      contradictions,
      unclear,
      missing,
      deliverables: deliv.confirmedChecklist.map(d => d.text),
      questions: qRaw.map(q => q.question),
      prioritizedQuestions: qRaw,
      mode: "rules"
    };
    return reconcileWithDraftBrief(out, orig);
  }

  function resolveContradiction(analysis, cid, choice, originalText) {
    if (!analysis || !Array.isArray(analysis.contradictions)) return analysis;
    const contradictions = analysis.contradictions.map(c => ({ ...c }));
    const target = contradictions.find(c => c.id === cid);
    if (!target) return analysis;

    const useReply = choice === "reply";
    target.resolution = useReply ? "resolved_reply" : "resolved_original";

    const chosenQuote = useReply ? target.replyQuote : target.originalQuote;
    const chosenText = useReply ? target.replyText : target.originalText;
    const rejectedQuote = useReply ? target.originalQuote : target.replyQuote;
    const chosenSource = useReply ? "reply" : "original";

    const rejectedChosenElsewhere = contradictions.some(c2 =>
      c2.id !== cid &&
      c2.resolution !== "unresolved" &&
      ((c2.resolution === "resolved_reply" && c2.replyQuote === rejectedQuote) ||
        (c2.resolution === "resolved_original" && c2.originalQuote === rejectedQuote))
    );

    const confirmed = (analysis.confirmed || [])
      .filter(item => item && item.quote !== chosenQuote && (rejectedChosenElsewhere || item.quote !== rejectedQuote));
    confirmed.push({ text: chosenText, quote: chosenQuote, source: chosenSource });

    const targetTopicLower = String(target.topic || "").toLowerCase();
    const missing = (analysis.missing || []).filter(m => String(m && m.topic || "").toLowerCase() !== targetTopicLower);

    const remainingQ = (analysis.prioritizedQuestions || [])
      .filter(q => q && q.question !== target.question);
    const prioritizedQuestions = sortPrioritizedQuestions(remainingQ);
    const deliv = buildDeliverables(confirmed, analysis.unclear || [], missing, analysis.deliverables || []);

    const out = {
      ...analysis,
      confirmed,
      contradictions,
      missing,
      deliverables: deliv.confirmedChecklist.map(d => d.text),
      prioritizedQuestions,
      questions: prioritizedQuestions.map(q => q.question)
    };
    return typeof originalText === "string" && originalText ? reconcileWithDraftBrief(out, originalText) : out;
  }

  return {
    SAMPLES,
    REPLY_SAMPLES,
    PROJECT_TYPES,
    PRIORITY_LEVELS,
    PRIORITY_RANK,
    VAGUE,
    REQV,
    RESPV,
    CONCRETE_DETAIL,
    HEDGED,
    MISS,
    CORE_MISS,
    TYPE_MISS,
    DELIV,
    CONFIRMED_DELIV,
    GEN,
    DRAFT_BRIEF_FIELDS,
    isFirstPersonRequester,
    detectProjectType,
    getProjectTypeLabel,
    normalizePriority,
    inferQuestionPriority,
    getMissingChecklist,
    sortPrioritizedQuestions,
    reconcileWithDraftBrief,
    applyProjectType,
    recheckWithReply,
    resolveContradiction,
    buildDraftBrief,
    buildDeliverables,
    split,
    stripHtmlTags,
    analyse
  };
});
