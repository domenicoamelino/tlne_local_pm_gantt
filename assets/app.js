(() => {
  "use strict";
  const DEP_KEY = "tlne-gantt-dependencies-v1",
    MILESTONE_KEY = "tlne-gantt-milestones-v1",
    KEY = "flowline-gantt-v1",
    NAME_KEY = "tlne-gantt-project-name-v1",
    DAY = 86400000,
    PALETTE = [
      "#76DDAD",
      "#81B8F3",
      "#D7A2E8",
      "#E8B38E",
      "#E7A1B7",
      "#D4D88C",
      "#8BD3CF",
      "#A8AFC3",
    ];
  const $ = (id) => document.getElementById(id);
  const parse = (s) => new Date(s + "T12:00:00").getTime();
  const date = (t) => {
    const d = new Date(t);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  const add = (d, n) => date(parse(d) + n * DAY);
  const span = (a, b) => Math.round((parse(b) - parse(a)) / DAY) + 1;
  const nice = (d) =>
    new Date(parse(d)).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  const esc = (s) =>
    String(s ?? "").replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
    );
  let serial = 1000;
  const newId = () => `t_${Date.now().toString(36)}_${(serial++).toString(36)}`;
  const base = date(Date.now());
  // Undo functionality
  let undoHistory = [];
  const MAX_UNDO_HISTORY = 20;
  
  // Helper to capture a snapshot of the current state
  function captureSnapshot() {
    return {
      tasks: JSON.parse(JSON.stringify(tasks)),
      dependencies: JSON.parse(JSON.stringify(dependencies)),
      milestones: JSON.parse(JSON.stringify(milestones)),
      projectName: projectName,
      viewStart: viewStart,
      viewDays: viewDays,
      zoomMode: zoomMode,
      DAYWIDTH: DAYWIDTH
    };
  }

  // Helper to restore a snapshot  
  function restoreSnapshot(snapshot) {
    tasks = JSON.parse(JSON.stringify(snapshot.tasks));
    dependencies = JSON.parse(JSON.stringify(snapshot.dependencies));
    milestones = JSON.parse(JSON.stringify(snapshot.milestones));
    projectName = snapshot.projectName;
    viewStart = snapshot.viewStart;
    viewDays = snapshot.viewDays;
    zoomMode = snapshot.zoomMode;
    DAYWIDTH = snapshot.DAYWIDTH;
    
    $("projectName").value = projectName;
    render();
  }

  // Add to undo history
  function addToUndoHistory() {
    const snapshot = captureSnapshot();
    undoHistory.push(snapshot);
    
    // Keep only the last MAX_UNDO_HISTORY items
    if (undoHistory.length > MAX_UNDO_HISTORY) {
      undoHistory.shift();
    }
    
    // Enable/disable undo button based on history
    $("undoBtn").disabled = undoHistory.length === 0;
  }

  // Perform undo operation
  function undo() {
    if (undoHistory.length === 0) return;
    
    const previousState = undoHistory.pop();
    restoreSnapshot(previousState);
    
    // Disable the button if no more history
    $("undoBtn").disabled = undoHistory.length === 0;
  }

  // Clear undo history
  function clearUndoHistory() {
    undoHistory = [];
    $("undoBtn").disabled = true;
  }
  
  function seed() {
    let b = add(base, -7);
    return [
      {
        id: "p1",
        name: "Discovery & planning",
        description: "Align stakeholders, review requirements and approve the plan.",
        start: b,
        duration: 12,
        progress: 75,
        color: PALETTE[0],
        parent: null,
        expanded: true,
      },
      {
        id: "a1",
        name: "Stakeholder interviews",
        description: "Interview project stakeholders and document their key requirements.",
        start: b,
        duration: 5,
        progress: 100,
        color: PALETTE[0],
        parent: "p1",
      },
      {
        id: "a2",
        name: "Requirements workshop",
        description: "Collect user stories, scope and acceptance criteria.",
        start: add(b, 4),
        duration: 6,
        progress: 70,
        color: PALETTE[0],
        parent: "p1",
      },
      {
        id: "a3",
        name: "Scope approval",
        description: "Agree on scope and success metrics.",
        start: add(b, 10),
        duration: 2,
        progress: 0,
        color: PALETTE[0],
        parent: "p1",
      },
      {
        id: "p2",
        name: "Product & engineering",
        description: "Design and build the first release.",
        start: add(b, 8),
        duration: 23,
        progress: 35,
        color: PALETTE[1],
        parent: null,
        expanded: true,
      },
      {
        id: "b1",
        name: "UX & visual design",
        description: "Create wireframes and a polished design system.",
        start: add(b, 8),
        duration: 9,
        progress: 80,
        color: PALETTE[4],
        parent: "p2",
      },
      {
        id: "b2",
        name: "Backend services",
        description: "Develop services, authentication, APIs and data layer.",
        start: add(b, 12),
        duration: 14,
        progress: 40,
        color: PALETTE[1],
        parent: "p2",
      },
      {
        id: "b3",
        name: "Frontend implementation",
        description: "Implement the responsive user interface.",
        start: add(b, 16),
        duration: 15,
        progress: 20,
        color: PALETTE[2],
        parent: "p2",
      },
      {
        id: "p3",
        name: "Validation & launch",
        description: "Test the solution and prepare for deployment.",
        start: add(b, 27),
        duration: 14,
        progress: 10,
        color: PALETTE[3],
        parent: null,
        expanded: false,
      },
      {
        id: "c1",
        name: "Quality assurance",
        description: "Functional testing, bug triage and regression passes.",
        start: add(b, 27),
        duration: 9,
        progress: 10,
        color: PALETTE[3],
        parent: "p3",
      },
      {
        id: "c2",
        name: "Release readiness",
        description: "Security check, docs, release notes and go-live.",
        start: add(b, 36),
        duration: 5,
        progress: 0,
        color: PALETTE[3],
        parent: "p3",
      },
    ];
  }
  let tasks;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    tasks = Array.isArray(raw) && raw.length ? validate(raw) : seed();
  } catch {
    tasks = seed();
  }
  let nameColumnWidthSetting = localStorage.getItem('tlne-gantt-name-width');
  if (!nameColumnWidthSetting) {
    nameColumnWidthSetting = window.matchMedia("(max-width:750px)").matches ? 220 : 300;
  } else {
    nameColumnWidthSetting = parseInt(nameColumnWidthSetting);
  }
  let dependencies = [];
  try {
    dependencies = JSON.parse(localStorage.getItem(DEP_KEY) || "[]");
    if (!Array.isArray(dependencies)) dependencies = [];
  } catch {
    dependencies = [];
  }
  dependencies = validateDependencies(dependencies, tasks);
  let milestones = [];
  try {
    const rawMilestones = JSON.parse(localStorage.getItem(MILESTONE_KEY) || "[]");
    milestones = validateMilestones(rawMilestones);
  } catch {
    milestones = [];
  }
  let projectName = localStorage.getItem(NAME_KEY) || "My project";
  $("projectName").value = projectName;
  let viewStart = add(base, -14),
    DAYWIDTH = 34,
    zoomMode = "days",
    viewDays = 63,
    editing = null,
    mode = "edit",
    currentColor = PALETTE[0],
    down = null,
    clickTimer = null,
    linkState = { active: false, timer: null, from: null, point: null },
    suppressSummaryClick = false,
    editingMilestone = null;
  function validate(items) {
    const ids = new Set();
    const out = [];
    for (const x of items) {
      if (!x || typeof x !== "object") continue;
      let id = typeof x.id === "string" && x.id && !ids.has(x.id) ? x.id : newId();
      ids.add(id);
      out.push({
        id,
        name: String(x.name || "Untitled task").slice(0, 100),
        description: String(x.description || ""),
        start: /^\d{4}-\d{2}-\d{2}$/.test(x.start) && !isNaN(parse(x.start)) ? x.start : base,
        duration: Math.min(3650, Math.max(1, Number(x.duration) || 1)),
        progress: Math.min(100, Math.max(0, Number(x.progress) || 0)),
        color: /^#[\da-fA-F]{6}$/.test(x.color) ? x.color : PALETTE[0],
        parent: typeof x.parent === "string" ? x.parent : null,
        expanded: x.expanded !== false,
      });
    }
    for (const x of out) {
      if (
        x.parent === x.id ||
        !ids.has(x.parent) ||
        out.find((p) => p.id === x.parent)?.parent !== null
      )
        x.parent = null;
    }
    return out;
  }
  function validateMilestones(items) {
    if (!Array.isArray(items)) return [];
    const ids = new Set(),
      out = [];
    for (const x of items) {
      if (!x || typeof x !== "object") continue;
      const id = typeof x.id === "string" && x.id && !ids.has(x.id) ? x.id : newId();
      ids.add(id);
      const validDate =
        typeof x.date === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(x.date) &&
        !isNaN(parse(x.date)) &&
        date(parse(x.date)) === x.date;
      out.push({
        id,
        title:
          String(x.title || "Milestone")
            .trim()
            .slice(0, 100) || "Milestone",
        date: validDate ? x.date : base,
        description: String(x.description || "").slice(0, 4000),
        color: /^#[\da-fA-F]{6}$/.test(x.color) ? x.color : "#f3a66e",
        thickness: Math.max(1, Math.min(10, Math.round(Number(x.thickness) || 2))),
        vertical: x.vertical === "bottom" ? "bottom" : "top",
        side: x.side === "left" ? "left" : "right",
      });
    }
    return out;
  }
  function save() {
    try {
      localStorage.setItem(DEP_KEY, JSON.stringify(dependencies));
      localStorage.setItem(KEY, JSON.stringify(tasks));
      localStorage.setItem(MILESTONE_KEY, JSON.stringify(milestones));
      localStorage.setItem(NAME_KEY, projectName);
    } catch {
      toast("Local storage unavailable — export JSON to keep your work");
    }
  }

  // Helper to capture a snapshot of the current state
  function captureSnapshot() {
    return {
      tasks: JSON.parse(JSON.stringify(tasks)),
      dependencies: JSON.parse(JSON.stringify(dependencies)),
      milestones: JSON.parse(JSON.stringify(milestones)),
      projectName: projectName,
      viewStart: viewStart,
      viewDays: viewDays,
      zoomMode: zoomMode,
      DAYWIDTH: DAYWIDTH
    };
  }

  // Helper to restore a snapshot
  function restoreSnapshot(snapshot) {
    tasks = JSON.parse(JSON.stringify(snapshot.tasks));
    dependencies = JSON.parse(JSON.stringify(snapshot.dependencies));
    milestones = JSON.parse(JSON.stringify(snapshot.milestones));
    projectName = snapshot.projectName;
    viewStart = snapshot.viewStart;
    viewDays = snapshot.viewDays;
    zoomMode = snapshot.zoomMode;
    DAYWIDTH = snapshot.DAYWIDTH;
    
    $("projectName").value = projectName;
    render();
  }

  // Add to undo history
  function addToUndoHistory() {
    const snapshot = captureSnapshot();
    undoHistory.push(snapshot);
    
    // Keep only the last MAX_UNDO_HISTORY items
    if (undoHistory.length > MAX_UNDO_HISTORY) {
      undoHistory.shift();
    }
    
    // Enable/disable undo button based on history
    $("undoBtn").disabled = undoHistory.length === 0;
  }

  // Perform undo operation
  function undo() {
    if (undoHistory.length === 0) return;
    
    const previousState = undoHistory.pop();
    restoreSnapshot(previousState);
    
    // Disable the button if no more history
    $("undoBtn").disabled = undoHistory.length === 0;
  }

  // Clear undo history
  function clearUndoHistory() {
    undoHistory = [];
    $("undoBtn").disabled = true;
  }
  function find(id) {
    return tasks.find((t) => t.id === id);
  }
  function children(id) {
    return tasks.filter((t) => t.parent === id);
  }
  function isParent(t) {
    return !t.parent;
  }
  function dates(t) {
    const kids = children(t.id);
    if (isParent(t) && kids.length) {
      const start = kids.reduce((m, x) => (x.start < m ? x.start : m), kids[0].start);
      const end = kids.reduce(
        (m, x) => (add(x.start, x.duration - 1) > m ? add(x.start, x.duration - 1) : m),
        add(kids[0].start, kids[0].duration - 1),
      );
      const sum = kids.reduce((acc, x) => acc + x.duration * x.progress, 0),
        total = kids.reduce((acc, x) => acc + x.duration, 0);
      return { start, duration: span(start, end), progress: Math.round(sum / total) };
    }
    return { start: t.start, duration: t.duration, progress: t.progress };
  }
  function rows() {
    let arr = [];
    for (const t of tasks.filter((t) => !t.parent)) {
      arr.push({ t, depth: 0 });
      if (t.expanded) for (const c of children(t.id)) arr.push({ t: c, depth: 1 });
    }
    return arr;
  }
  function viewBounds() {
    const visible = rows().map(({ t }) => dates(t));
    let min = visible.reduce((v, x) => (x.start < v ? x.start : v), base);
    let max = visible.reduce(
      (v, x) => (add(x.start, x.duration - 1) > v ? add(x.start, x.duration - 1) : v),
      base,
    );
    return { min, max };
  }
  function allBounds() {
    const list = [
      ...tasks.map((t) => dates(t)),
      ...milestones.map((m) => ({ start: m.date, duration: 1 })),
    ];
    if (!list.length) return { min: add(base, -7), max: add(base, 28) };
    return {
      min: list.reduce((v, x) => (x.start < v ? x.start : v), list[0].start),
      max: list.reduce(
        (v, x) => (add(x.start, x.duration - 1) > v ? add(x.start, x.duration - 1) : v),
        add(list[0].start, list[0].duration - 1),
      ),
    };
  }
  function nameColumnWidth() {
    return Math.min(600, Math.max(160, nameColumnWidthSetting));
  }
  function fitTimeline() {
    const bounds = allBounds(),
      total = Math.max(1, span(bounds.min, bounds.max)),
      padding = Math.max(3, Math.ceil(total * 0.035));
    viewStart = add(bounds.min, -padding);
    viewDays = total + padding * 2;
    const nameWidth = nameColumnWidth();
    const available = Math.max(320, $("scroller").clientWidth - nameWidth - 10);
    DAYWIDTH = Math.max(0.08, available / viewDays);
    zoomMode = "fit";
    $("zoom").value = "fit";
    render();
    $("scroller").scrollLeft = 0;
  }
  function setScale(mode, keepCenter = false) {
    const settings = { days: [63, 34], weeks: [168, 12], months: [540, 4], years: [1826, 1.6] };
    if (mode === "fit") {
      fitTimeline();
      return;
    }
    if (!settings[mode]) return;
    const center = add(viewStart, Math.round(viewDays / 2));
    zoomMode = mode;
    [viewDays, DAYWIDTH] = settings[mode];
    if (keepCenter) viewStart = add(center, -Math.round(viewDays / 2));
    else viewStart = add(base, -Math.round(viewDays * 0.2));
    $("zoom").value = mode;
    render();
    $("scroller").scrollLeft = 0;
  }
  function timelineHeaders() {
    const ends = add(viewStart, viewDays),
      units = [];
    const bucket = (d, kind) => {
      const x = new Date(parse(d));
      if (kind === "years") return x.getFullYear();
      if (kind === "months") return x.getFullYear() * 12 + x.getMonth();
      if (kind === "weeks") return Math.floor((parse(d) - parse("1970-01-05")) / (7 * DAY));
      return Math.floor((parse(d) - parse(viewStart)) / (7 * DAY));
    };
    let kind = zoomMode;
    if (kind === "fit")
      kind =
        DAYWIDTH >= 13 ? "days" : DAYWIDTH >= 4 ? "weeks" : DAYWIDTH >= 0.8 ? "months" : "years";
    const label = (d) => {
      const x = new Date(parse(d));
      if (kind === "years") return String(x.getFullYear());
      if (kind === "months")
        return x.toLocaleDateString("en-GB", { month: "short", year: "numeric" });
      if (kind === "weeks")
        return (
          "W" +
          String(isoWeek(x)).padStart(2, "0") +
          " · " +
          x.toLocaleDateString("en-GB", { month: "short", year: "numeric" })
        );
      return nice(d);
    };
    let i = 0;
    while (i < viewDays) {
      let start = i;
      const b = bucket(add(viewStart, i), kind);
      i++;
      while (i < viewDays && bucket(add(viewStart, i), kind) === b) i++;
      const d = add(viewStart, start),
        cellWidth = (i - start) * DAYWIDTH;
      units.push(
        `<div class="weekcell" style="width:${cellWidth}px" title="${nice(d)} – ${nice(add(viewStart, i - 1))}"><span>${label(d)}</span>${cellWidth > 140 ? `<small>${nice(add(viewStart, i - 1))}</small>` : ""}</div>`,
      );
    }
    return units.join("");
  }
  function isoWeek(date) {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
    const start = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil(((d - start) / 86400000 + 1) / 7);
  }
  function render() {
    const all = tasks.filter((t) => t.parent),
      parents = tasks.filter((t) => !t.parent);
    $("streamsCount").textContent = parents.length;
    $("tasksCount").textContent = all.length;
    $("progressCount").textContent =
      (all.length ? Math.round(all.reduce((s, t) => s + t.progress, 0) / all.length) : 0) + "%";
    const nameWidth = nameColumnWidth();
    // Cover the viewport with complete date columns at every zoom level.
    if (zoomMode !== "fit")
      viewDays = Math.max(
        viewDays,
        Math.ceil(Math.max(0, $("scroller").clientWidth - nameWidth) / DAYWIDTH),
      );
    const DAYS = viewDays,
      width = DAYS * DAYWIDTH;
    $("chart").style.setProperty("--name-width", nameWidth + "px");
    $("chart").style.setProperty("--chart-width", nameWidth + width + "px");
    $("rangeText").textContent = `${nice(viewStart)} — ${nice(add(viewStart, DAYS - 1))}`;
    let h = `<div class="chartheader"><div class="nameheader">Workstreams / tasks<div class="resize-handle"></div></div><div class="timelabels" style="width:${width}px">`;
    h += timelineHeaders();
    h += "</div></div>";
    const todayOffset = Math.round((parse(base) - parse(viewStart)) / DAY);
    for (const { t, depth } of rows()) {
      const d = dates(t);
      const left = Math.round((parse(d.start) - parse(viewStart)) / DAY) * DAYWIDTH;
      const w = d.duration * DAYWIDTH;
      const parent = isParent(t),
        hasKids = children(t.id).length;
      h += `<div class="chartrow ${parent ? "parent" : ""}" data-row-id="${esc(t.id)}"><div class="taskname" style="padding-left:${12 + depth * 19}px"><button class="expand ${parent ? "" : "empty"}" data-action="toggle" data-id="${esc(t.id)}" title="Expand / collapse">${t.expanded ? "▾" : "▸"}</button>${!parent ? `<span class="reorder-grip" draggable="true" data-reorder-id="${esc(t.id)}" title="Drag to reorder within this workstream" aria-label="Drag to reorder ${esc(t.name)}">⠿</span>` : ""}<span class="name" data-action="rename" data-id="${esc(t.id)}" title="Double-click to rename">${esc(t.name)}</span><div class="line-actions"><button class="mini-icon" data-action="${parent ? "addchild" : "edit"}" data-id="${esc(t.id)}" title="${parent ? "Add subtask" : "Edit task"}">${parent ? "＋" : "✎"}</button><button class="mini-icon" data-action="edit" data-id="${esc(t.id)}" title="Details">⋯</button></div></div><div class="timeline" style="width:${width}px;--day-width:${DAYWIDTH}px">`;
      if (todayOffset >= 0 && todayOffset < DAYS)
        h += `<div class="todayline" style="left:${todayOffset * DAYWIDTH}px"></div>`;
      if (left + w >= 0 && left <= width) {
        h += `<div class="gbar ${parent ? "parentbar" : ""}" data-id="${esc(t.id)}" style="left:${left}px;width:${Math.max(w, 12)}px;background:${t.color}" role="button" tabindex="0" aria-label="Edit ${esc(t.name)}"><div class="fill" style="width:${d.progress}%"></div><div class="bartext">${esc(t.name)}${w > 155 ? ` · ${d.progress}%` : ""}</div>${parent ? "" : `<span class="handle left" data-edge="left"></span><span class="handle right" data-edge="right"></span>`}</div>`;
      }
      h += "</div></div>";
    }
    h += '<div class="milestone-layer" style="left:' + nameWidth + "px;width:" + width + 'px">';
    for (const m of milestones) {
      const offset = Math.round((parse(m.date) - parse(viewStart)) / DAY);
      if (offset >= 0 && offset < DAYS)
        h += `<button type="button" class="milestone-line" data-milestone-id="${esc(m.id)}" aria-label="Edit milestone: ${esc(m.title)}" title="${esc(m.description || m.title)}" style="left:${offset * DAYWIDTH}px;border-left-width:${m.thickness}px;border-left-color:${m.color}"><span class="milestone-title ${m.vertical} ${m.side}" style="border-color:${m.color}">${esc(m.title)}</span></button>`;
    }
    h += "</div>";
    if (!tasks.length)
      h +=
        '<div class="empty-board">Your timeline is empty. Create a workstream or task to get started.</div>';
    $("chart").innerHTML = h;
    save();
    requestAnimationFrame(drawDependencies);
  }
  function toast(msg) {
    const t = $("toast") || document.createElement("div");
    t.id = "toast";
    t.className = "toast";
    t.textContent = msg;
    if (!t.parentNode) document.body.appendChild(t);
    t.style.display = "block";
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => (t.style.display = "none"), 2400);
  }
  function edit(id, focusDates = false) {
    const t = find(id);
    if (!t) return;
    editing = id;
    mode = "edit";
    const d = dates(t);
    $("dialogTitle").textContent = isParent(t) ? "Edit workstream" : "Edit task";
    $("dialogSub").textContent =
      isParent(t) && children(id).length
        ? "Timeline and progress are calculated from subtasks."
        : "Update task description, schedule, progress and color.";
    $("fName").value = t.name;
    $("fDesc").value = t.description;
    $("fStart").value = d.start;
    $("fDuration").value = d.duration;
    $("fEnd").value = add(d.start, d.duration - 1);
    $("fProgress").value = d.progress;
    $("percentLabel").textContent = d.progress + "%";
    $("fParent").innerHTML =
      '<option value="">Top-level workstream</option>' +
      tasks
        .filter((x) => !x.parent && x.id !== id)
        .map((x) => `<option value="${esc(x.id)}">${esc(x.name)}</option>`)
        .join("");
    $("fParent").value = t.parent || "";
    $("fParent").disabled = isParent(t);
    currentColor = t.color;
    drawColors();
    updateDependencyList(id);
    $("deleteBtn").style.display = "";
    const summary = isParent(t) && children(id).length;
    for (const field of ["fStart", "fDuration", "fEnd", "fProgress"]) $(field).disabled = summary;
    $("modalShade").classList.add("open");
    setTimeout(() => (focusDates && !summary ? $("fDuration") : $("fName")).focus(), 40);
  }
  function addNew(parent = null, asParent = false) {
    // Capture current state for undo
    addToUndoHistory();
    
    editing = null;
    mode = "new";
    $("dialogTitle").textContent = asParent ? "New workstream" : "New task";
    $("dialogSub").textContent = "Set the timeline and details.";
    $("fName").value = asParent ? "New workstream" : "New task";
    $("fDesc").value = "";
    $("fStart").value = base;
    $("fDuration").value = 7;
    $("fEnd").value = add(base, 6);
    $("fProgress").value = 0;
    $("percentLabel").textContent = "0%";
    $("fParent").innerHTML =
      '<option value="">Top-level workstream</option>' +
      tasks
        .filter((x) => !x.parent)
        .map((x) => `<option value="${esc(x.id)}">${esc(x.name)}</option>`)
        .join("");
    $("fParent").value = parent || "";
    $("fParent").disabled = asParent;
    for (const field of ["fStart", "fDuration", "fEnd", "fProgress"]) $(field).disabled = false;
    currentColor = parent ? find(parent).color : PALETTE[0];
    drawColors();
    updateDependencyList(null);
    $("deleteBtn").style.display = "none";
    $("modalShade").classList.add("open");
    setTimeout(() => $("fName").select(), 40);
  }
  function openMilestone(id = null) {
    const m = id ? milestones.find((x) => x.id === id) : null;
    if (id && !m) return;
    editingMilestone = m?.id || null;
    $("milestoneDialogTitle").textContent = m ? "Edit milestone" : "New milestone";
    $("mTitle").value = m?.title || "Project milestone";
    $("mDate").value = m?.date || base;
    $("mDescription").value = m?.description || "";
    $("mColor").value = m?.color || "#f3a66e";
    $("mThickness").value = m?.thickness || 2;
    $("mVertical").value = m?.vertical || "top";
    $("mSide").value = m?.side || "right";
    $("removeMilestone").style.display = m ? "" : "none";
    $("milestoneShade").classList.add("open");
    setTimeout(() => $("mTitle").focus(), 40);
  }
  function closeMilestone() {
    editingMilestone = null;
    $("milestoneShade").classList.remove("open");
  }
  $("milestoneEditor").onsubmit = (e) => {
    e.preventDefault();
    
    // Capture current state for undo
    addToUndoHistory();
    
    const title = $("mTitle").value.trim(),
      dateValue = $("mDate").value;
    if (!title || !dateValue) return;
    const data = {
      title,
      date: dateValue,
      description: $("mDescription").value,
      color: $("mColor").value,
      thickness: Number($("mThickness").value),
      vertical: $("mVertical").value,
      side: $("mSide").value,
    };
    if (editingMilestone) {
      const m = milestones.find((x) => x.id === editingMilestone);
      if (!m) return;
      Object.assign(m, data);
    } else milestones.push({ id: newId(), ...data });
    closeMilestone();
    render();
    toast("Milestone saved");
  };
  $("removeMilestone").onclick = () => {
    // Capture current state for undo
    addToUndoHistory();
    
    const m = milestones.find((x) => x.id === editingMilestone);
    if (!m || !confirm(`Remove milestone “${m.title}”?`)) return;
    milestones = milestones.filter((x) => x.id !== m.id);
    closeMilestone();
    render();
    toast("Milestone removed");
  };
  $("addMilestone").onclick = () => openMilestone();
  $("closeMilestone").onclick = closeMilestone;
  $("cancelMilestone").onclick = closeMilestone;
  $("milestoneShade").onclick = (e) => {
    if (e.target === $("milestoneShade")) closeMilestone();
  };
  function drawColors() {
    $("colors").innerHTML =
      PALETTE.map(
        (c) =>
          `<button type="button" class="swatch ${c.toLowerCase() === currentColor.toLowerCase() ? "active" : ""}" style="background:${c}" data-color="${c}" title="${c}" aria-label="Choose ${c}"></button>`,
      ).join("") +
      `<input class="customcolor" id="customColor" type="color" value="${currentColor}" aria-label="Custom color" title="Custom color"/>`;
  }
  function close() {
    editing = null;
    $("modalShade").classList.remove("open");
  }
  $("colors").addEventListener("click", (e) => {
    let b = e.target.closest("[data-color]");
    if (b) {
      currentColor = b.dataset.color;
      drawColors();
    }
  });
  $("colors").addEventListener("input", (e) => {
    if (e.target.id === "customColor") {
      currentColor = e.target.value;
      document.querySelectorAll(".swatch").forEach((s) => s.classList.remove("active"));
    }
  });
  $("fProgress").oninput = (e) => ($("percentLabel").textContent = e.target.value + "%");
  $("fStart").addEventListener("change", () => {
    if ($("fStart").value)
      $("fEnd").value = add($("fStart").value, Math.max(1, Number($("fDuration").value) || 1) - 1);
  });
  $("fDuration").addEventListener("input", () => {
    if ($("fStart").value)
      $("fEnd").value = add($("fStart").value, Math.max(1, Number($("fDuration").value) || 1) - 1);
  });
  $("fEnd").addEventListener("change", () => {
    if ($("fStart").value && $("fEnd").value) {
      if ($("fEnd").value < $("fStart").value) $("fEnd").value = $("fStart").value;
      $("fDuration").value = span($("fStart").value, $("fEnd").value);
    }
  });
  $("editor").onsubmit = (e) => {
    e.preventDefault();
    const start = $("fStart").value,
      duration = Math.min(3650, Math.max(1, Number($("fDuration").value) || 1));
    if (!start || !$("fName").value.trim()) return;
    
    // Capture current state for undo
    addToUndoHistory();
    
    const old = editing ? find(editing) : null;
    const summary = old && isParent(old) && children(old.id).length;
    const data = {
      name: $("fName").value.trim(),
      description: $("fDesc").value,
      color: currentColor,
    };
    if (!summary) Object.assign(data, { start, duration, progress: Number($("fProgress").value) });
    if (mode === "new") {
      const t = {
        id: newId(),
        ...data,
        parent: $("fParent").disabled ? null : $("fParent").value || null,
        expanded: true,
      };
      tasks.push(t);
      if (t.parent) find(t.parent).expanded = true;
    } else if (old) {
      Object.assign(old, data);
      if (!isParent(old)) old.parent = $("fParent").value || null;
    }
    close();
    render();
    toast("Saved successfully");
  };
  $("deleteBtn").onclick = () => {
    // Capture current state for undo
    addToUndoHistory();
    
    const t = find(editing);
    if (!t) return;
    const count = children(t.id).length;
    if (!confirm(`Delete “${t.name}”${count ? " and its " + count + " subtasks" : ""}?`)) return;
    const deleted = new Set([t.id, ...children(t.id).map((c) => c.id)]);
    tasks = tasks.filter((x) => !deleted.has(x.id));
    dependencies = dependencies.filter((d) => !deleted.has(d.from) && !deleted.has(d.to));
    close();
    render();
    toast("Deleted");
  };
  $("closeModal").onclick = close;
  $("cancelBtn").onclick = close;
  $("modalShade").onclick = (e) => {
    if (e.target === $("modalShade")) close();
  };
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      close();
      closeMilestone();
    }
    // Support Ctrl+Z for undo (but don't interfere with normal text editing)
    if ((e.ctrlKey || e.metaKey) && e.key === "z" && !e.target.matches('input, textarea, select')) {
      e.preventDefault();
      undo();
    }
  });
  $("addStream").onclick = () => {
    // Capture current state for undo
    addToUndoHistory();
    addNew(null, true);
  };
  $("addTask").onclick = () => {
    // Capture current state for undo
    addToUndoHistory();
    addNew(tasks.find((x) => !x.parent)?.id || null, false);
  };
  $("prevBtn").onclick = () => {
    viewStart = add(viewStart, -Math.max(7, Math.round(viewDays / 3)));
    render();
  };
  $("nextBtn").onclick = () => {
    viewStart = add(viewStart, Math.max(7, Math.round(viewDays / 3)));
    render();
  };
  $("todayBtn").onclick = () => {
    viewStart = add(base, -Math.round(viewDays * 0.2));
    render();
  };
  $("zoom").onchange = (e) => setScale(e.target.value, true);
  $("fitBtn").onclick = fitTimeline;
  $("undoBtn").onclick = undo;
  const scaleOrder = ["days", "weeks", "months", "years"];
  $("zoomIn").onclick = () => {
    if (zoomMode === "fit") {
      setScale("days", true);
      return;
    }
    setScale(scaleOrder[Math.max(0, scaleOrder.indexOf(zoomMode) - 1)], true);
  };
  $("zoomOut").onclick = () => {
    if (zoomMode === "fit") {
      setScale("years", true);
      return;
    }
    setScale(scaleOrder[Math.min(scaleOrder.length - 1, scaleOrder.indexOf(zoomMode) + 1)], true);
  };

  function rename(el, id) {
    const t = find(id);
    if (!t) return;
    const i = document.createElement("input");
    i.className = "inline-name";
    i.value = t.name;
    el.replaceWith(i);
    i.focus();
    i.select();
    let done = false;
    function commit(cancel = false) {
      if (done) return;
      done = true;
      if (!cancel && i.value.trim()) t.name = i.value.trim();
      render();
    }
    i.addEventListener("keydown", (e) => {
      if (e.key === "Enter") commit();
      if (e.key === "Escape") commit(true);
    });
    i.addEventListener("blur", () => commit());
  }
  $("chart").addEventListener("click", (e) => {
    const marker = e.target.closest("[data-milestone-id]");
    if (marker) {
      openMilestone(marker.dataset.milestoneId);
      return;
    }
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const id = btn.dataset.id;
    if (btn.dataset.action === "toggle") {
      find(id).expanded = !find(id).expanded;
      render();
    }
    if (btn.dataset.action === "addchild") addNew(id);
    if (btn.dataset.action === "edit") edit(id);
  });
  $("chart").addEventListener("dblclick", (e) => {
    const label = e.target.closest('[data-action="rename"]');
    if (label) {
      rename(label, label.dataset.id);
      return;
    }
    const bar = e.target.closest(".gbar");
    if (bar) {
      e.preventDefault();
      clearTimeout(clickTimer);
      clickTimer = null;
      edit(bar.dataset.id, true);
    }
  });
  const tooltip = $("tooltip");
  function tip(e, t) {
    const d = dates(t);
    tooltip.innerHTML = `<strong>${esc(t.name)}</strong><div class="desc">${esc(t.description || "No description yet — click to add one.")}</div><div class="muted">${nice(d.start)} → ${nice(add(d.start, d.duration - 1))}</div><div style="margin-top:5px"><span class="tag">${d.duration} day${d.duration === 1 ? "" : "s"}</span> <span class="tag">${d.progress}% complete</span></div>`;
    tooltip.style.display = "block";
    const x = Math.min(window.innerWidth - 265, e.clientX + 14),
      y = e.clientY > window.innerHeight - 155 ? e.clientY - 150 : e.clientY + 14;
    tooltip.style.left = Math.max(8, x) + "px";
    tooltip.style.top = Math.max(8, y) + "px";
  }
  $("chart").addEventListener("pointermove", (e) => {
    if (down || $("modalShade").classList.contains("open")) {
      tooltip.style.display = "none";
      return;
    }
    const b = e.target.closest(".gbar");
    if (b) {
      const t = find(b.dataset.id);
      if (t) tip(e, t);
    } else tooltip.style.display = "none";
  });
  $("chart").addEventListener("pointerleave", () => (tooltip.style.display = "none"));
  // Pointer dragging: horizontal shift changes start; the handles adjust either edge.
  $("chart").addEventListener("pointerdown", (e) => {
    const bar = e.target.closest(".gbar");
    if (!bar || e.button !== 0) return;
    const t = find(bar.dataset.id);
    if (!t) return;
    const edge = e.target.closest("[data-edge]")?.dataset.edge || "move";
    down = {
      id: t.id,
      edge,
      startX: e.clientX,
      oldStart: t.start,
      oldDur: t.duration,
      moved: false,
      pointer: e.pointerId,
      bar,
    };
    bar.setPointerCapture(e.pointerId);
    tooltip.style.display = "none";
    if (edge === "move") {
      clearTimeout(linkState.timer);
      linkState.timer = setTimeout(() => {
        if (down && !down.moved && down.id === t.id) {
          linkState.active = true;
          linkState.from = t.id;
          linkState.point = { x: e.clientX, y: e.clientY };
          bar.classList.add("linking-source");
          document.body.classList.add("linking");
          drawDependencies();
          toast("Link mode: drag to another task and release");
        }
      }, 500);
    }
  });
  $("chart").addEventListener("pointermove", (e) => {
    if (!down) return;
    if (linkState.active) {
      updateLinkDraft(e);
      return;
    }
    if (isParent(find(down.id))) {
      if (linkState.timer && Math.abs(e.clientX - down.startX) > 6) {
        clearTimeout(linkState.timer);
        linkState.timer = null;
      }
      return;
    }
    if (linkState.timer && Math.abs(e.clientX - down.startX) > 6) {
      clearTimeout(linkState.timer);
      linkState.timer = null;
    }
    const t = find(down.id);
    if (!t) return;
    const diff = Math.round((e.clientX - down.startX) / DAYWIDTH);
    if (Math.abs(e.clientX - down.startX) > 4) down.moved = true;
    if (!down.moved) return;
    const origEnd = add(down.oldStart, down.oldDur - 1);
    if (down.edge === "move") t.start = add(down.oldStart, diff);
    else if (down.edge === "right") t.duration = Math.max(1, down.oldDur + diff);
    else {
      const cap = Math.min(diff, down.oldDur - 1);
      t.start = add(down.oldStart, cap);
      t.duration = span(t.start, origEnd);
    }
    const left = Math.round((parse(t.start) - parse(viewStart)) / DAY) * DAYWIDTH;
    down.bar.style.left = left + "px";
    down.bar.style.width = t.duration * DAYWIDTH + "px";
    scheduleDependencyRedraw();
  });
  $("chart").addEventListener("pointerup", (e) => {
    if (!down) return;
    clearTimeout(linkState.timer);
    linkState.timer = null;
    if (linkState.active) {
      finishLink(e);
      down = null;
      return;
    }
    const wasMoved = down.moved,
      id = down.id;
    down = null;
    if (wasMoved) {
      render();
      toast("Timeline updated");
    } else {
      clearTimeout(clickTimer);
      clickTimer = setTimeout(() => {
        const t = find(id);
        if (t) edit(id, false);
      }, 260);
    }
  });
  $("chart").addEventListener("pointercancel", () => {
    if (down) {
      clearTimeout(linkState.timer);
      linkState.timer = null;
      linkState.active = false;
      down = null;
      document.body.classList.remove("linking");
      render();
    }
  });
  // Single-click on summary bar; detail bar click handled by pointerup.
  $("chart").addEventListener(
    "click",
    (e) => {
      const b = e.target.closest(".gbar");
      if (b && !linkState.active && !suppressSummaryClick && isParent(find(b.dataset.id))) {
        clearTimeout(clickTimer);
        clickTimer = setTimeout(() => edit(b.dataset.id), 260);
      }
    },
    true,
  );
  $("chart").addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && e.target.matches(".gbar")) {
      e.preventDefault();
      edit(e.target.dataset.id);
    }
  });
  $("projectName").addEventListener("input", (e) => {
    projectName = e.target.value;
    save();
  });
  $("projectName").addEventListener("blur", (e) => {
    projectName = e.target.value.trim() || "Untitled project";
    e.target.value = projectName;
    save();
  });
  $("exportBtn").onclick = () => {
    const b = new Blob(
      [
        JSON.stringify(
          {
            format: "tlne-gantt",
            version: 4,
            projectName,
            exportedAt: new Date().toISOString(),
            tasks,
            dependencies,
            milestones,
          },
          null,
          2,
        ),
      ],
      { type: "application/json" },
    );
    const u = URL.createObjectURL(b),
      a = document.createElement("a");
    a.href = u;
    a.download =
      (projectName
        .trim()
        .replace(/[^a-z0-9_-]+/gi, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 60) || "tlne-project") + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 1000);
    toast("Project exported");
  };
  $("importBtn").onclick = () => $("fileInput").click();
  $("fileInput").onchange = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    
    // Clear undo history for new import
    clearUndoHistory();
    
    try {
      const v = JSON.parse(await f.text());
      if (!Array.isArray(v.tasks) && !Array.isArray(v)) throw Error("Invalid project JSON");
      const imported = validate(Array.isArray(v) ? v : v.tasks);
      if (!confirm(`Replace the current project with ${imported.length} imported items?`)) return;
      tasks = imported;
      milestones = validateMilestones(Array.isArray(v.milestones) ? v.milestones : []);
      dependencies = validateDependencies(
        Array.isArray(v.dependencies) ? v.dependencies : [],
        tasks,
      );
      projectName =
        typeof v.projectName === "string" && v.projectName.trim()
          ? v.projectName.trim().slice(0, 120)
          : "Imported project";
      $("projectName").value = projectName;
      fitTimeline();
      toast("Project imported");
    } catch (err) {
      alert("Could not import file: " + err.message);
    } finally {
      e.target.value = "";
    }
  };
  $("resetBtn").onclick = () => {
    // Capture current state for undo
    addToUndoHistory();
    
    if (
      confirm(
        "Replace your current project with the sample project? Export a backup first if you want to keep your work.",
      )
    ) {
      tasks = seed();
      dependencies = [];
      milestones = [];
      projectName = "My project";
      $("projectName").value = projectName;
      viewStart = add(base, -14);
      render();
      toast("Demo restored");
    }
  };

  function validateDependencies(items, knownTasks = tasks) {
    const valid = new Set(knownTasks.map((t) => t.id)),
      dedupe = new Set(),
      result = [];
    for (const link of items) {
      if (!link || typeof link !== "object") continue;
      const from = String(link.from || ""),
        to = String(link.to || "");
      if (!valid.has(from) || !valid.has(to) || from === to) continue;
      const key = from + "::" + to;
      if (dedupe.has(key)) continue;
      dedupe.add(key);
      result.push({
        id: typeof link.id === "string" ? link.id : newId(),
        from,
        to,
        type: "FS",
        ...(link.route &&
        Number.isFinite(Number(link.route.dx)) &&
        Number.isFinite(Number(link.route.dy))
          ? {
              route: {
                dx: Math.max(-2000, Math.min(2000, Number(link.route.dx))),
                dy: Math.max(-2000, Math.min(2000, Number(link.route.dy))),
              },
            }
          : {}),
      });
    }
    return result;
  }
  function pathExists(from, to) {
    const visited = new Set(),
      stack = [from];
    while (stack.length) {
      const n = stack.pop();
      if (n === to) return true;
      if (visited.has(n)) continue;
      visited.add(n);
      for (const d of dependencies) {
        if (d.from === n) stack.push(d.to);
      }
    }
    return false;
  }
  function addDependency(from, to) {
    if (from === to) {
      toast("Choose a different destination task");
      return;
    }
    if (dependencies.some((d) => d.from === from && d.to === to)) {
      toast("Dependency already exists");
      return;
    }
    if (pathExists(to, from)) {
      toast("Link blocked: this would create a dependency cycle");
      return;
    }
    
    // Capture current state for undo 
    addToUndoHistory();
    
    dependencies.push({ id: newId(), from, to, type: "FS" });
    render();
    toast("Dependency created: " + find(from).name + " → " + find(to).name);
  }
  function updateDependencyList(id) {
    const box = $("dependencyList");
    if (!box) return;
    if (!id) {
      box.innerHTML = '<span class="dep-help">Create a task to add dependencies.</span>';
      return;
    }
    const incoming = dependencies.filter((d) => d.to === id),
      outgoing = dependencies.filter((d) => d.from === id);
    if (!incoming.length && !outgoing.length) {
      box.innerHTML = '<span class="dep-help">No dependencies yet.</span>';
      return;
    }
    box.innerHTML = [
      ...incoming.map((d) => ({ ...d, role: "After", other: d.from })),
      ...outgoing.map((d) => ({ ...d, role: "Before", other: d.to })),
    ]
      .map(
        (d) =>
          `<div class="dep-item"><span>${esc(d.role)}: ${esc(find(d.other)?.name || d.other)}</span><button type="button" data-unlink="${esc(d.id)}" title="Remove dependency">Remove ×</button></div>`,
      )
      .join("");
  }
  $("dependencyList").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-unlink]");
    if (!btn) return;
    
    // Capture current state for undo 
    addToUndoHistory();
    
    dependencies = dependencies.filter((d) => d.id !== btn.dataset.unlink);
    updateDependencyList(editing);
    render();
    toast("Dependency removed");
  });
  function proxyBar(id) {
    const t = find(id);
    if (!t) return null;
    let bar = Array.from($("chart").querySelectorAll(".gbar")).find((b) => b.dataset.id === id);
    if (!bar && t.parent)
      bar = Array.from($("chart").querySelectorAll(".gbar")).find((b) => b.dataset.id === t.parent);
    return bar;
  }
  function barPoint(id, edge) {
    const bar = proxyBar(id),
      chart = $("chart");
    if (!bar) return null;
    const r = bar.getBoundingClientRect(),
      c = chart.getBoundingClientRect();
    return { x: (edge === "right" ? r.right : r.left) - c.left, y: r.top - c.top + r.height / 2 };
  }
  function linePath(a, b, route) {
    // Route bends are relative to the midpoint of the two endpoints so they follow tasks.
    const dx = Number(route?.dx) || 0,
      dy = Number(route?.dy) || 0;
    const midX = (a.x + b.x) / 2 + dx;
    const laneY = (a.y + b.y) / 2 + dy;
    const pad = 9;
    // A six-segment orthogonal route with a small corner bevel.
    const x1 = midX,
      x0 = a.x + Math.sign(x1 - a.x || 1) * Math.min(pad, Math.abs(x1 - a.x) / 2);
    const x2 = b.x + Math.sign(x1 - b.x || 1) * Math.min(pad, Math.abs(x1 - b.x) / 2);
    const y1 = a.y + Math.sign(laneY - a.y || 1) * Math.min(pad, Math.abs(laneY - a.y) / 2);
    const y2 = b.y + Math.sign(laneY - b.y || 1) * Math.min(pad, Math.abs(laneY - b.y) / 2);
    return `M ${a.x} ${a.y} L ${x0} ${a.y} Q ${x1} ${a.y} ${x1} ${y1} L ${x1} ${laneY} L ${x1} ${y2} Q ${x1} ${b.y} ${x2} ${b.y} L ${b.x} ${b.y}`;
  }
  function handlePoint(a, b, route) {
    return {
      x: (a.x + b.x) / 2 + (Number(route?.dx) || 0),
      y: (a.y + b.y) / 2 + (Number(route?.dy) || 0),
    };
  }
  let depRaf = 0;
  function scheduleDependencyRedraw() {
    if (depRaf) return;
    depRaf = requestAnimationFrame(() => {
      depRaf = 0;
      drawDependencies();
    });
  }
  function drawDependencies() {
    const chart = $("chart");
    if (!chart) return;
    chart.querySelector(".dependency-overlay")?.remove();
    const w = Math.max(chart.scrollWidth, chart.offsetWidth),
      h = Math.max(chart.scrollHeight, chart.offsetHeight);
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "dependency-overlay");
    svg.setAttribute("width", String(w));
    svg.setAttribute("height", String(h));
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    svg.innerHTML =
      '<defs><marker id="tlne-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="#80d6ac"/></marker></defs>';
    for (const d of dependencies) {
      const a = barPoint(d.from, "right"),
        b = barPoint(d.to, "left");
      if (!a || !b || proxyBar(d.from) === proxyBar(d.to)) continue;
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", linePath(a, b, d.route));
      path.setAttribute("marker-end", "url(#tlne-arrow)");
      path.setAttribute("data-link-id", d.id);
      svg.appendChild(path);
      // Click/drag this handle to adjust the route without changing the tasks.
      const point = handlePoint(a, b, d.route);
      const handle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      handle.setAttribute("cx", point.x);
      handle.setAttribute("cy", point.y);
      handle.setAttribute("r", "6");
      handle.setAttribute("class", "dependency-grip");
      handle.setAttribute("data-link-handle", d.id);
      const title = document.createElementNS("http://www.w3.org/2000/svg", "title");
      title.textContent = "Drag to reposition connector";
      handle.appendChild(title);
      svg.appendChild(handle);
    }
    chart.appendChild(svg);
    if (linkState.active && linkState.from && linkState.point)
      updateLinkDraft({ clientX: linkState.point.x, clientY: linkState.point.y });
  }
  let linkRouteDrag = null;
  $("chart").addEventListener(
    "pointerdown",
    (e) => {
      const grip = e.target.closest("[data-link-handle]");
      if (!grip) return;
      e.preventDefault();
      e.stopPropagation();
      const d = dependencies.find((x) => x.id === grip.getAttribute("data-link-handle"));
      if (!d) return;
      linkRouteDrag = {
        id: d.id,
        startX: e.clientX,
        startY: e.clientY,
        dx: Number(d.route?.dx) || 0,
        dy: Number(d.route?.dy) || 0,
      };
      document.body.classList.add("routing-dependency");
    },
    true,
  );
  window.addEventListener(
    "pointermove",
    (e) => {
      if (!linkRouteDrag) return;
      const d = dependencies.find((x) => x.id === linkRouteDrag.id);
      if (!d) return;
      d.route = {
        dx: Math.round(linkRouteDrag.dx + e.clientX - linkRouteDrag.startX),
        dy: Math.round(linkRouteDrag.dy + e.clientY - linkRouteDrag.startY),
      };
      scheduleDependencyRedraw();
    },
    true,
  );
  window.addEventListener(
    "pointerup",
    () => {
      if (!linkRouteDrag) return;
      linkRouteDrag = null;
      document.body.classList.remove("routing-dependency");
      save();
      drawDependencies();
      toast("Connector route saved");
    },
    true,
  );
  // Drag a row grip to reorder a subtask inside its existing workstream.
  let reorderId = null;
  $("chart").addEventListener("dragstart", (e) => {
    const grip = e.target.closest("[data-reorder-id]");
    if (!grip) return;
    reorderId = grip.dataset.reorderId;
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", reorderId);
    grip.closest(".chartrow")?.classList.add("reordering");
  });
  $("chart").addEventListener("dragover", (e) => {
    const row = e.target.closest(".chartrow[data-row-id]");
    const src = find(reorderId),
      dst = find(row?.dataset.rowId);
    if (!src || !dst || !src.parent || dst.parent !== src.parent || src.id === dst.id) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    $("chart")
      .querySelectorAll(".drop-above,.drop-below")
      .forEach((r) => r.classList.remove("drop-above", "drop-below"));
    row.classList.add(
      e.clientY < row.getBoundingClientRect().top + row.offsetHeight / 2
        ? "drop-above"
        : "drop-below",
    );
  });
  $("chart").addEventListener("drop", (e) => {
    const row = e.target.closest(".chartrow[data-row-id]");
    const src = find(reorderId),
      dst = find(row?.dataset.rowId);
    if (!src || !dst || !src.parent || dst.parent !== src.parent || src.id === dst.id) return;
    e.preventDefault();
    const after = e.clientY >= row.getBoundingClientRect().top + row.offsetHeight / 2;
    tasks = tasks.filter((t) => t.id !== src.id);
    const at = tasks.findIndex((t) => t.id === dst.id);
    tasks.splice(at + (after ? 1 : 0), 0, src);
    reorderId = null;
    render();
    toast("Subtask order updated");
  });
  $("chart").addEventListener("dragend", () => {
    reorderId = null;
    $("chart")
      .querySelectorAll(".reordering,.drop-above,.drop-below")
      .forEach((r) => r.classList.remove("reordering", "drop-above", "drop-below"));
  });
  function updateLinkDraft(e) {
    linkState.point = { x: e.clientX, y: e.clientY };
    const svg = $("chart").querySelector(".dependency-overlay"),
      a = barPoint(linkState.from, "right");
    if (!svg || !a) return;
    let path = svg.querySelector(".draft");
    if (!path) {
      path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("class", "draft");
      svg.appendChild(path);
    }
    const c = $("chart").getBoundingClientRect(),
      b = { x: e.clientX - c.left, y: e.clientY - c.top };
    path.setAttribute("d", linePath(a, b));
  }
  function finishLink(e) {
    const from = linkState.from;
    // Use the real element underneath the pointer, even while the starting bar has pointer capture.
    const target = document.elementFromPoint(e.clientX, e.clientY)?.closest(".gbar");
    const to = target?.dataset.id;
    linkState.active = false;
    linkState.from = null;
    linkState.point = null;
    suppressSummaryClick = true;
    document.body.classList.remove("linking");
    setTimeout(() => (suppressSummaryClick = false), 350);
    if (to && find(to) && find(from) && to !== from) {
      // Capture current state for undo
      addToUndoHistory();
      addDependency(from, to);
    } else {
      drawDependencies();
      toast("Link cancelled — release on another Gantt bar");
    }
  }
  window.addEventListener("resize", () =>
    requestAnimationFrame(() => {
      if (zoomMode === "fit") fitTimeline();
      else render();
    }),
  );
  $("chart")
    .closest(".chartwrap")
    ?.addEventListener(
      "scroll",
      () => {
        if (linkState.active) drawDependencies();
      },
      { passive: true },
    );

  const scroller = $("scroller");
  const renderWithCompletion = render;
  render = function () {
    renderWithCompletion();
    for (const t of tasks) {
      const bar = Array.from($("chart").querySelectorAll(".gbar")).find(
        (b) => b.dataset.id === t.id,
      );
      if (!bar) continue;
      if (dates(t).progress >= 100) {
        bar.classList.add("completed");
        const check = document.createElement("span");
        check.className = "complete-check";
        check.setAttribute("aria-label", "100% complete");
        check.textContent = "✓";
        bar.appendChild(check);
      }
    }
  };
  
  // Initiate undo button in disabled state
  $("undoBtn").disabled = true;

  function focusTimelineStart(id) {
    const t = find(id);
    if (!t) return;
    const d = dates(t);
    const scaleSettings = {
      days: [63, 34],
      weeks: [168, 12],
      months: [540, 4],
      years: [1826, 1.6],
    };
    if (zoomMode === "fit") {
      zoomMode = "days";
      $("zoom").value = "days";
      [viewDays, DAYWIDTH] = scaleSettings.days;
    } else viewDays = scaleSettings[zoomMode][0];
    viewStart = add(d.start, -Math.floor(viewDays / 2));
    render();
    const targetOffset = Math.floor(viewDays / 2) * DAYWIDTH;
    const timelineViewport = Math.max(0, scroller.clientWidth - nameColumnWidth());
    scroller.scrollLeft = Math.max(0, targetOffset - timelineViewport / 2);
  }

  $("chart").addEventListener(
    "dblclick",
    (e) => {
      const row = e.target.closest(".taskname");
      if (!row) return;
      const id = row.closest(".chartrow")?.dataset.rowId;
      if (!id) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      focusTimelineStart(id);
    },
    true,
  );

  let extendingTimeline = false;
  function extendTimeline(direction) {
    if (extendingTimeline || zoomMode === "fit") return;
    extendingTimeline = true;
    const chunk = Math.max(28, Math.ceil(scroller.clientWidth / DAYWIDTH));
    if (direction < 0) viewStart = add(viewStart, -chunk);
    viewDays += chunk;
    render();
    if (direction < 0) scroller.scrollLeft += chunk * DAYWIDTH;
    extendingTimeline = false;
  }
  scroller.addEventListener(
    "scroll",
    () => {
      if (zoomMode === "fit" || extendingTimeline) return;
      const threshold = Math.max(DAYWIDTH * 7, scroller.clientWidth * 0.15);
      if (scroller.scrollLeft <= threshold) extendTimeline(-1);
      else if (scroller.scrollLeft + scroller.clientWidth >= scroller.scrollWidth - threshold)
        extendTimeline(1);
    },
    { passive: true },
  );

  const setScaleAtViewportCenter = setScale;
  setScale = function (mode, keepCenter = false) {
    if (mode === "fit" || !keepCenter) {
      setScaleAtViewportCenter(mode, keepCenter);
      return;
    }
    const center = add(
      viewStart,
      Math.round(
        (scroller.scrollLeft + Math.max(0, scroller.clientWidth - nameColumnWidth()) / 2) /
          DAYWIDTH,
      ),
    );
    viewStart = add(center, -Math.round(viewDays / 2));
    setScaleAtViewportCenter(mode, true);
    scroller.scrollLeft = Math.max(
      0,
      Math.round(viewDays / 2) * DAYWIDTH -
        Math.max(0, scroller.clientWidth - nameColumnWidth()) / 2,
    );
  };

  // Resize functionality for the first column
  let isResizing = false;
  let resizeStartX = 0;
  let resizeStartWidth = 0;
  
  function handleResizeStart(e) {
    const resizeHandle = e.target.closest('.resize-handle');
    if (!resizeHandle) return;
    
    e.preventDefault();
    isResizing = true;
    resizeStartX = e.clientX;
    resizeStartWidth = nameColumnWidthSetting;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  }
  
  function handleResizeMove(e) {
    if (!isResizing) return;
    
    const delta = e.clientX - resizeStartX;
    const newWidth = Math.min(600, Math.max(160, resizeStartWidth + delta));
    nameColumnWidthSetting = newWidth;
    localStorage.setItem('tlne-gantt-name-width', nameColumnWidthSetting);
    render();
  }
  
  function handleResizeEnd() {
    if (!isResizing) return;
    
    isResizing = false;
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
    
    // Save the width preference 
    localStorage.setItem('tlne-gantt-name-width', nameColumnWidthSetting);
  }
  
  $("chart").addEventListener("mousedown", (e) => {
    handleResizeStart(e);
  });
  
  document.addEventListener("mousemove", handleResizeMove);
  document.addEventListener("mouseup", handleResizeEnd);
  document.addEventListener("mouseleave", handleResizeEnd);

  const initialBuffer = Math.max(28, Math.ceil(scroller.clientWidth / DAYWIDTH));
  viewStart = add(viewStart, -initialBuffer);
  viewDays += initialBuffer;
  render();
  scroller.scrollLeft = initialBuffer * DAYWIDTH;
  const tipText = document.querySelector(".footer span");
  if (tipText)
    tipText.innerHTML =
      "<b>Tip:</b> Double-click a task or workstream name to center its start date. Use task details to rename; click a bar to edit its details.";

  /* ---------- Settings Dialog & Theme System ---------- */
  const SETTINGS_KEY = "tlne-gantt-theme-v1";
  const COLORS_KEY = "tlne-gantt-colors-v1";
  let settingsDirty = false;
  let previewStylesEl = null;

  // Defines the color elements and their target CSS selectors
  const COLOR_ELEMENTS = [
    { key: "bg",          label: "Background",        selector: "body" },
    { key: "panel",       label: "Panels / Board",    selector: ".board" },
    { key: "button",      label: "Buttons",           selector: ".btn" },
    { key: "text",        label: "Text / Headings",   selector: ".brand h1, .metric strong, .boardtitle, .name, .field label" },
    { key: "timeline",    label: "Timeline Rows",     selector: ".chartrow.parent, .taskname, .parent .taskname" },
    { key: "gridline",    label: "Grid Lines / Borders",selector: ".chartrow,.boardbar,.footer,.weekcell" },
    { key: "taskbar",     label: "Task Bars",         selector: ".gbar" },
    { key: "milestone",   label: "Milestone Lines",   selector: ".milestone-line" },
    { key: "progress",    label: "Progress Fill",     selector: ".gbar .fill" },
  ];

  function openSettings() {
    $("settings-dialog").classList.add("open");
    $("theme-select").focus();
    loadColorPickers();
    settingsDirty = false;
  }

  function closeSettings() {
    $("settings-dialog").classList.remove("open");
    if (settingsDirty) discardPreview();
    settingsDirty = false;
  }

  $("settings-button").onclick = openSettings;
  $("close-settings").onclick = closeSettings;
  // Click on the shade background closes the dialog
  $("settings-dialog").onpointerdown = (e) => {
    if (e.target === $("settings-dialog")) closeSettings();
  };

  // Cancel: discard changes and close. We reset select to original without triggering theme apply.
  $("theme-select").oninput = (e) => {
    settingsDirty = true;
    const theme = e.target.value || "original";
    saveTheme(theme);
    applyTheme(theme);
    loadColorPickers(); // refresh pickers with current theme's colors
  };

  function getSavedTheme() {
    try {
      return JSON.parse(localStorage.getItem(SETTINGS_KEY)|| "null");
    } catch { return null; }
  }
  function saveTheme(theme) {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(theme)); } catch {}
  }

  // Restore saved theme on load (before render runs)
  (() => {
    const saved = getSavedTheme();
    if (saved && ["original","light","black-white","pastel","sky"].includes(saved)) {
      $("theme-select").value = saved;
      applyTheme(saved);
    }
    // Also restore any persisted custom colors
    const stored = getCurrentCustomColors();
    if (Object.keys(stored).length) {
      applyPreviewColors();
    }
  })();

  // Apply: persist theme and close, reapply custom colors if they exist
  $("settings-form").onsubmit = (e) => {
    e.preventDefault();
    const theme = $("theme-select").value || "original";
    saveTheme(theme);
    applyTheme(theme);
    settingsDirty = false;
    // Reapply any persisted custom colors under the new theme
    const stored = getCurrentCustomColors();
    if (Object.keys(stored).length && !previewStylesEl) {
      applyPreviewColors();
    } else {
      if (previewStylesEl) { previewStylesEl.remove(); previewStylesEl = null; }
    }
    closeSettings();
    toast("Theme applied");
  };

  // Reset to Original and close
  $("settings-reset").onclick = () => {
    saveTheme("original");
    applyTheme("original");
    $("theme-select").value = "original";
    settingsDirty = false;
    discardPreview();
    loadColorPickers();
    toast("Reset to Original");
  };

  // Close on Escape (in addition to modal escape)
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && $("settings-dialog").classList.contains("open")) {
      closeSettings();
    }
  });

  /* ---------- Color Pickers ---------- */
  function loadColorPickers() {
    const container = $("color-pickers");
    if (!container) return;
    // Start with default values from the selected theme or original
    const baseTheme = getBaseColors($("theme-select").value);
    const current = getCurrentCustomColors();

    container.innerHTML = COLOR_ELEMENTS.map((el) => {
      const color = el.key in current ? current[el.key] : (baseTheme[el.key] || "#000000");
      return `<div class="color-picker-item">
        <label for="cp-${el.key}">${el.label}</label>
        <input type="color" id="cp-${el.key}" value="${color}" data-target="${el.key}" aria-label="${el.label} color"/>
      </div>`;
    }).join("");

    // Bind event listeners
    container.querySelectorAll('input[type="color"]').forEach((inp) => {
      inp.addEventListener("input", onColorChange);
    });
    $("apply-colors-btn").onclick = () => { applyColorChanges(); toast("Colors applied"); };
    $("discard-colors-btn").onclick = discardPreview;
  }

  function onColorChange(e) {
    settingsDirty = true;
    const target = e.target.dataset.target;
    const color = e.target.value;
    savePreviewedColor(target, color);
    applyPreviewColors();
  }

  // Retrieve current custom colors from storage
  function getCurrentCustomColors() {
    try {
      const raw = JSON.parse(localStorage.getItem(COLORS_KEY) || "{}");
      if (typeof raw === "object" && raw !== null) return raw;
    } catch {}
    return {};
  }

  // Save previewed color (does not persist to storage yet)
  function savePreviewedColor(target, color) {
    const stored = getCurrentCustomColors();
    stored[target] = color;
    try { localStorage.setItem(COLORS_KEY, JSON.stringify(stored)); } catch {}
  }

  // Apply preview colors: inject dynamic stylesheet on top of base theme
  function applyPreviewColors() {
    if (!previewStylesEl) {
      const el = document.createElement("style");
      el.id = "custom-color-override";
      document.head.appendChild(el);
      previewStylesEl = el;
    }
    const custom = getCurrentCustomColors();
    let css = "";
    // Build selector scope based on whether a theme is active
    let scope = "body, .app";
    if (document.documentElement.hasAttribute("data-theme")) {
      scope = "html[data-theme], body, .app";
    }
    COLOR_ELEMENTS.forEach((el) => {
      if (el.key in custom) {
        const val = custom[el.key];
        const prop = getPropFor(el.key);
        // Split comma-separated selectors and prepend scope to each
        const parts = el.selector.split(",").map(s => scope + " " + s.trim());
        css += parts.join(", ") + " { " + prop + ": " + val + " !important; } ";
      }
    });
    previewStylesEl.textContent = css;

    // Also update milestone line inline styles (they override !important CSS)
    if ("milestone" in custom) {
      Array.from(document.querySelectorAll(".milestone-line")).forEach(ml => {
        const width = ml.style.borderWidth || ml.getAttribute("data-thickness") || "1";
        ml.style.borderLeft = width + `px solid ${custom.milestone}`;
      });
    }
  }

  // Get the CSS property name for each color element key
  function getPropFor(key) {
    const propMap = { 
      bg: "background", panel: "background", button: "background", text: "color", 
      timeline: "background-color", gridline: "border-color", taskbar: "background-color", 
      milestone: "border-left-color", progress: "background" 
    };
    return propMap[key] || "background";
  }

  function discardPreview() {
    if (previewStylesEl) { previewStylesEl.remove(); previewStylesEl = null; }
    loadColorPickers();
    saveTheme($("theme-select").value);
  }

  function applyColorChanges() {
    // Persist current custom colors to localStorage
    const stored = getCurrentCustomColors();
    try { localStorage.setItem(COLORS_KEY, JSON.stringify(stored)); } catch {}
    if (previewStylesEl) { previewStylesEl.remove(); previewStylesEl = null; }
  }

  // Get base colors from a theme's definition
  function getBaseColors(themeName) {
    const bases = {
      original: { bg: "#0d1220", panel: "#151d30", button: "#192238", text: "#e9edf7", timeline: "#202940", gridline: "#2b3550", taskbar: "#76DDAD", milestone: "#f3a66e", progress: "#ffffff" },
      light:    { bg: "#f6f8fc", panel: "#ffffff", button: "#ffffff", text: "#3b4a6a", timeline: "#eaedf4", gridline: "#d6dce8", taskbar: "#7967ed", milestone: "#d4956b", progress: "#ffffff" },
      "black-white": { bg:"#000000", panel:"#111111", button:"#1a1a1a", text:"#ffffff", timeline:"#0a0a0a", gridline:"#262626", taskbar:"#ffffff", milestone:"#888888", progress:"#ffffff" },
      pastel:   { bg: "#f9f6f4", panel: "#ffffff", button: "#ffffff", text: "#4a3f36", timeline: "#f0ebe7", gridline: "#d6cdc6", taskbar: "#c9b39b", milestone: "#d4956b", progress: "#ffffff" },
      sky:      { bg: "#f1f5fb", panel: "#ffffff", button: "#ffffff", text: "#2a4a80", timeline: "#eaedf5", gridline: "#c8d4e8", taskbar: "#3b6fd9", milestone: "#d4933a", progress: "#ffffff" },
    };
    return bases[themeName] || bases.original;
  }

  /* ---------- Theme Application ---------- */

  function applyTheme(name) {
    const root = document.documentElement;
    // Remove any previously applied theme class so that only the current theme is active
    root.removeAttribute("data-theme");
    if (name === "original") return;
    root.setAttribute("data-theme", name);
  }

  /* ---------- Theme JSON Import / Export ---------- */
  function exportTheme() {
    const theme = $("theme-select").value || "original";
    const custom = getCurrentCustomColors();
    const payload = {
      version: 1,
      format: "tlne-custom-theme",
      name: "My Custom Theme",
      baseTheme: theme,
      colors: custom,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = (payload.name || "custom-theme") + ".json";
    a.click();
    setTimeout(function() { URL.revokeObjectURL(url); }, 1500);
    toast("Theme exported");
  }

  function importTheme(text) {
    try {
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== "object") throw new Error("Not valid JSON");
      if (typeof parsed.colors !== "object" || Array.isArray(parsed.colors)) throw new Error("Missing colors");
      // Validate all color values are hex
      const safeColors = {};
      for (const [key, val] of Object.entries(parsed.colors)) {
        if (/^#[0-9a-fA-F]{6}$/.test(val)) {
          safeColors[key] = val;
        }
      }
      localStorage.setItem(COLORS_KEY, JSON.stringify(safeColors));
      // Apply base theme if specified
      const baseTheme = parsed.baseTheme || "original";
      if (["original","light","black-white","pastel","sky"].includes(baseTheme)) {
        saveTheme(baseTheme);
        $("theme-select").value = baseTheme;
        applyTheme(baseTheme);
      }
      // Reapply custom colors since they were just imported
      const stored = getCurrentCustomColors();
      if (Object.keys(stored).length) {
        if (previewStylesEl) previewStylesEl.remove();
        applyPreviewColors();
      }
      toast("Theme imported successfully");
    } catch (err) {
      alert("Could not import theme: " + err.message);
    }
  }

  function handleImportFile(file) {
    const reader = new FileReader();
    reader.onload = (e) => importTheme(e.target.result);
    reader.readAsText(file);
  }

  $("export-theme-btn").onclick = exportTheme;
  $("theme-file-input").onchange = (e) => {
    if (e.target.files && e.target.files[0]) handleImportFile(e.target.files[0]);
    e.target.value = ""; // reset so same file can be re-imported
  };

  /* End of Theme Application */
})();

