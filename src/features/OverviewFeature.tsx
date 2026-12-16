export default function OverviewFeature() {
  return (
    <div className="feature-grid">
      <article className="feature-card featured">
        <div className="card-top"><span className="card-symbol violet">◇</span><span className="card-label">ARCHITECTURE</span></div>
        <h3>Small, clear boundaries.</h3>
        <p>Each substantial feature should own its UI, state, validation, failure handling, and tests. Shared code stays small and intentional.</p>
        <div className="card-foot"><i className="dot violet-dot" /> Foundation pattern</div>
      </article>
      <article className="feature-card">
        <div className="card-top"><span className="card-symbol green">✓</span><span className="card-label">QUALITY GATES</span></div>
        <h3>Prove before release.</h3>
        <p>Type checking, linting, tests, and a production build should pass before a change is accepted.</p>
        <div className="card-foot"><i className="dot amber-dot" /> CI workflow included</div>
      </article>
      <article className="feature-card">
        <div className="card-top"><span className="card-symbol amber">↗</span><span className="card-label">GROWTH</span></div>
        <h3>Add only what is needed.</h3>
        <p>No pretend integrations or unused services. Backend, accounts, AI APIs, and data storage stay unconfigured until requirements are known.</p>
        <div className="card-foot"><i className="dot muted-dot" /> Requirements pending</div>
      </article>
      <article className="feature-card wide">
        <span className="wide-symbol">✳</span><div><span className="card-label">IMPORTANT DISTINCTION</span><h3>Isolation reduces blast radius. Tests catch regressions.</h3><p>A boundary contains many render errors, but not every asynchronous failure, shared-code defect, or browser crash. Each feature must handle its own API and event failures, and the whole app still needs regression tests.</p></div>
      </article>
    </div>
  );
}
