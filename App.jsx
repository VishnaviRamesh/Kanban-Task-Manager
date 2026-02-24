import { useState, useEffect, useRef, useCallback } from "react";

const COLUMNS = [
  { id: "backlog", label: "Backlog", accent: "#4A9EFF" },
  { id: "todo", label: "To Do", accent: "#FFB347" },
  { id: "inprogress", label: "In Progress", accent: "#A78BFA" },
  { id: "review", label: "Review", accent: "#F472B6" },
  { id: "done", label: "Done", accent: "#34D399" },
];

const PRIORITIES = ["low", "medium", "high", "urgent"];
const PRIORITY_COLORS = {
  low: "#34D399",
  medium: "#FFB347",
  high: "#F472B6",
  urgent: "#FF4D4D",
};

const TAGS = ["Design", "Dev", "Research", "Marketing", "Bug", "Feature"];

const INITIAL_TASKS = [
  { id: "t1", title: "Define project scope", desc: "Clarify deliverables and timeline with stakeholders", column: "done", priority: "high", tags: ["Research"], createdAt: Date.now() - 86400000 * 5 },
  { id: "t2", title: "Design system setup", desc: "Create tokens, components, and Figma library", column: "done", priority: "medium", tags: ["Design"], createdAt: Date.now() - 86400000 * 4 },
  { id: "t3", title: "API architecture", desc: "Define REST endpoints and data models", column: "inprogress", priority: "urgent", tags: ["Dev"], createdAt: Date.now() - 86400000 * 2 },
  { id: "t4", title: "User authentication flow", desc: "OAuth2 + JWT token management", column: "inprogress", priority: "high", tags: ["Dev", "Feature"], createdAt: Date.now() - 86400000 },
  { id: "t5", title: "Landing page copy", desc: "Write hero section and feature descriptions", column: "todo", priority: "medium", tags: ["Marketing"], createdAt: Date.now() - 3600000 * 5 },
  { id: "t6", title: "Mobile responsiveness", desc: "Ensure all breakpoints look polished", column: "todo", priority: "medium", tags: ["Design", "Dev"], createdAt: Date.now() - 3600000 * 3 },
  { id: "t7", title: "Performance audit", desc: "Lighthouse score must exceed 90", column: "review", priority: "high", tags: ["Dev"], createdAt: Date.now() - 3600000 * 2 },
  { id: "t8", title: "Onboarding flow", desc: "Design first-time user experience", column: "backlog", priority: "low", tags: ["Design", "Feature"], createdAt: Date.now() - 3600000 },
  { id: "t9", title: "Fix login redirect bug", desc: "After OAuth callback, redirect fails on Safari", column: "backlog", priority: "urgent", tags: ["Bug", "Dev"], createdAt: Date.now() },
];

function generateId() {
  return "t" + Math.random().toString(36).substr(2, 9);
}

function timeAgo(timestamp) {
  const seconds = Math.floor((Date.now() - timestamp) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export default function KanbanApp() {
  const [tasks, setTasks] = useState(INITIAL_TASKS);
  const [dragging, setDragging] = useState(null);
  const [dragOver, setDragOver] = useState(null);
  const [modal, setModal] = useState(null);
  const [filterPriority, setFilterPriority] = useState(null);
  const [filterTag, setFilterTag] = useState(null);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({ title: "", desc: "", priority: "medium", tags: [], column: "todo" });
  const [notification, setNotification] = useState(null);
  const dragTaskRef = useRef(null);

  useEffect(() => {
    const save = async () => {
      try {
        await window.storage?.set("kanban-tasks", JSON.stringify(tasks));
      } catch { }
    };
    save();
  }, [tasks]);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await window.storage?.get("kanban-tasks");
        if (res?.value) setTasks(JSON.parse(res.value));
      } catch { }
    };
    load();
  }, []);

  const showNotification = (msg) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 2500);
  };

  const filteredTasks = tasks.filter(t => {
    if (filterPriority && t.priority !== filterPriority) return false;
    if (filterTag && !t.tags.includes(filterTag)) return false;
    if (search && !t.title.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const getColumnTasks = (colId) => filteredTasks.filter(t => t.column === colId);

  const onDragStart = (e, task) => {
    dragTaskRef.current = task;
    setDragging(task.id);
    e.dataTransfer.effectAllowed = "move";
  };

  const onDragEnd = () => {
    setDragging(null);
    setDragOver(null);
    dragTaskRef.current = null;
  };

  const onDragOver = (e, colId) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDragOver(colId);
  };

  const onDrop = (e, colId) => {
    e.preventDefault();
    const task = dragTaskRef.current;
    if (!task || task.column === colId) return;
    setTasks(prev => prev.map(t => t.id === task.id ? { ...t, column: colId } : t));
    showNotification(`Moved "${task.title}" to ${COLUMNS.find(c => c.id === colId)?.label}`);
    setDragging(null);
    setDragOver(null);
  };

  const openAdd = (colId = "todo") => {
    setForm({ title: "", desc: "", priority: "medium", tags: [], column: colId });
    setModal("add");
  };

  const openEdit = (task) => {
    setForm({ ...task });
    setModal(task);
  };

  const saveTask = () => {
    if (!form.title.trim()) return;
    if (modal === "add") {
      const newTask = { ...form, id: generateId(), createdAt: Date.now() };
      setTasks(prev => [...prev, newTask]);
      showNotification(`Added "${form.title}"`);
    } else {
      setTasks(prev => prev.map(t => t.id === modal.id ? { ...t, ...form } : t));
      showNotification("Task updated");
    }
    setModal(null);
  };

  const deleteTask = (id) => {
    const task = tasks.find(t => t.id === id);
    setTasks(prev => prev.filter(t => t.id !== id));
    setModal(null);
    showNotification(`Deleted "${task?.title}"`);
  };

  const toggleFormTag = (tag) => {
    setForm(f => ({
      ...f,
      tags: f.tags.includes(tag) ? f.tags.filter(t => t !== tag) : [...f.tags, tag]
    }));
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=DM+Mono:wght@300;400;500&display=swap');

        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        :root {
          --bg: #0A0A0F;
          --surface: #111118;
          --surface2: #18181F;
          --surface3: #22222C;
          --border: rgba(255,255,255,0.07);
          --border-hover: rgba(255,255,255,0.15);
          --text: #E8E8F0;
          --text-muted: #6B6B80;
          --text-dim: #9999AA;
          --radius: 12px;
          --font-display: 'DM Serif Display', Georgia, serif;
          --font-mono: 'DM Mono', monospace;
        }

        body {
          background: var(--bg);
          color: var(--text);
          font-family: var(--font-mono);
          min-height: 100vh;
          overflow-x: auto;
        }

        .app { min-height: 100vh; display: flex; flex-direction: column; }

        .header {
          padding: 28px 32px 20px;
          border-bottom: 1px solid var(--border);
          display: flex;
          align-items: center;
          gap: 24px;
          flex-wrap: wrap;
          position: sticky;
          top: 0;
          z-index: 100;
          background: rgba(10,10,15,0.92);
          backdrop-filter: blur(20px);
        }

        .logo { font-family: var(--font-display); font-size: 28px; color: var(--text); letter-spacing: -0.5px; flex-shrink: 0; }
        .logo span { font-style: italic; background: linear-gradient(135deg, #A78BFA, #F472B6); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }

        .header-controls { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; flex: 1; }

        .search-wrap { position: relative; flex: 1; min-width: 160px; max-width: 280px; }
        .search-wrap input {
          width: 100%; background: var(--surface2); border: 1px solid var(--border);
          border-radius: 8px; padding: 8px 12px 8px 34px; color: var(--text);
          font-family: var(--font-mono); font-size: 12px; outline: none; transition: border-color 0.2s;
        }
        .search-wrap input:focus { border-color: var(--border-hover); }
        .search-icon { position: absolute; left: 10px; top: 50%; transform: translateY(-50%); color: var(--text-muted); font-size: 13px; pointer-events: none; }

        .filter-pill {
          padding: 7px 12px; border-radius: 8px; border: 1px solid var(--border);
          background: var(--surface2); color: var(--text-muted); font-family: var(--font-mono);
          font-size: 11px; cursor: pointer; transition: all 0.15s; white-space: nowrap;
        }
        .filter-pill:hover { border-color: var(--border-hover); color: var(--text); }
        .filter-pill.active { background: var(--surface3); color: var(--text); border-color: var(--border-hover); }

        .btn-add-main {
          margin-left: auto; padding: 8px 18px;
          background: linear-gradient(135deg, #A78BFA, #F472B6);
          border: none; border-radius: 8px; color: white; font-family: var(--font-mono);
          font-size: 12px; font-weight: 500; cursor: pointer; display: flex;
          align-items: center; gap: 6px; transition: opacity 0.2s, transform 0.15s; flex-shrink: 0;
        }
        .btn-add-main:hover { opacity: 0.9; transform: translateY(-1px); }

        .stats {
          padding: 12px 32px; display: flex; gap: 20px;
          border-bottom: 1px solid var(--border); background: var(--surface); flex-wrap: wrap;
        }
        .stat { display: flex; align-items: center; gap: 8px; font-size: 11px; color: var(--text-muted); }
        .stat-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
        .stat-count { font-weight: 500; color: var(--text-dim); }

        .board {
          display: flex; gap: 16px; padding: 24px 32px 40px;
          flex: 1; min-width: 0; overflow-x: auto; align-items: flex-start;
        }

        .column {
          flex: 0 0 280px; display: flex; flex-direction: column;
          background: var(--surface); border-radius: var(--radius);
          border: 1px solid var(--border); overflow: hidden; transition: border-color 0.2s;
        }
        .column.drag-over { border-color: rgba(167,139,250,0.4); box-shadow: 0 0 0 1px rgba(167,139,250,0.2); }

        .col-header {
          padding: 16px 16px 12px; display: flex; align-items: center;
          justify-content: space-between; border-bottom: 1px solid var(--border);
          position: relative; overflow: hidden;
        }
        .col-accent-bar { position: absolute; top: 0; left: 0; right: 0; height: 2px; }
        .col-title { display: flex; align-items: center; gap: 8px; font-size: 11px; font-weight: 500; text-transform: uppercase; letter-spacing: 1.5px; color: var(--text-muted); }
        .col-count { background: var(--surface3); border: 1px solid var(--border); color: var(--text-dim); border-radius: 5px; padding: 2px 7px; font-size: 10px; font-weight: 500; margin-left: auto; margin-right: 8px; }
        .btn-col-add { background: none; border: none; color: var(--text-muted); cursor: pointer; width: 22px; height: 22px; border-radius: 5px; display: flex; align-items: center; justify-content: center; font-size: 16px; transition: background 0.15s, color 0.15s; }
        .btn-col-add:hover { background: var(--surface3); color: var(--text); }

        .col-tasks { padding: 10px; display: flex; flex-direction: column; gap: 8px; min-height: 80px; flex: 1; }

        .task-card {
          background: var(--surface2); border: 1px solid var(--border);
          border-radius: 10px; padding: 13px 14px; cursor: grab;
          transition: all 0.15s; position: relative; overflow: hidden;
        }
        .task-card:hover { border-color: var(--border-hover); transform: translateY(-1px); box-shadow: 0 6px 20px rgba(0,0,0,0.3); }
        .task-card:active { cursor: grabbing; }
        .task-card.dragging { opacity: 0.4; transform: scale(0.97); }

        .task-priority-stripe { position: absolute; left: 0; top: 0; bottom: 0; width: 3px; border-radius: 10px 0 0 10px; }
        .task-title { font-family: var(--font-mono); font-size: 13px; font-weight: 500; color: var(--text); margin-bottom: 5px; padding-left: 2px; line-height: 1.4; }
        .task-desc { font-size: 11px; color: var(--text-muted); line-height: 1.5; margin-bottom: 10px; padding-left: 2px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
        .task-tags { display: flex; gap: 5px; flex-wrap: wrap; margin-bottom: 10px; }
        .task-tag { font-size: 10px; padding: 2px 7px; border-radius: 4px; background: var(--surface3); border: 1px solid var(--border); color: var(--text-dim); font-weight: 500; }
        .task-footer { display: flex; align-items: center; justify-content: space-between; padding-left: 2px; }
        .task-time { font-size: 10px; color: var(--text-muted); }
        .task-priority-badge { font-size: 10px; padding: 2px 8px; border-radius: 20px; font-weight: 500; border: 1px solid; text-transform: uppercase; letter-spacing: 0.5px; }
        .task-edit-btn { background: none; border: none; color: var(--text-muted); cursor: pointer; font-size: 12px; padding: 2px 5px; border-radius: 4px; transition: background 0.15s, color 0.15s; }
        .task-edit-btn:hover { background: var(--surface3); color: var(--text); }

        .col-empty { text-align: center; padding: 24px 16px; color: var(--text-muted); font-size: 11px; opacity: 0.6; }

        .overlay {
          position: fixed; inset: 0; background: rgba(0,0,0,0.7);
          backdrop-filter: blur(4px); z-index: 200; display: flex;
          align-items: center; justify-content: center; padding: 20px;
          animation: fadeIn 0.15s ease;
        }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }

        .modal {
          background: var(--surface); border: 1px solid var(--border-hover);
          border-radius: 16px; width: 100%; max-width: 480px; padding: 28px;
          box-shadow: 0 24px 80px rgba(0,0,0,0.5); animation: slideUp 0.2s ease;
        }
        @keyframes slideUp { from { transform: translateY(12px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }

        .modal-title { font-family: var(--font-display); font-size: 22px; margin-bottom: 24px; color: var(--text); }
        .form-group { margin-bottom: 18px; }
        .form-label { display: block; font-size: 10px; text-transform: uppercase; letter-spacing: 1.5px; color: var(--text-muted); margin-bottom: 7px; font-weight: 500; }

        .form-input, .form-textarea, .form-select {
          width: 100%; background: var(--surface2); border: 1px solid var(--border);
          border-radius: 8px; padding: 10px 13px; color: var(--text);
          font-family: var(--font-mono); font-size: 13px; outline: none; transition: border-color 0.2s;
        }
        .form-input:focus, .form-textarea:focus, .form-select:focus { border-color: #A78BFA; }
        .form-textarea { resize: vertical; min-height: 80px; }

        .tags-grid { display: flex; flex-wrap: wrap; gap: 7px; }
        .tag-toggle { padding: 5px 12px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface2); color: var(--text-muted); font-family: var(--font-mono); font-size: 11px; cursor: pointer; transition: all 0.15s; }
        .tag-toggle.selected { border-color: #A78BFA; background: rgba(167,139,250,0.12); color: #A78BFA; }

        .priority-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 7px; }
        .priority-btn { padding: 7px 4px; border-radius: 7px; border: 1px solid var(--border); background: var(--surface2); color: var(--text-muted); font-family: var(--font-mono); font-size: 10px; cursor: pointer; transition: all 0.15s; text-align: center; text-transform: capitalize; }
        .priority-btn.selected { border-color: currentColor; font-weight: 500; }

        .modal-actions { display: flex; gap: 10px; margin-top: 24px; align-items: center; }
        .btn-save { flex: 1; padding: 11px; background: linear-gradient(135deg, #A78BFA, #F472B6); border: none; border-radius: 8px; color: white; font-family: var(--font-mono); font-size: 13px; font-weight: 500; cursor: pointer; transition: opacity 0.2s; }
        .btn-save:hover { opacity: 0.9; }
        .btn-save:disabled { opacity: 0.4; cursor: not-allowed; }
        .btn-cancel { padding: 11px 18px; background: var(--surface2); border: 1px solid var(--border); border-radius: 8px; color: var(--text-muted); font-family: var(--font-mono); font-size: 13px; cursor: pointer; transition: all 0.15s; }
        .btn-cancel:hover { border-color: var(--border-hover); color: var(--text); }
        .btn-delete { padding: 11px 18px; background: rgba(255,77,77,0.1); border: 1px solid rgba(255,77,77,0.3); border-radius: 8px; color: #FF4D4D; font-family: var(--font-mono); font-size: 13px; cursor: pointer; transition: all 0.15s; margin-right: auto; }
        .btn-delete:hover { background: rgba(255,77,77,0.2); }

        .notification {
          position: fixed; bottom: 28px; left: 50%; transform: translateX(-50%);
          background: var(--surface3); border: 1px solid var(--border-hover);
          border-radius: 8px; padding: 11px 20px; font-size: 12px; color: var(--text);
          z-index: 999; box-shadow: 0 8px 32px rgba(0,0,0,0.4); animation: notifIn 0.2s ease; white-space: nowrap;
        }
        @keyframes notifIn { from { opacity: 0; transform: translateX(-50%) translateY(8px); } to { opacity: 1; transform: translateX(-50%) translateY(0); } }

        .col-select { display: grid; grid-template-columns: repeat(3, 1fr); gap: 7px; }
        .col-btn { padding: 6px 4px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface2); color: var(--text-muted); font-family: var(--font-mono); font-size: 10px; cursor: pointer; transition: all 0.15s; text-align: center; }
        .col-btn.selected { border-color: #A78BFA; color: #A78BFA; background: rgba(167,139,250,0.1); }
      `}</style>

      <div className="app">
        <header className="header">
          <div className="logo">Flow<span>Board</span></div>
          <div className="header-controls">
            <div className="search-wrap">
              <span className="search-icon">⌕</span>
              <input
                placeholder="Search tasks..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            {PRIORITIES.map(p => (
              <button
                key={p}
                className={`filter-pill ${filterPriority === p ? "active" : ""}`}
                style={filterPriority === p ? { borderColor: PRIORITY_COLORS[p], color: PRIORITY_COLORS[p] } : {}}
                onClick={() => setFilterPriority(filterPriority === p ? null : p)}
              >
                {p}
              </button>
            ))}
            {TAGS.slice(0, 4).map(tag => (
              <button
                key={tag}
                className={`filter-pill ${filterTag === tag ? "active" : ""}`}
                onClick={() => setFilterTag(filterTag === tag ? null : tag)}
              >
                #{tag}
              </button>
            ))}
            <button className="btn-add-main" onClick={() => openAdd()}>
              + New Task
            </button>
          </div>
        </header>

        <div className="stats">
          {COLUMNS.map(col => (
            <div className="stat" key={col.id}>
              <div className="stat-dot" style={{ background: col.accent }} />
              <span>{col.label}</span>
              <span className="stat-count">{getColumnTasks(col.id).length}</span>
            </div>
          ))}
          <div className="stat" style={{ marginLeft: "auto" }}>
            <span style={{ color: "#A78BFA" }}>Total</span>
            <span className="stat-count">{filteredTasks.length}</span>
          </div>
        </div>

        <main className="board">
          {COLUMNS.map(col => {
            const colTasks = getColumnTasks(col.id);
            return (
              <div
                key={col.id}
                className={`column ${dragOver === col.id ? "drag-over" : ""}`}
                onDragOver={e => onDragOver(e, col.id)}
                onDrop={e => onDrop(e, col.id)}
                onDragLeave={() => setDragOver(null)}
              >
                <div className="col-header">
                  <div className="col-accent-bar" style={{ background: col.accent }} />
                  <div className="col-title" style={{ color: col.accent }}>{col.label}</div>
                  <span className="col-count">{colTasks.length}</span>
                  <button className="btn-col-add" onClick={() => openAdd(col.id)}>+</button>
                </div>
                <div className="col-tasks">
                  {colTasks.length === 0 && <div className="col-empty">Drop tasks here</div>}
                  {colTasks.map(task => (
                    <div
                      key={task.id}
                      className={`task-card ${dragging === task.id ? "dragging" : ""}`}
                      draggable
                      onDragStart={e => onDragStart(e, task)}
                      onDragEnd={onDragEnd}
                    >
                      <div className="task-priority-stripe" style={{ background: PRIORITY_COLORS[task.priority] }} />
                      <div className="task-title">{task.title}</div>
                      {task.desc && <div className="task-desc">{task.desc}</div>}
                      {task.tags.length > 0 && (
                        <div className="task-tags">
                          {task.tags.map(tag => <span key={tag} className="task-tag">#{tag}</span>)}
                        </div>
                      )}
                      <div className="task-footer">
                        <span className="task-time">{timeAgo(task.createdAt)}</span>
                        <span
                          className="task-priority-badge"
                          style={{ color: PRIORITY_COLORS[task.priority], borderColor: `${PRIORITY_COLORS[task.priority]}40` }}
                        >
                          {task.priority}
                        </span>
                        <button className="task-edit-btn" onClick={() => openEdit(task)}>✎</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </main>
      </div>

      {modal && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="modal">
            <div className="modal-title">{modal === "add" ? "New Task" : "Edit Task"}</div>

            <div className="form-group">
              <label className="form-label">Title</label>
              <input className="form-input" placeholder="What needs to be done?" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} autoFocus />
            </div>

            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" placeholder="Add details, context, or notes..." value={form.desc} onChange={e => setForm(f => ({ ...f, desc: e.target.value }))} />
            </div>

            <div className="form-group">
              <label className="form-label">Priority</label>
              <div className="priority-grid">
                {PRIORITIES.map(p => (
                  <button
                    key={p}
                    className={`priority-btn ${form.priority === p ? "selected" : ""}`}
                    style={form.priority === p ? { color: PRIORITY_COLORS[p], borderColor: PRIORITY_COLORS[p], background: `${PRIORITY_COLORS[p]}18` } : {}}
                    onClick={() => setForm(f => ({ ...f, priority: p }))}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Column</label>
              <div className="col-select">
                {COLUMNS.map(col => (
                  <button key={col.id} className={`col-btn ${form.column === col.id ? "selected" : ""}`} onClick={() => setForm(f => ({ ...f, column: col.id }))}>
                    {col.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Tags</label>
              <div className="tags-grid">
                {TAGS.map(tag => (
                  <button key={tag} className={`tag-toggle ${form.tags.includes(tag) ? "selected" : ""}`} onClick={() => toggleFormTag(tag)}>
                    #{tag}
                  </button>
                ))}
              </div>
            </div>

            <div className="modal-actions">
              {modal !== "add" && <button className="btn-delete" onClick={() => deleteTask(modal.id)}>Delete</button>}
              <button className="btn-cancel" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn-save" onClick={saveTask} disabled={!form.title.trim()}>
                {modal === "add" ? "Create Task" : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}

      {notification && <div className="notification">{notification}</div>}
    </>
  );
}