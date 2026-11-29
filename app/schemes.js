// Scheme Saathi — verified AP scheme facts only.
// Amounts verified from official AP sources (Nov 2026). Never promise
// money for a scheme that has NOT launched — say so clearly instead.
const SCHEMES = [
  {
    id: "talliki-vandanam",
    name: "Talliki Vandanam",
    nameTe: "తల్లికి వందనం",
    amount: "₹15,000",
    amountTe: "ప్రతి బిడ్డకు సంవత్సరానికి ₹15,000",
    who: "బడికి వెళ్లే పిల్లలు",
    whoTe: "బడికి వెళ్లే పిల్లలు",
    keywords: ["talliki", "vandanam", "తల్లికి", "వందనం", "child", "children", "school", "బిడ్డ", "పిల్లలు", "బడి"],
    questions: [
      { key: "children", ask: "Mee pillalu school ki velthunnara?", askTe: "మీ పిల్లలు బడికి వెళ్తున్నారా?", yesEligible: true },
      { key: "count", ask: "Enni mandi pillalu school ki velthunnaru?", askTe: "ఎంత మంది పిల్లలు బడికి వెళ్తున్నారు?", hintTe: "(సంఖ్య చెప్పండి — ఒకటి, రెండు, మూడు…)", yesEligible: true },
    ],
    documents: ["Aadhaar card", "School admission proof", "Bank account details"],
    documentsTe: ["ఆధార్ కార్డు", "పాఠశాల ప్రవేశ ధ్రువీకరణ పత్రం", "బ్యాంకు ఖాతా వివరాలు"],
    applyTe: "దరఖాస్తు చేయడానికి మీ దగ్గరలోని మీసేవా కేంద్రానికి వెళ్లండి లేదా ఆంధ్రప్రదేశ్ ప్రభుత్వ అధికారిక వెబ్‌సైట్‌లో చూడండి.",
  },
  {
    id: "annadata-sukhibhava",
    name: "Annadata Sukhibhava",
    nameTe: "అన్నదాత సుఖీభవ",
    amount: "₹20,000",
    amountTe: "సంవత్సరానికి ₹20,000 (₹14,000 రాష్ట్రం + ₹6,000 పీఎం-కిసాన్)",
    who: "రైతులు",
    whoTe: "రైతులు",
    keywords: ["annadata", "sukhibhava", "అన్నదాత", "సుఖీభవ", "farmer", "rythu", "రైతు", "pm-kisan", "pm kisan"],
    questions: [
      { key: "farmer", ask: "Meeru rythuvara?", askTe: "మీరు రైతువా?", yesEligible: true },
      { key: "land", ask: "Mee peru meeda vyavasaya bhoomi unda?", askTe: "మీ పేరు మీద వ్యవసాయ భూమి ఉందా?", yesEligible: true },
    ],
    documents: ["Aadhaar card", "Land records (Pattadar passbook)", "Bank account details"],
    documentsTe: ["ఆధార్ కార్డు", "భూమి పత్రాలు (పట్టాదారు పాస్‌బుక్)", "బ్యాంకు ఖాతా వివరాలు"],
    applyTe: "దరఖాస్తు చేయడానికి మీ దగ్గరలోని మీసేవా కేంద్రానికి వెళ్లండి లేదా ఆంధ్రప్రదేశ్ ప్రభుత్వ అధికారిక వెబ్‌సైట్‌లో చూడండి.",
  },
  {
    id: "ntr-bharosa",
    name: "NTR Bharosa pension",
    nameTe: "ఎన్‌టీఆర్ భరోసా పింఛను",
    amount: "₹4,000; ₹6,000; ₹10,000",
    amountTe: "నెలకు ₹4,000; వికలాంగులకు ₹6,000; పూర్తి వికలాంగులకు ₹10,000",
    who: "వృద్ధులు, వితంతువులు, దివ్యాంగులు",
    whoTe: "వృద్ధులు, వితంతువులు, వికలాంగులు",
    keywords: ["bharosa", "భరోసా", "pension", "పెన్షన్", "ntr", "widow", "వితంతు", "disabled", "వికలాంగ"],
    questions: [
      { key: "age", ask: "Mee vayasu 60 samvatsaralu paiga unda?", askTe: "మీ వయసు 60 సంవత్సరాలు పైగా ఉందా?", yesEligible: true },
    ],
    documents: ["Aadhaar card", "Age proof", "Bank account details"],
    documentsTe: ["ఆధార్ కార్డు", "వయసు ధ్రువీకరణ పత్రం", "బ్యాంకు ఖాతా వివరాలు"],
    applyTe: "దరఖాస్తు చేయడానికి మీ దగ్గరలోని మీసేవా కేంద్రానికి వెళ్లండి లేదా ఆంధ్రప్రదేశ్ ప్రభుత్వ అధికారిక వెబ్‌సైట్‌లో చూడండి.",
  },
  {
    id: "deepam",
    name: "Deepam 2.0",
    nameTe: "దీపం 2.0",
    amount: "సంవత్సరానికి 3",
    amountTe: "సంవత్సరానికి 3 ఉచిత గ్యాస్ సిలిండర్లు",
    who: "వంటగ్యాస్ అనుసంధానం ఉన్నవారు",
    whoTe: "గ్యాస్ కనెక్షన్ ఉన్నవారు",
    keywords: ["deepam", "దీపం", "gas", "గ్యాస్", "lpg", "cylinder", "సిలిండర్"],
    questions: [
      { key: "lpg", ask: "Mee peru meeda LPG gas connection unda?", askTe: "మీ పేరు మీద వంటగ్యాస్ అనుసంధానం ఉందా?", hintTe: "(అవును లేదా కాదు అని చెప్పండి)", yesEligible: true },
    ],
    documents: ["Aadhaar card", "LPG connection details", "Bank account details"],
    documentsTe: ["ఆధార్ కార్డు", "వంటగ్యాస్ అనుసంధానం వివరాలు", "బ్యాంకు ఖాతా వివరాలు"],
    applyTe: "దరఖాస్తు చేయడానికి మీ వంటగ్యాస్ పంపిణీ కేంద్రాన్ని సంప్రదించండి లేదా ఆంధ్రప్రదేశ్ ప్రభుత్వ అధికారిక వెబ్‌సైట్‌లో చూడండి.",
  },
  {
    id: "stree-shakti",
    name: "Stree Shakti",
    nameTe: "స్త్రీ శక్తి",
    amount: "Free bus travel for women",
    amountTe: "మహిళలకు ఉచిత బస్సు ప్రయాణం",
    who: "ఆంధ్రప్రదేశ్‌లోని మహిళలు",
    whoTe: "ఆంధ్రప్రదేశ్‌లోని మహిళలు",
    keywords: ["stree", "shakti", "స్త్రీ", "శక్తి", "bus", "బస్సు", "women", "mahila", "మహిళ"],
    questions: [],
    documents: ["Aadhaar card"],
    documentsTe: ["ఆధార్ కార్డు"],
    applyTe: "బస్సులో ఆధార్ కార్డు చూపిస్తే చాలు — ఉచితంగా ప్రయాణించవచ్చు.",
  },
];

// Schemes that are NOT launched. The app must warn, never promise money.
const NOT_LAUNCHED = [
  {
    id: "aadabidda-nidhi",
    name: "Aadabidda Nidhi",
    nameTe: "ఆడబిడ్డ నిధి",
    keywords: ["aadabidda", "ఆడబిడ్డ", "nidhi", "నిధి"],
    warningTe: "ఆడబిడ్డ నిధి పథకం ఇంకా ప్రారంభం కాలేదు. ఎవరైనా డబ్బులు ఇస్తామని చెబితే, అది మోసం — నమ్మకండి.",
  },
  {
    id: "unemployment-allowance",
    name: "Unemployment allowance (Nirudhyoga Bruthi)",
    nameTe: "నిరుద్యోగ భృతి",
    keywords: ["unemployment", "నిరుద్యోగ", "bruthi", "భృతి", "3000", "₹3,000"],
    warningTe: "₹3,000 నెలవారీ నిరుద్యోగ భృతి పథకం ఇంకా ప్రారంభం కాలేదు. ఎవరైనా డబ్బులు ఇస్తామని చెబితే, అది మోసం — నమ్మకండి.",
  },
];

function findScheme(text) {
  const t = (text || "").toLowerCase();
  for (const s of NOT_LAUNCHED) {
    if (s.keywords.some((k) => t.includes(k.toLowerCase()))) return { type: "not-launched", scheme: s };
  }
  for (const s of SCHEMES) {
    if (s.keywords.some((k) => t.includes(k.toLowerCase()))) return { type: "scheme", scheme: s };
  }
  return null;
}
