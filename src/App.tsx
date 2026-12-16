import { lazy, Suspense, useState } from "react";
import { FeatureBoundary } from "./FeatureBoundary";

const OverviewFeature = lazy(() => import("./features/OverviewFeature"));

export default function App() {
  const [active, setActive] = useState("overview");

  return (
    <div className="shell">
      <aside className="sidebar" aria-label="Main navigation">
        <a className="brand" href="#workspace" aria-label="My-app home">
          <span className="brand-mark">M</span>
          <span className="brand-copy"><strong>my-app</strong><small>WORKSPACE FOUNDATION</small></span>
        </a>
        <p className="nav-label">WORKSPACE</p>
        <nav>
          <button className={active === "overview" ? "nav-item active" : "nav-item"} onClick={() => setActive("overview")} aria-current={active === "overview" ? "page" : undefined}>
            <span aria-hidden="true">⌂</span> Overview <span className="nav-dot" />
          </button>
        </nav>
        <div className="sidebar-status"><span className="live-dot" /><div><strong>Foundation mode</strong><small>Product requirements pending</small></div></div>
      </aside>

      <main id="workspace" className="main">
        <header className="topbar">
          <div className="crumb">Workspace <span>/</span> <strong>Overview</strong></div>
          <div className="topbar-right"><span className="environment"><i /> Development foundation</span><span className="avatar">M</span></div>
        </header>
        <section className="content">
          <div className="hero">
            <div><p className="eyebrow">THE FOUNDATION</p><h1>A better place to build.</h1><p className="intro">A clean, modular starting point. Add real features deliberately; keep each one testable, recoverable, and independent where possible.</p></div>
            <span className="hero-tag">✳ &nbsp;Built for change</span>
          </div>
          <section className="notice" aria-label="Project status">
            <span className="notice-icon">✦</span><div><strong>Ready for feature development</strong><p>This is a clean starter foundation, not a claim that your final product features are already implemented.</p></div><span className="notice-label">FOUNDATION V1</span>
          </section>
          <div className="section-title"><div><h2>Workspace overview</h2><p>One application. Clear boundaries. Checks before release.</p></div><span>01 MODULE</span></div>
          <FeatureBoundary featureName="Overview">
            {active === "overview" ? <Suspense fallback={<div className="loading" role="status"><span className="spinner" />Loading module…</div>}><OverviewFeature /></Suspense> : null}
          </FeatureBoundary>
          <footer className="footer"><strong>MY-APP FOUNDATION</strong><span>New features should have a clear purpose and acceptance tests.</span></footer>
        </section>
      </main>
    </div>
  );
}
