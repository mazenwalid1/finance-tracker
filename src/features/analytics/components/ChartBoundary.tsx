import { Component, Suspense, type ReactNode } from "react";

const message = "flex h-72 items-center justify-center text-sm text-faint";

/** Keeps the rest of the page working while a chart loads or if it fails to. */
export class ChartBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      return (
        <p role="alert" className={message}>
          This chart could not load. Refresh the page to try again.
        </p>
      );
    }
    return (
      <Suspense fallback={<p className={message}>Loading chart…</p>}>
        {this.props.children}
      </Suspense>
    );
  }
}
