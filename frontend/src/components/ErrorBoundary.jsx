import { Component } from "react";

/**
 * Catches render-time errors anywhere in the tree so a single bad component
 * can never leave the visitor staring at a blank page.
 *
 * Why this exists
 * ---------------
 * A crash during render unmounts React's ENTIRE tree, so one unexpected value
 * — an API that answered with HTML instead of JSON, a field that is `null`
 * where an array was expected — took the whole site down with no visible
 * message. That is exactly what produced the "loads for a second, then goes
 * blank" report.
 *
 * Errors are still logged loudly to the console; they just no longer destroy
 * the page. The fallback offers a reload, since the usual cause is a transient
 * bad response.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    // Keep this visible: a silent boundary would hide real bugs.
    // eslint-disable-next-line no-console
    console.error("[ErrorBoundary]", error, info?.componentStack);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <div className="min-h-screen grid place-items-center px-6">
        <div className="glass rounded-2xl p-8 max-w-lg text-center">
          <h1 className="text-xl font-semibold mb-3">Something went wrong</h1>
          <p className="text-sm opacity-80 mb-6">
            This part of the page could not be displayed. Reloading usually
            fixes it.
          </p>
          <pre className="text-left text-xs opacity-60 bg-black/20 rounded-lg p-3 mb-6 overflow-auto max-h-40">
            {String(error?.message || error)}
          </pre>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-full px-6 py-2.5 font-medium bg-white/10 hover:bg-white/20 transition"
          >
            Reload
          </button>
        </div>
      </div>
    );
  }
}
