import { Component, type ErrorInfo, type ReactNode } from "react";

export class ErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; error?: Error }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("ErrorBoundary caught:", error, info);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-4 min-h-[400px]">
          <div className="text-2xl font-medium text-[#f2e7d5]">Application Recovery</div>
          <p className="text-sm text-[#86868b] max-w-md">
            {this.state.error?.message || "An unexpected render issue occurred."}
          </p>
          <button
            onClick={() => {
              this.setState({ hasError: false });
              window.location.reload();
            }}
            className="px-5 py-2.5 bg-[#fcd386] text-[#1d1d1f] font-semibold text-sm rounded-xl cursor-pointer hover:opacity-90"
          >
            Reload Convene
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
