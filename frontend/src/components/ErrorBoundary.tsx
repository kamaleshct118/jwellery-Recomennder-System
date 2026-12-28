import React from "react";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || "An unexpected interface error occurred.",
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("ErrorBoundary caught an error:", error, info);
  }

  handleReload = () => {
    this.setState({ hasError: false, errorMessage: "" });
    window.location.reload();
  };

  handleGoHome = () => {
    this.setState({ hasError: false, errorMessage: "" });
    window.location.href = "/";
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="relative min-h-screen bg-[#CBC9BC] text-[#0C261B] flex items-center justify-center px-5 sm:px-6 overflow-hidden">
          {/* Layered malachite & royal amber ambient glows */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-28 -left-24 w-[28rem] h-[28rem] rounded-full bg-[#0C261B]/[0.07] blur-[120px]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -right-20 w-[30rem] h-[30rem] rounded-full bg-[#9B6200]/[0.1] blur-[120px]"
          />

          <div className="relative max-w-md w-full rounded-3xl border border-[#A6A493] bg-[#C0BEB0] p-2 shadow-[0_24px_60px_rgba(8,26,18,0.16)]">
            <div className="relative rounded-2xl border border-[#A6A493]/75 bg-[#D5D3C7] px-6 sm:px-7 py-8 sm:py-9 text-center">
              <div className="w-14 h-14 sm:w-16 sm:h-16 mx-auto mb-5 rounded-full bg-gradient-to-br from-[#103224] to-[#081A12] border border-[#C99D3E]/55 shadow-[0_10px_26px_rgba(12,38,27,0.25)] flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-[#E8C568]" />
              </div>

              <p className="text-[10px] font-body font-semibold uppercase tracking-[0.3em] text-[#9B6200] mb-2">
                Aurum
              </p>
              <h1 className="font-display text-3xl md:text-4xl font-medium text-[#0C261B] mb-2">
                Something went wrong
              </h1>

              <div className="gold-rule max-w-[140px] mx-auto my-4" />

              <p className="text-sm text-[#2C3A33] font-body mb-7 leading-relaxed break-words">
                {this.state.errorMessage}
              </p>

              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <button
                  type="button"
                  onClick={this.handleReload}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl skeuo-gold-btn text-xs font-body font-semibold uppercase tracking-[0.16em]"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Reload App
                </button>
                <button
                  type="button"
                  onClick={this.handleGoHome}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl border border-[#0C261B] bg-[#0C261B] text-[#FAF5EC] hover:bg-[#103224] text-xs font-body font-semibold uppercase tracking-[0.16em] transition-[background-color,transform] duration-200 ease-out active:scale-[0.97]"
                >
                  <Home className="w-3.5 h-3.5" />
                  Go Home
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
