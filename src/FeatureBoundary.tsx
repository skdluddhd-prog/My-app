import { Component, type ErrorInfo, type ReactNode } from "react";

type Props = { children: ReactNode; featureName: string };
type State = { error: Error | null };

export class FeatureBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Feature render failure", {
      feature: this.props.featureName,
      message: error.message,
      componentStack: info.componentStack
    });
  }

  private retry = () => this.setState({ error: null });

  render() {
    if (this.state.error) {
      return (
        <section className="feature-error" role="alert">
          <span className="error-mark">!</span>
          <div>
            <p className="eyebrow">MODULE INTERRUPTED</p>
            <h3>{this.props.featureName} could not be displayed</h3>
            <p>This module failed to render. Other independently rendered areas can remain available.</p>
            <details><summary>Technical details</summary><pre>{this.state.error.message}</pre></details>
            <button className="retry-button" onClick={this.retry} type="button">Try this module again</button>
          </div>
        </section>
      );
    }
    return this.props.children;
  }
}
