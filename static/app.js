const $ = (id) => document.getElementById(id);
const PRIO = { low: "Basse", medium: "Moyenne", high: "Haute" };
const ORDER = ["low", "medium", "high"];
const CIRC = 2 * Math.PI * 52;

let tasks = [];
let filter = "all";

/* ---------- Utilitaires ---------- */
async function api(path, options = {}) {
  const res = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (res.status === 204) return null;
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Erreur serveur");
  return data;
}

let toastTimer;
function toast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2400);
}

function ago(iso) {
  const s = Math.max(0, (Date.now() - new Date(iso)) / 1000);
  if (s < 60) return "à l'instant";
  if (s < 3600) return `il y a ${Math.floor(s / 60)} min`;
  if (s < 86400) return `il y a ${Math.floor(s / 3600)} h`;
  return `il y a ${Math.floor(s / 86400)} j`;
}

/* ---------- Rendu ---------- */
function render() {
  const done = tasks.filter((t) => t.done).length;
  const total = tasks.length;
  const pct = total ? Math.round((done / total) * 100) : 0;

  $("s-total").textContent = total;
  $("s-done").textContent = done;
  $("s-todo").textContent = total - done;
  $("pct").textContent = pct + "%";
  $("ring").style.strokeDashoffset = CIRC * (1 - pct / 100);

  const visible = tasks
    .filter((t) => (filter === "active" ? !t.done : filter === "done" ? t.done : true))
    .sort(
      (a, b) =>
        a.done - b.done ||
        ORDER.indexOf(b.priority) - ORDER.indexOf(a.priority) ||
        b.id - a.id
    );

  const list = $("list");
  list.replaceChildren();
  visible.forEach((t) => list.appendChild(row(t)));
  $("empty").hidden = visible.length > 0;
}

function row(t) {
  const li = document.createElement("li");
  li.className = "item" + (t.done ? " done" : "");

  const check = document.createElement("button");
  check.className = "check";
  check.setAttribute("aria-label", "Terminer");
  check.innerHTML =
    '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  check.onclick = () => update(t.id, { done: !t.done });

  const body = document.createElement("div");
  body.className = "body";
  const title = document.createElement("div");
  title.className = "title";
  title.textContent = t.title;
  title.title = "Double-clic pour modifier";
  title.ondblclick = () => edit(t);
  const meta = document.createElement("div");
  meta.className = "meta";
  meta.textContent = ago(t.created_at);
  body.append(title, meta);

  const chip = document.createElement("button");
  chip.className = "chip " + t.priority;
  chip.textContent = PRIO[t.priority];
  chip.title = "Cliquer pour changer la priorité";
  chip.onclick = () =>
    update(t.id, { priority: ORDER[(ORDER.indexOf(t.priority) + 1) % 3] });

  const del = document.createElement("button");
  del.className = "del";
  del.setAttribute("aria-label", "Supprimer");
  del.innerHTML =
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg>';
  del.onclick = () => {
    li.classList.add("leaving");
    setTimeout(() => remove(t.id), 220);
  };

  li.append(check, body, chip, del);
  return li;
}

function edit(t) {
  const next = prompt("Modifier la tâche :", t.title);
  if (next !== null && next.trim() && next.trim() !== t.title) {
    update(t.id, { title: next.trim() });
  }
}

/* ---------- Actions ---------- */
async function load() {
  tasks = await api("/api/tasks");
  render();
}

async function update(id, patch) {
  try {
    const updated = await api(`/api/tasks/${id}`, {
      method: "PUT",
      body: JSON.stringify(patch),
    });
    tasks = tasks.map((t) => (t.id === id ? updated : t));
    render();
    if (patch.done === true) toast("Bravo, tâche terminée ✨");
  } catch (e) {
    toast(e.message);
  }
}

async function remove(id) {
  try {
    await api(`/api/tasks/${id}`, { method: "DELETE" });
    tasks = tasks.filter((t) => t.id !== id);
    render();
    toast("Tâche supprimée");
  } catch (e) {
    toast(e.message);
    render();
  }
}

$("form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const title = $("title").value.trim();
  if (!title) return;
  try {
    const created = await api("/api/tasks", {
      method: "POST",
      body: JSON.stringify({ title, priority: $("priority").value }),
    });
    tasks.push(created);
    $("title").value = "";
    render();
    toast("Tâche ajoutée");
  } catch (err) {
    toast(err.message);
  }
});

$("tabs").addEventListener("click", (e) => {
  const b = e.target.closest(".tab");
  if (!b) return;
  filter = b.dataset.filter;
  document.querySelectorAll(".tab").forEach((x) => x.classList.toggle("active", x === b));
  render();
});

/* ---------- Thème ---------- */
const saved = (() => {
  try { return localStorage.getItem("theme"); } catch { return null; }
})();
const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
document.documentElement.dataset.theme = saved || (prefersDark ? "dark" : "light");
$("theme").onclick = () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem("theme", next); } catch {}
};

/* ---------- Statut / version ---------- */
async function status() {
  try {
    const [h, i] = await Promise.all([api("/health"), api("/api/info")]);
    $("dot").className = "dot " + (h.status === "ok" ? "ok" : "ko");
    $("status").textContent = h.status === "ok" ? "API en ligne" : "API indisponible";
    $("version").textContent = i.version === "dev" ? "dev" : "Build #" + i.version;
  } catch {
    $("dot").className = "dot ko";
    $("status").textContent = "Hors ligne";
  }
}

$("today").textContent = new Date().toLocaleDateString("fr-FR", {
  weekday: "long",
  day: "numeric",
  month: "long",
});
load();
status();
setInterval(status, 15000);
setInterval(render, 60000);
