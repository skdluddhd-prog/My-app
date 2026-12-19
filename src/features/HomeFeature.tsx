import { useEffect, useMemo, useState, type FormEvent } from "react";

type ProjectKind = "app" | "game" | "website";
type Project = {
  id: string;
  name: string;
  kind: ProjectKind;
  createdAt: string;
  updatedAt: string;
};

type View = "home" | "projects";

const STORAGE_KEY = "universal-creation-studio.projects.v1";

const kindLabels: Record<ProjectKind, string> = {
  app: "Mobile app",
  game: "Game",
  website: "Website"
};

const kindSymbols: Record<ProjectKind, string> = {
  app: "▣",
  game: "⌁",
  website: "⌘"
};

function readProjects(): Project[] {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) return [];
    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is Project =>
      typeof item === "object" &&
      item !== null &&
      typeof item.id === "string" &&
      typeof item.name === "string" &&
      (item.kind === "app" || item.kind === "game" || item.kind === "website") &&
      typeof item.createdAt === "string" &&
      typeof item.updatedAt === "string"
    );
  } catch {
    return [];
  }
}

function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "project-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
}

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
}

export default function HomeFeature() {
  const [projects, setProjects] = useState<Project[]>(readProjects);
  const [view, setView] = useState<View>("home");
  const [createOpen, setCreateOpen] = useState(false);
  const [aiInfoOpen, setAiInfoOpen] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [projectKind, setProjectKind] = useState<ProjectKind>("app");
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
    } catch {
      setNotice("Browser storage is unavailable. Projects will remain visible until this page is refreshed.");
    }
  }, [projects]);

  const orderedProjects = useMemo(
    () => [...projects].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [projects]
  );

  function openCreate(kind: ProjectKind = "app") {
    setProjectKind(kind);
    setProjectName("");
    setFormError("");
    setCreateOpen(true);
    setAiInfoOpen(false);
  }

  function submitProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = projectName.trim();
    if (!name) {
      setFormError("Enter a name for your project.");
      return;
    }
    if (name.length > 70) {
      setFormError("Project names must be 70 characters or fewer.");
      return;
    }

    const now = new Date().toISOString();
    const project: Project = {
      id: createId(),
      name,
      kind: projectKind,
      createdAt: now,
      updatedAt: now
    };
    setProjects(current => [project, ...current]);
    setCreateOpen(false);
    setView("projects");
    setNotice('"' + name + '" was saved in this browser.');
    setFormError("");
  }

  function deleteProject(project: Project) {
    const confirmed = window.confirm('Delete "' + project.name + '" from this browser?');
    if (!confirmed) return;
    setProjects(current => current.filter(item => item.id !== project.id));
    setNotice('"' + project.name + '" was removed from this browser.');
  }

  function renderProject(project: Project) {
    return (
      <article className="ucs-project-row" key={project.id}>
        <span className={"ucs-project-icon ucs-kind-" + project.kind} aria-hidden="true">{kindSymbols[project.kind]}</span>
        <div className="ucs-project-copy">
          <strong>{project.name}</strong>
          <span>{kindLabels[project.kind]} · Updated {formatDate(project.updatedAt)}</span>
        </div>
        <span className={"ucs-kind-pill ucs-kind-pill-" + project.kind}>{kindLabels[project.kind]}</span>
        <button className="ucs-icon-button" type="button" aria-label={"Delete " + project.name} onClick={() => deleteProject(project)} title="Delete project">
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M4 7h16" />
            <path d="M10 11v6" />
            <path d="M14 11v6" />
            <path d="M5 7l1 13h12l1-13" />
            <path d="M9 7V4h6v3" />
          </svg>
        </button>
      </article>
    );
  }

  return (
    <div className="ucs-app">
      <aside className="ucs-sidebar" aria-label="Main navigation">
        <a className="ucs-brand" href="#home" onClick={event => { event.preventDefault(); setView("home"); }} aria-label="Universal Creation Studio home">
          <span className="ucs-brand-mark" aria-hidden="true">∞</span>
          <span className="ucs-brand-copy"><strong>Universal Creation Studio</strong><small>CREATE · BUILD · IMAGINE</small></span>
        </a>
        <div className="ucs-nav-label">WORKSPACE</div>
        <nav className="ucs-nav">
          <button className={"ucs-nav-item" + (view === "home" ? " is-active" : "")} type="button" onClick={() => setView("home")} aria-current={view === "home" ? "page" : undefined}><span aria-hidden="true">⌂</span> Home</button>
          <button className={"ucs-nav-item" + (view === "projects" ? " is-active" : "")} type="button" onClick={() => setView("projects")} aria-current={view === "projects" ? "page" : undefined}><span aria-hidden="true">▦</span> Projects <span className="ucs-nav-count">{projects.length}</span></button>
        </nav>
        <div className="ucs-sidebar-bottom">
          <span className="ucs-storage-dot" aria-hidden="true" />
          <div><strong>Saved on this device</strong><small>Projects stay in this browser</small></div>
        </div>
      </aside>

      <main className="ucs-main">
        <header className="ucs-topbar">
          <div className="ucs-breadcrumb"><span>Workspace</span><span aria-hidden="true">/</span><strong>{view === "home" ? "Home" : "Projects"}</strong></div>
          <div className="ucs-topbar-actions"><span className="ucs-local-badge"><i aria-hidden="true" /> Local workspace</span><span className="ucs-avatar" aria-label="Creator profile">C</span></div>
        </header>

        <div className="ucs-content">
          {notice && <div className="ucs-notice" role="status"><span aria-hidden="true">✓</span><p>{notice}</p><button type="button" onClick={() => setNotice("")} aria-label="Dismiss notification">×</button></div>}

          {view === "home" ? (
            <>
              <section className="ucs-hero">
                <div>
                  <p className="ucs-eyebrow">YOUR CREATIVE WORKSPACE</p>
                  <h1>Hello, Creator.</h1>
                  <p className="ucs-hero-copy">Your ideas start here. Create a project, keep your work organised, and build one feature at a time.</p>
                </div>
                <div className="ucs-hero-art" aria-hidden="true"><span className="ucs-orbit ucs-orbit-one" /><span className="ucs-orbit ucs-orbit-two" /><span className="ucs-orbit-core">∞</span><span className="ucs-orbit-spark">✦</span></div>
              </section>

              <section className="ucs-quick-grid" aria-label="Quick actions">
                <button className="ucs-action-card ucs-action-primary" type="button" onClick={() => openCreate("app")}>
                  <span className="ucs-action-icon" aria-hidden="true">＋</span><span className="ucs-action-text"><strong>New Project</strong><small>Start an app, game or website</small></span><span className="ucs-action-arrow" aria-hidden="true">↗</span>
                </button>
                <button className="ucs-action-card ucs-action-ai" type="button" onClick={() => setAiInfoOpen(true)}>
                  <span className="ucs-action-icon" aria-hidden="true">✧</span><span className="ucs-action-text"><strong>AI Builder</strong><small>Plan and create with AI</small></span><span className="ucs-action-arrow" aria-hidden="true">↗</span>
                </button>
                <button className="ucs-action-card ucs-action-game" type="button" onClick={() => openCreate("game")}>
                  <span className="ucs-action-icon" aria-hidden="true">⌁</span><span className="ucs-action-text"><strong>Game Creator</strong><small>Start a game project</small></span><span className="ucs-action-arrow" aria-hidden="true">↗</span>
                </button>
                <button className="ucs-action-card ucs-action-open" type="button" onClick={() => setView("projects")}>
                  <span className="ucs-action-icon" aria-hidden="true">▤</span><span className="ucs-action-text"><strong>Open Project</strong><small>Find your saved projects</small></span><span className="ucs-action-arrow" aria-hidden="true">↗</span>
                </button>
              </section>

              <section className="ucs-section">
                <div className="ucs-section-heading"><div><p className="ucs-eyebrow">YOUR WORK</p><h2>Recent Projects</h2><p>Projects you create will appear here automatically.</p></div><button className="ucs-text-button" type="button" onClick={() => setView("projects")}>View all <span aria-hidden="true">→</span></button></div>
                {orderedProjects.length > 0 ? <div className="ucs-project-list">{orderedProjects.slice(0, 5).map(renderProject)}</div> : (
                  <div className="ucs-empty-state"><span className="ucs-empty-icon" aria-hidden="true">▧</span><strong>No projects yet</strong><p>Create your first project and it will appear here. Nothing is pre-filled with fake demo projects.</p><button className="ucs-button-primary" type="button" onClick={() => openCreate("app")}>Create your first project</button></div>
                )}
              </section>

              <section className="ucs-next-card">
                <div className="ucs-next-symbol" aria-hidden="true">✦</div>
                <div><p className="ucs-eyebrow">BUILT FOR REAL PROGRESS</p><h2>One feature at a time.</h2><p>Your project list is working locally now. AI generation, code editing, live preview, and build tools will be added as separate tested features—not shown as ready before they work.</p></div>
              </section>
            </>
          ) : (
            <section className="ucs-projects-page">
              <div className="ucs-page-heading"><div><p className="ucs-eyebrow">YOUR WORKSPACE</p><h1>Projects</h1><p>Manage projects saved in this browser.</p></div><button className="ucs-button-primary" type="button" onClick={() => openCreate("app")}>＋ New Project</button></div>
              {orderedProjects.length > 0 ? <div className="ucs-project-list">{orderedProjects.map(renderProject)}</div> : (
                <div className="ucs-empty-state ucs-empty-large"><span className="ucs-empty-icon" aria-hidden="true">▧</span><strong>No projects yet</strong><p>Projects you create will be listed here. They are stored locally in this browser.</p><button className="ucs-button-primary" type="button" onClick={() => openCreate("app")}>Create a project</button></div>
              )}
            </section>
          )}
        </div>
      </main>

      {aiInfoOpen && (
        <div className="ucs-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setAiInfoOpen(false); }}>
          <section className="ucs-modal" role="dialog" aria-modal="true" aria-labelledby="ucs-ai-dialog-title">
            <button className="ucs-modal-close" type="button" aria-label="Close AI Builder notice" onClick={() => setAiInfoOpen(false)}>×</button>
            <span className="ucs-modal-symbol ucs-modal-symbol-ai" aria-hidden="true">✧</span>
            <p className="ucs-eyebrow">AI BUILDER</p>
            <h2 id="ucs-ai-dialog-title">AI connection is not configured yet</h2>
            <p>This button does not send your text anywhere and no AI request has been made. The AI Builder will be added as a separate feature after its provider and secure key storage are chosen.</p>
            <button className="ucs-button-primary ucs-full-button" type="button" onClick={() => setAiInfoOpen(false)}>Got it</button>
          </section>
        </div>
      )}

      {createOpen && (
        <div className="ucs-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setCreateOpen(false); }}>
          <section className="ucs-modal" role="dialog" aria-modal="true" aria-labelledby="ucs-create-dialog-title">
            <button className="ucs-modal-close" type="button" aria-label="Close create project dialog" onClick={() => setCreateOpen(false)}>×</button>
            <span className="ucs-modal-symbol" aria-hidden="true">＋</span>
            <p className="ucs-eyebrow">START SOMETHING NEW</p>
            <h2 id="ucs-create-dialog-title">Create a project</h2>
            <p className="ucs-modal-intro">Give your work a name and choose its type. This creates a real project entry saved in this browser.</p>
            <form onSubmit={submitProject}>
              <label className="ucs-field-label" htmlFor="ucs-project-name">Project name</label>
              <input id="ucs-project-name" className="ucs-input" autoFocus maxLength={70} value={projectName} onChange={event => { setProjectName(event.target.value); setFormError(""); }} placeholder="e.g. My First App" />
              <label className="ucs-field-label" htmlFor="ucs-project-kind">Project type</label>
              <select id="ucs-project-kind" className="ucs-input" value={projectKind} onChange={event => setProjectKind(event.target.value as ProjectKind)}>
                <option value="app">Mobile app</option>
                <option value="game">Game</option>
                <option value="website">Website</option>
              </select>
              {formError && <p className="ucs-form-error" role="alert">{formError}</p>}
              <div className="ucs-modal-actions"><button className="ucs-button-secondary" type="button" onClick={() => setCreateOpen(false)}>Cancel</button><button className="ucs-button-primary" type="submit">Create Project</button></div>
            </form>
            <p className="ucs-privacy-note">Saved only in this browser for now. This is not cloud sync or a code editor yet.</p>
          </section>
        </div>
      )}
    </div>
  );
}
