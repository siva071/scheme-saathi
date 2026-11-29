// Scheme Saathi — grievance storage (localStorage only, no server, no keys).
// A grievance is: which scheme, the complaint text, date, status.
// Saved locally in the browser so the demo works with zero backend.
const GRIEVANCE_KEY = "scheme-saathi-grievances-v1";

function loadGrievances() {
  try {
    const raw = window.localStorage.getItem(GRIEVANCE_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch (e) {
    return [];
  }
}

function saveGrievances(list) {
  try {
    window.localStorage.setItem(GRIEVANCE_KEY, JSON.stringify(list));
  } catch (e) {
    // Storage full or unavailable — the list still shows in memory.
  }
}

function addGrievance(g) {
  const list = loadGrievances();
  const item = {
    id: "G-" + Date.now().toString(36).toUpperCase(),
    date: new Date().toISOString().slice(0, 10),
    status: g.status || "పెండింగ్‌లో ఉంది",
    schemeId: g.schemeId || "other",
    scheme: g.scheme || "ఇతర పథకం",
    text: g.text || "",
  };
  list.unshift(item);
  saveGrievances(list);
  return item;
}

function deleteGrievance(id) {
  saveGrievances(loadGrievances().filter((g) => g.id !== id));
}
