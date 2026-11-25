import initialTranslations from "./translations.json"

export interface LandingCopy {
  nav: {
    home: string
    about: string
    opportunities: string
    stories: string
    faq: string
    support: string
    myMatches: string
    saved: string
    adminPortal: string
    signIn: string
    signOut: string
    explore: string
    registerFree: string
    findOpportunities: string
  }
  hero: {
    trustTextPrefix: string
    trustTextBold: string
    trustTextSuffix: string
    headlineStart: string
    headlineEm: string
    headlineEnd: string
    subtitle: string
    ctaPrimary: string
    ctaSecondary: string
    marquee: Array<{ title: string; desc: string }>
    ticker: string[]
  }
  streams: {
    eyebrow: string
    title: string
    subtitle: string
    items: Array<{ title: string; desc: string }>
  }
  journey: {
    eyebrow: string
    title: string
    subtitle: string
    steps: Array<{ step: string; title: string; desc: string }>
  }
  stage: {
    badge: string
    title: string
    subtitle: string
    solarCycle: string
    defaultHint: string
  }
  packages: {
    eyebrow: string
    title: string
    subtitle: string
    selectStreamHeading: string
    guaranteedLabel: string
    plans: {
      vocational: { title: string; sub: string; stipend: string; cta: string; features: string[] }
      general: { title: string; sub: string; stipend: string; cta: string; features: string[] }
      technical: { title: string; sub: string; stipend: string; cta: string; features: string[] }
    }
  }
  assurance: {
    heading: string
  }
  about: {
    badge: string
    title: string
    p1: string
    p2: string
    cta: string
    chip1: string
    chip2: string
  }
  stories: {
    eyebrow: string
    title: string
    subtitle: string
  }
  faq: {
    title: string
    subtitle: string
    portalTitle: string
    portalDesc: string
    portalCta: string
    items: Array<{ q: string; a: string }>
  }
  discovery: {
    eyebrow: string
    title: string
    subtitle: string
    browseAll: string
    backToDiscovery: string
    resultsSubtitle: string
    filters: string
  }
  footer: {
    mandate: string
    findVacancies: string
    col1Title: string
    col2Title: string
    col3Title: string
    copyright: string
    disclaimer: string
  }
}

const EN_COPY: LandingCopy = {
  nav: {
    home: "Home",
    about: "About Scheme",
    opportunities: "Opportunities",
    stories: "Success Stories",
    faq: "FAQ",
    support: "Support",
    myMatches: "My Matches",
    saved: "Saved",
    adminPortal: "Admin Portal",
    signIn: "Sign In",
    signOut: "Sign Out",
    explore: "Explore",
    registerFree: "Register Free",
    findOpportunities: "Find Opportunities",
  },
  hero: {
    trustTextPrefix: "Over ",
    trustTextBold: "1.25 Crore Opportunities",
    trustTextSuffix: " backed by Government of India & Top 500 Corporates",
    headlineStart: "Real corporate pathways for India's youth, ",
    headlineEm: "guaranteed",
    headlineEnd: ", across premier industry",
    subtitle:
      "The Prime Minister's Internship Scheme provides 12-month corporate internships with a statutory ₹5,000 monthly stipend and ₹6,000 incidentals grant. Direct DBT transfers with zero application fee.",
    ctaPrimary: "Find Opportunities",
    ctaSecondary: "Check Stream Eligibility",
    marquee: [
      {
        title: "Manufacturing & Automotive",
        desc: "Tata Motors, Maruti Suzuki, M&M • Pune, Chakan & Chennai clusters",
      },
      {
        title: "Banking & Financial Services",
        desc: "SBI, HDFC, ICICI • Operations, Branch & Compliance roles",
      },
      {
        title: "Digital Infrastructure & IT",
        desc: "Infosys, L&T Technology • Cloud, Telemetry & IT Support",
      },
      {
        title: "Energy & Heavy Engineering",
        desc: "BHEL, NTPC, ONGC, L&T • Power, Plant & Civil Maintenance",
      },
    ],
    ticker: [
      "₹5,000 Monthly Stipend",
      "Central DBT Direct Transfer",
      "₹6,000 One-time Grant",
      "Top 500 Corporates",
      "100% Free Application",
      "28 States & UTs",
      "27 Regional Languages",
      "Statutory Government Assurance",
    ],
  },
  streams: {
    eyebrow: "Statutory Scheme Pillars",
    title: "Direct Pathways Tailored for Your Qualification",
    subtitle:
      "Exclusively reserved for Polytechnic diplomas, ITI certificates, and non-premier degrees. Graduates from IIT, IIM, and full-time enrolled students are strictly excluded to safeguard all 1.25 Crore opportunities for you.",
    items: [
      {
        title: "Polytechnic & ITI Cadre",
        desc: "Hands-on shopfloor engineering, precision tooling, automotive assembly, and industrial automation with India's manufacturing leaders like Tata Motors and Maruti Suzuki.",
      },
      {
        title: "Commerce & Arts Graduates",
        desc: "Real-world corporate operations in retail banking, branch management, supply-chain logistics, and public sector administrative CSR programs across SBI, HDFC, and PSUs.",
      },
      {
        title: "Technical & BCA Streams",
        desc: "Digital infrastructure maintenance, database operations, cloud telemetry, and enterprise software support across corporate technology and telecommunications hubs.",
      },
    ],
  },
  journey: {
    eyebrow: "The Path to Opportunity",
    title: "A 3-Step Journey Designed with Zero Friction",
    subtitle:
      "From your first eligibility check to verified official portal submission, we ensure you never face unexpected rejection.",
    steps: [
      {
        step: "Step 01 — Pre-Eligibility Verification",
        title: "Certainty before you apply",
        desc: "Instant mathematical rule checking against statutory scheme criteria (Age 21–24, educational stream, family income < ₹8L, non-IIT/IIM). No guessing, no wasted applications.",
      },
      {
        step: "Step 02 — Sector & District Matching",
        title: "Find opportunities near home",
        desc: "Filter verified corporate vacancies by your home district, preferred industrial cluster, and language preference across 28 states and Union Territories.",
      },
      {
        step: "Step 03 — Official Portal Direct Application",
        title: "Pre-flight checklist & verified redirect",
        desc: "Review your Aadhaar mobile linkage and bank passbook for DBT, then redirect securely to the official Ministry portal at pminternship.mca.gov.in with 100% preparation.",
      },
    ],
  },
  stage: {
    badge: "Interactive Aspirational Journey · 60 FPS SVG Line Art",
    title: "From Rural Campuses to Corporate Hubs",
    subtitle:
      "Hand-inked vector representation of candidates progressing into automotive shopfloors, commercial banking, and digital infrastructure under the Prime Minister's Internship Scheme.",
    solarCycle: "Solar Cycle:",
    defaultHint: "Move pointer for wind · Click candidates to interact",
  },
  packages: {
    eyebrow: "Tailored Streams",
    title: "Statutory Candidate Allocations",
    subtitle:
      "Choose your qualification stream to view your guaranteed statutory monthly stipend, grant entitlement, and corporate sector allocations.",
    selectStreamHeading: "Select Your Qualification Stream",
    guaranteedLabel: "Guaranteed Stipend",
    plans: {
      vocational: {
        title: "Vocational & Polytechnic Stream",
        sub: "Mechanical, Electrical, Civil, ITI & 3-Year Diplomas",
        stipend: "₹5,000 / mo",
        cta: "Explore Vocational Opportunities",
        features: [
          "₹4,500 Monthly Central DBT Transfer",
          "₹500 Corporate CSR Monthly Top-Up",
          "₹6,000 One-time Incidentals Grant",
          "Automotive & Heavy Industry Shopfloor",
          "Accidental Insurance under PMSBY",
          "Government-backed Scheme Certificate",
        ],
      },
      general: {
        title: "General Undergraduate Stream",
        sub: "B.Com, B.Sc, B.A., BBA & Humanities Graduates",
        stipend: "₹5,000 / mo",
        cta: "Explore Corporate & Banking Roles",
        features: [
          "₹4,500 Monthly Central DBT Transfer",
          "₹500 Corporate CSR Monthly Top-Up",
          "₹6,000 One-time Incidentals Grant",
          "Retail Banking, Finance & Branch Operations",
          "Supply Chain & Corporate Logistics",
          "Zero Application Fee or Bond Commitment",
        ],
      },
      technical: {
        title: "Computing & Technical Stream",
        sub: "BCA, B.Sc Computer Science & Non-Premier Tech",
        stipend: "₹5,000 / mo",
        cta: "Explore Tech & Digital Openings",
        features: [
          "₹4,500 Monthly Central DBT Transfer",
          "₹500 Corporate CSR Monthly Top-Up",
          "₹6,000 One-time Incidentals Grant",
          "Enterprise IT & Digital Infrastructure",
          "Data Systems & Smart Manufacturing Telemetry",
          "Reserved from Premier-Institute Competition",
        ],
      },
    },
  },
  assurance: {
    heading: "Participating Corporate CSR Partners & Top 500 Enterprises",
  },
  about: {
    badge: "✶ Direct Benefit Transfer (DBT)",
    title: "National Industry Experience with Complete Transparency",
    p1: "The Prime Minister's Internship Scheme is built on an uncompromising commitment: reserving high-value corporate training for youth from Tier-2, Tier-3, and rural institutions.",
    p2: "By strictly excluding premier institutes (IIT/IIM/IISc) and charging zero application or processing fees, every statutory opportunity reaches genuine aspirants across India's 28 states.",
    cta: "Read Scheme Guidelines",
    chip1: "100% Free Scheme",
    chip2: "Aadhaar e-KYC",
  },
  stories: {
    eyebrow: "Candidate Aspirations",
    title: "Transforming Ambition into Industry Stature",
    subtitle: "Real stories from Polytechnic diploma holders, commerce graduates, and vocational candidates across India.",
  },
  faq: {
    title: "Common Questions About the Scheme",
    subtitle: "Clear, authoritative answers regarding eligibility criteria, DBT disbursement, and statutory rules.",
    portalTitle: "Official Scheme Portal",
    portalDesc: "Applications and Aadhaar e-KYC must be completed on the official Ministry of Corporate Affairs portal.",
    portalCta: "Visit Official MCA Portal",
    items: [
      {
        q: "What is the statutory age limit and how is it calculated?",
        a: "Candidates must be between 21 and 24 years of age on the scheme's application cutoff date. Proof of birth is verified via your High School (Class 10) marksheet or Aadhaar e-KYC on the official portal.",
      },
      {
        q: "How is the ₹5,000 monthly stipend paid out?",
        a: "The stipend is distributed monthly: ₹4,500 is credited directly by the Government of India via Direct Benefit Transfer (DBT) into your Aadhaar-linked bank account, while ₹500 is paid directly by the partner company through CSR funds. Additionally, you receive a ₹6,000 one-time grant upon joining.",
      },
      {
        q: "Are students from premier institutes (IIT, IIM, IISc) eligible?",
        a: "No. The scheme strictly excludes graduates of premier institutions (IIT, IIM, IISc, NLU, etc.) as well as candidates with higher degrees (MBA, CA, CMA, CS, MBBS, BDS) or regular government employees in their immediate family. This legally reserves 100% of openings for non-premier degree and diploma holders.",
      },
      {
        q: "Is there any application fee or registration charge?",
        a: "Zero fee. The Prime Minister's Internship Scheme is completely free. The Ministry of Corporate Affairs and partner companies never charge any fee for registration, selection, or placement. Never pay unauthorized intermediaries.",
      },
    ],
  },
  discovery: {
    eyebrow: "Deterministic Matching",
    title: "Discover Verified Opportunities Near You",
    subtitle:
      "Enter your education stream, key skills, and preferred location to calculate instant mathematical relevance scores across genuine corporate openings.",
    browseAll: "Browse All Database Opportunities",
    backToDiscovery: "Back to Discovery",
    resultsSubtitle: "Deterministic score calculation across active verified opportunities",
    filters: "Filters",
  },
  footer: {
    mandate:
      "Authoritative discovery, provenance verification, and deterministic pre-eligibility engine for the Prime Minister's Internship Scheme.",
    findVacancies: "Find Vacancies",
    col1Title: "Scheme Streams",
    col2Title: "Entitlements",
    col3Title: "Official Links",
    copyright: "© 2026 Prime Minister's Internship Scheme Discovery Platform. All rights reserved.",
    disclaimer: "Government of India statutory CSR initiative for youth empowerment.",
  },
}

const HI_COPY: LandingCopy = {
  nav: {
    home: "मुख्य पृष्ठ",
    about: "योजना के बारे में",
    opportunities: "अवसर",
    stories: "सफलता की कहानियां",
    faq: "सामान्य प्रश्न",
    support: "सहायता",
    myMatches: "मेरे मिलान",
    saved: "सहेजे गए",
    adminPortal: "एडमिन पोर्टल",
    signIn: "साइन इन करें",
    signOut: "साइन आउट",
    explore: "खोजें",
    registerFree: "मुफ्त पंजीकरण",
    findOpportunities: "अवसर खोजें",
  },
  hero: {
    trustTextPrefix: "भारत सरकार और शीर्ष 500 कंपनियों द्वारा समर्थित ",
    trustTextBold: "1.25 करोड़+ अवसर",
    trustTextSuffix: "",
    headlineStart: "भारत के युवाओं के लिए शीर्ष उद्योगों में वास्तविक कॉर्पोरेट अवसर, ",
    headlineEm: "सुनिश्चित",
    headlineEnd: "",
    subtitle:
      "प्रधानमंत्री इंटर्नशिप योजना ₹5,000 मासिक वजीफे और ₹6,000 एकमुश्त अनुदान के साथ 12 महीने की कॉर्पोरेट इंटर्नशिप प्रदान करती है। बिना किसी आवेदन शुल्क के सीधे DBT ट्रांसफर।",
    ctaPrimary: "अवसर खोजें",
    ctaSecondary: "पात्रता जांचें",
    marquee: [
      { title: "विनिर्माण और ऑटोमोटिव", desc: "टाटा मोटर्स, मारुति सुजुकी, एमएंडएम • पुणे और चेन्नई क्लस्टर" },
      { title: "बैंकिंग और वित्तीय सेवाएं", desc: "एसबीआई, एचडीएफसी, आईसीआईसीआई • संचालन और शाखा भूमिकाएं" },
      { title: "डिजिटल इन्फ्रास्ट्रक्चर और आईटी", desc: "इंफोसिस, एलएंडटी टेक्नोलॉजी • क्लाउड और आईटी सहायता" },
      { title: "ऊर्जा और भारी इंजीनियरिंग", desc: "भेल, एनटीपीसी, ओएनजीसी • बिजली और संयंत्र रखरखाव" },
    ],
    ticker: [
      "₹5,000 मासिक वजीफा",
      "सीधा DBT बैंक ट्रांसफर",
      "₹6,000 एकमुश्त अनुदान",
      "शीर्ष 500 कॉर्पोरेट कंपनियां",
      "100% निशुल्क आवेदन",
      "28 राज्य और केंद्र शासित प्रदेश",
      "27 क्षेत्रीय भाषाएं",
      "सरकारी वैधानिक आश्वासन",
    ],
  },
  streams: {
    eyebrow: "योजना के वैधानिक स्तंभ",
    title: "आपकी योग्यता के अनुसार सीधे अवसर",
    subtitle:
      "पॉलिटेक्निक डिप्लोमा, आईटीआई प्रमाणपत्र और गैर-प्रीमियर डिग्रियों के लिए विशेष रूप से आरक्षित। आईआईटी/आईआईएम स्नातकों को बाहर रखा गया है ताकि आपके लिए अवसर सुरक्षित रहें।",
    items: [
      {
        title: "पॉलिटेक्निक और आईटीआई संवर्ग",
        desc: "टाटा मोटर्स और मारुति सुजुकी जैसी कंपनियों के साथ शॉपफ्लोर इंजीनियरिंग, ऑटोमोटिव असेंबली और औद्योगिक स्वचालन।",
      },
      {
        title: "वाणिज्य और कला स्नातक",
        desc: "एसबीआई, एचडीएफसी और पीएसयू में रिटेल बैंकिंग, शाखा प्रबंधन, सप्लाई-चेन लॉजिस्टिक्स और प्रशासनिक सीएसआर भूमिकाएं।",
      },
      {
        title: "तकनीकी और बीसीए स्ट्रीम",
        desc: "प्रमुख तकनीकी केंद्रों में डिजिटल इन्फ्रास्ट्रक्चर रखरखाव, डेटाबेस संचालन, क्लाउड और एंटरप्राइज सॉफ्टवेयर सहायता।",
      },
    ],
  },
  journey: {
    eyebrow: "अवसर का मार्ग",
    title: "बिना किसी परेशानी के 3-चरणीय यात्रा",
    subtitle: "आपकी पहली पात्रता जांच से लेकर आधिकारिक पोर्टल पर आवेदन तक, हम पूरी स्पष्टता सुनिश्चित करते हैं।",
    steps: [
      {
        step: "चरण 01 — पूर्व-पात्रता सत्यापन",
        title: "आवेदन से पहले निश्चितता",
        desc: "आयु (21-24), शैक्षणिक योग्यता, पारिवारिक आय (< ₹8 लाख) और गैर-आईआईटी/आईआईएम मानदंडों के विरुद्ध त्वरित नियम जांच।",
      },
      {
        step: "चरण 02 — क्षेत्र और जिला मिलान",
        title: "अपने जिले के पास अवसर खोजें",
        desc: "28 राज्यों और केंद्र शासित प्रदेशों में अपने गृह जिले, औद्योगिक क्लस्टर और भाषा के अनुसार सत्यापित रिक्तियां खोजें।",
      },
      {
        step: "चरण 03 — आधिकारिक पोर्टल आवेदन",
        title: "सत्यापित चेकलिस्ट और सुरक्षित रीडायरेक्ट",
        desc: "DBT के लिए आधार मोबाइल लिंकिंग और बैंक पासबुक की समीक्षा करें और आधिकारिक मंत्रालय पोर्टल pminternship.mca.gov.in पर आवेदन करें।",
      },
    ],
  },
  stage: {
    badge: "इंटरैक्टिव एस्पिरेशनल जर्नी · 60 FPS SVG लाइन आर्ट",
    title: "ग्रामीण परिसरों से कॉर्पोरेट केंद्रों तक",
    subtitle:
      "प्रधानमंत्री इंटर्नशिप योजना के तहत ऑटोमोटिव शॉपफ्लोर, वाणिज्यिक बैंकिंग और डिजिटल बुनियादी ढांचे की ओर बढ़ते उम्मीदवारों का सजीव चित्रण।",
    solarCycle: "सौर चक्र:",
    defaultHint: "हवा के लिए पॉइंटर घुमाएं · संवाद करने के लिए उम्मीदवारों पर क्लिक करें",
  },
  packages: {
    eyebrow: "अनुकूलित स्ट्रीम",
    title: "उम्मीदवारों के लिए वैधानिक आवंटन",
    subtitle: "अपना गारंटीकृत मासिक वजीफा और कॉर्पोरेट आवंटन देखने के लिए अपनी योग्यता स्ट्रीम चुनें।",
    selectStreamHeading: "अपनी योग्यता स्ट्रीम चुनें",
    guaranteedLabel: "सुनिश्चित वजीफा",
    plans: {
      vocational: {
        title: "व्यावसायिक और पॉलिटेक्निक स्ट्रीम",
        sub: "मैकेनिकल, इलेक्ट्रिकल, सिविल, आईटीआई और 3-वर्षीय डिप्लोमा",
        stipend: "₹5,000 / माह",
        cta: "व्यावसायिक अवसर खोजें",
        features: [
          "₹4,500 मासिक केंद्रीय DBT ट्रांसफर",
          "₹500 कॉर्पोरेट CSR मासिक टॉप-अप",
          "₹6,000 एकमुश्त प्रासंगिक अनुदान",
          "ऑटोमोटिव और भारी उद्योग शॉपफ्लोर",
          "PMSBY के तहत दुर्घटना बीमा",
          "भारत सरकार द्वारा समर्थित प्रमाणपत्र",
        ],
      },
      general: {
        title: "सामान्य स्नातक स्ट्रीम",
        sub: "बी.कॉम, बी.एससी, बी.ए., बीबीए और मानविकी स्नातक",
        stipend: "₹5,000 / माह",
        cta: "कॉर्पोरेट और बैंकिंग भूमिकाएं देखें",
        features: [
          "₹4,500 मासिक केंद्रीय DBT ट्रांसफर",
          "₹500 कॉर्पोरेट CSR मासिक टॉप-अप",
          "₹6,000 एकमुश्त प्रासंगिक अनुदान",
          "रिटेल बैंकिंग, वित्त और शाखा संचालन",
          "सप्लाई चेन और कॉर्पोरेट लॉजिस्टिक्स",
          "शून्य आवेदन शुल्क या बांड प्रतिबद्धता",
        ],
      },
      technical: {
        title: "कंप्यूटिंग और तकनीकी स्ट्रीम",
        sub: "बीसीए, बी.एससी कंप्यूटर साइंस और गैर-प्रीमियर टेक",
        stipend: "₹5,000 / माह",
        cta: "तकनीकी और डिजिटल अवसर देखें",
        features: [
          "₹4,500 मासिक केंद्रीय DBT ट्रांसफर",
          "₹500 कॉर्पोरेट CSR मासिक टॉप-अप",
          "₹6,000 एकमुश्त प्रासंगिक अनुदान",
          "एंटरप्राइज आईटी और डिजिटल इन्फ्रास्ट्रक्चर",
          "डेटा सिस्टम और स्मार्ट मैन्युफैक्चरिंग",
          "प्रीमियर संस्थानों की प्रतिस्पर्धा से सुरक्षित",
        ],
      },
    },
  },
  assurance: {
    heading: "भागीदार कॉर्पोरेट सीएसआर कंपनियां और शीर्ष 500 उद्यम",
  },
  about: {
    badge: "✶ प्रत्यक्ष लाभ अंतरण (DBT)",
    title: "पूर्ण पारदर्शिता के साथ राष्ट्रीय उद्योग अनुभव",
    p1: "प्रधानमंत्री इंटर्नशिप योजना टियर-2, टियर-3 और ग्रामीण संस्थानों के युवाओं के लिए उच्च-मूल्य कॉर्पोरेट प्रशिक्षण आरक्षित करने के लिए प्रतिबद्ध है।",
    p2: "प्रीमियर संस्थानों (IIT/IIM/IISc) को सख्ती से बाहर रखकर और शून्य आवेदन शुल्क के साथ, प्रत्येक अवसर भारत के 28 राज्यों के वास्तविक उम्मीदवारों तक पहुंचता है।",
    cta: "योजना दिशानिर्देश पढ़ें",
    chip1: "100% निशुल्क योजना",
    chip2: "आधार ई-केवाईसी",
  },
  stories: {
    eyebrow: "उम्मीदवारों की आकांक्षाएं",
    title: "महत्वाकांक्षा को औद्योगिक पहचान में बदलना",
    subtitle: "भारत भर के पॉलिटेक्निक डिप्लोमा धारकों, वाणिज्य स्नातकों और व्यावसायिक उम्मीदवारों की वास्तविक कहानियां।",
  },
  faq: {
    title: "योजना के बारे में सामान्य प्रश्न",
    subtitle: "पात्रता मानदंड, डीबीटी भुगतान और वैधानिक नियमों के बारे में स्पष्ट उत्तर।",
    portalTitle: "आधिकारिक योजना पोर्टल",
    portalDesc: "आवेदन और आधार ई-केवाईसी कॉर्पोरेट कार्य मंत्रालय के आधिकारिक पोर्टल पर पूरा किया जाना चाहिए।",
    portalCta: "आधिकारिक MCA पोर्टल पर जाएं",
    items: [
      {
        q: "वैधानिक आयु सीमा क्या है और इसकी गणना कैसे की जाती है?",
        a: "आवेदन की अंतिम तिथि पर उम्मीदवारों की आयु 21 से 24 वर्ष के बीच होनी चाहिए। जन्म तिथि का प्रमाण कक्षा 10 की मार्कशीट या आधार ई-केवाईसी के माध्यम से सत्यापित किया जाता है।",
      },
      {
        q: "₹5,000 मासिक वजीफे का भुगतान कैसे किया जाता है?",
        a: "₹4,500 भारत सरकार द्वारा सीधे आपके आधार से जुड़े बैंक खाते में DBT के माध्यम से भेजे जाते हैं, जबकि ₹500 कंपनी द्वारा CSR फंड से दिए जाते हैं। इसके अलावा, शामिल होने पर ₹6,000 का एकमुश्त अनुदान मिलता है।",
      },
      {
        q: "क्या प्रमुख संस्थानों (IIT, IIM, IISc) के छात्र पात्र हैं?",
        a: "नहीं। यह योजना प्रीमियर संस्थानों के स्नातकों और उच्च डिग्री (MBA, CA, MBBS) धारकों या सरकारी कर्मचारियों के परिवार के सदस्यों को बाहर रखती है ताकि गैर-प्रीमियर छात्रों के लिए 100% अवसर सुरक्षित रहें।",
      },
      {
        q: "क्या कोई आवेदन या पंजीकरण शुल्क है?",
        a: "शून्य शुल्क। प्रधानमंत्री इंटर्नशिप योजना पूरी तरह से निशुल्क है। मंत्रालय या कंपनियां कभी कोई शुल्क नहीं लेती हैं।",
      },
    ],
  },
  discovery: {
    eyebrow: "सटीक मिलान इंजन",
    title: "अपने आस-पास सत्यापित अवसर खोजें",
    subtitle: "अपनी शिक्षा स्ट्रीम, मुख्य कौशल और पसंदीदा स्थान दर्ज करके वास्तविक कॉर्पोरेट अवसरों में अपना स्कोर जांचें।",
    browseAll: "सभी डेटाबेस अवसर ब्राउज़ करें",
    backToDiscovery: "खोज पर वापस जाएं",
    resultsSubtitle: "सक्रिय सत्यापित अवसरों में सटीक स्कोर गणना",
    filters: "फ़िल्टर",
  },
  footer: {
    mandate: "प्रधानमंत्री इंटर्नशिप योजना के लिए आधिकारिक खोज, सत्यापन और पूर्व-पात्रता इंजन।",
    findVacancies: "रिक्तियां खोजें",
    col1Title: "योजना स्ट्रीम",
    col2Title: "लाभ और अधिकार",
    col3Title: "आधिकारिक लिंक",
    copyright: "© 2026 प्रधानमंत्री इंटर्नशिप योजना खोज मंच। सर्वाधिकार सुरक्षित।",
    disclaimer: "युवा सशक्तिकरण के लिए भारत सरकार की वैधानिक CSR पहल।",
  },
}

const TE_COPY: LandingCopy = {
  ...EN_COPY,
  nav: {
    ...EN_COPY.nav,
    home: "హోమ్",
    about: "పథకం గురించి",
    opportunities: "అవకాశాలు",
    stories: "విజయగాథలు",
    faq: "ప్రశ్నలు",
    support: "సహాయం",
    myMatches: "నా మ్యాచ్‌లు",
    saved: "సేవ్ చేసినవి",
    signIn: "సైన్ ఇన్",
    signOut: "సైన్ అవుట్",
    explore: "అన్వేషించండి",
    findOpportunities: "అవకాశాలు కనుగొనండి",
  },
  hero: {
    ...EN_COPY.hero,
    trustTextPrefix: "భారత ప్రభుత్వం & టాప్ 500 సంస్థల మద్దతుతో ",
    trustTextBold: "1.25 కోట్ల+ అవకాశాలు",
    trustTextSuffix: "",
    headlineStart: "భారతీయ యువతకు ప్రముఖ పరిశ్రమలలో వాస్తవ కార్పొరేట్ అవకాశాలు, ",
    headlineEm: "ఖచ్చితమైన హామీ",
    headlineEnd: "",
    subtitle:
      "ప్రధానమంత్రి ఇంటర్న్‌షిప్ పథకం నెలకు ₹5,000 స్టైఫండ్ మరియు ₹6,000 ఒకేసారి గ్రాంట్‌తో 12 నెలల కార్పొరేట్ ఇంటర్న్‌షిప్‌లను అందిస్తుంది. ఎటువంటి దరఖాస్తు రుసుము లేకుండా నేరుగా DBT ద్వారా బదిలీ.",
    ctaPrimary: "అవకాశాలు కనుగొనండి",
    ctaSecondary: "అర్హతను తనిఖీ చేయండి",
  },
  stage: {
    ...EN_COPY.stage,
    badge: "ఇంటరాక్టివ్ యానిమేషన్ · 60 FPS SVG లైన్ ఆర్ట్",
    title: "గ్రామీణ కళాశాలల నుండి కార్పొరేట్ కేంద్రాలకు",
    solarCycle: "సమయ చక్రం:",
    defaultHint: "గాలి కోసం మౌస్ కదపండి · సంభాషించడానికి అభ్యర్థులపై క్లిక్ చేయండి",
  },
  discovery: {
    ...EN_COPY.discovery,
    eyebrow: "ఖచ్చితమైన మ్యాచింగ్",
    title: "మీకు సమీపంలో ఉన్న ధృవీకరించబడిన అవకాశాలను కనుగొనండి",
    browseAll: "అన్ని అవకాశాలను చూడండి",
    backToDiscovery: "తిరిగి వెళ్ళండి",
  },
}

const BN_COPY: LandingCopy = {
  ...EN_COPY,
  nav: {
    ...EN_COPY.nav,
    home: "হোম",
    about: "স্কিম সম্পর্কে",
    opportunities: "সুযোগ",
    stories: "গল্প",
    faq: "প্রশ্নোত্তর",
    support: "সহায়তা",
    myMatches: "আমার ম্যাচ",
    saved: "সংরক্ষিত",
    signIn: "সাইন ইন",
    signOut: "সাইন আউট",
    explore: "অন্বেষণ করুন",
    findOpportunities: "সুযোগ খুঁজুন",
  },
  hero: {
    ...EN_COPY.hero,
    trustTextPrefix: "ভারত সরকার ও শীর্ষ ৫০০ কর্পোরেট দ্বারা সমর্থিত ",
    trustTextBold: "১.২৫ কোটি+ সুযোগ",
    trustTextSuffix: "",
    headlineStart: "ভারতের তরুণদের জন্য শীর্ষ শিল্পে প্রকৃত কর্পোরেট সুযোগ, ",
    headlineEm: "নিশ্চিত",
    headlineEnd: "",
    subtitle:
      "প্রধানমন্ত্রী ইন্টার্নশিপ স্কিম প্রতি মাসে ₹৫,০০০ স্টাইপেন্ড এবং ₹৬,০০০ এককালীন অনুদান সহ ১২ মাসের কর্পোরেট ইন্টার্নশিপ প্রদান করে। কোনো আবেদন ফি ছাড়াই সরাসরি DBT ট্রান্সফার।",
    ctaPrimary: "সুযোগ খুঁজুন",
    ctaSecondary: "যোগ্যতা যাচাই করুন",
  },
  stage: {
    ...EN_COPY.stage,
    badge: "ইন্টারেক্টিভ যাত্রা · 60 FPS SVG লাইন আর্ট",
    title: "গ্রামীণ ক্যাম্পাস থেকে কর্পোরেট কেন্দ্রে",
    solarCycle: "সময় চক্র:",
    defaultHint: "বাতাসের জন্য মাউস নাড়ান · কথা বলতে প্রার্থীদের ক্লিক করুন",
  },
  discovery: {
    ...EN_COPY.discovery,
    eyebrow: "নির্ভুল ম্যাচিং",
    title: "আপনার কাছাকাছি যাচাইকৃত সুযোগ খুঁজুন",
    browseAll: "সমস্ত সুযোগ দেখুন",
    backToDiscovery: "ফিরে যান",
  },
}

const LANDING_DICTIONARIES: Record<string, LandingCopy> = {
  en: EN_COPY,
  hi: HI_COPY,
  te: TE_COPY,
  bn: BN_COPY,
}

/**
 * Returns fully localized landing copy for the requested locale.
 * For languages that use the bundled translations.json dictionary, merges core
 * localized navigation, hero titles, and CTAs seamlessly onto the baseline.
 */
export function getLandingCopy(locale: string): LandingCopy {
  if (LANDING_DICTIONARIES[locale]) {
    return LANDING_DICTIONARIES[locale]
  }

  const allBundled = initialTranslations as Record<string, any>
  const bundled = allBundled[locale]

  if (!bundled) {
    return EN_COPY
  }

  return {
    ...EN_COPY,
    nav: {
      ...EN_COPY.nav,
      home: bundled.nav?.home || EN_COPY.nav.home,
      about: bundled.nav?.about || EN_COPY.nav.about,
      opportunities: bundled.nav?.opportunities || EN_COPY.nav.opportunities,
      stories: bundled.nav?.success || EN_COPY.nav.stories,
      faq: bundled.nav?.faq || EN_COPY.nav.faq,
      support: bundled.nav?.support || EN_COPY.nav.support,
      signIn: bundled.nav?.studentLogin || EN_COPY.nav.signIn,
      adminPortal: bundled.nav?.adminPortal || EN_COPY.nav.adminPortal,
      findOpportunities: bundled.findInternships || EN_COPY.nav.findOpportunities,
    },
    hero: {
      ...EN_COPY.hero,
      headlineStart: `${bundled.title || EN_COPY.hero.headlineStart} — `,
      headlineEm: bundled.subtitle || EN_COPY.hero.headlineEm,
      headlineEnd: "",
      subtitle: bundled.description || EN_COPY.hero.subtitle,
      ctaPrimary: bundled.findInternships || EN_COPY.hero.ctaPrimary,
      ctaSecondary: bundled.learnMore || EN_COPY.hero.ctaSecondary,
    },
    discovery: {
      ...EN_COPY.discovery,
      title: bundled.topMatches || EN_COPY.discovery.title,
      browseAll: bundled.findInternships || EN_COPY.discovery.browseAll,
    },
  }
}
