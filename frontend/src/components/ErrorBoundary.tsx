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
        <div className="relative min-h-screen bg-[#f4ede1] text-[#153d39] flex items-center justify-center px-6 overflow-hidden">
          {/* Layered emerald & champagne-gold ambient glows */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-28 -left-24 w-[28rem] h-[28rem] rounded-full bg-[#153d39]/[0.09] blur-[120px]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -right-20 w-[30rem] h-[30rem] rounded-full bg-[#c99d3e]/[0.16] blur-[120px]"
          />

          <div className="relative max-w-md w-full rounded-3xl border border-[#d6c7ac] bg-[#faf6ef]/95 p-2 shadow-[0_24px_60px_rgba(21,61,57,0.12)] backdrop-blur-2xl">
            {/* Inner double-rule gold frame */}
            <div className="relative rounded-2xl border border-[#c99d3e]/30 bg-gradient-to-b from-[#fffdf9]/95 to-[#f5ede0]/85 px-7 py-9 text-center">
              {/* Decorative corner ticks */}
              <span className="pointer-events-none absolute top-2.5 left-2.5 w-3 h-3 border-t border-l border-[#a87a24]/55" />
              <span className="pointer-events-none absolute top-2.5 right-2.5 w-3 h-3 border-t border-r border-[#a87a24]/55" />
              <span className="pointer-events-none absolute bottom-2.5 left-2.5 w-3 h-3 border-b border-l border-[#a87a24]/55" />
              <span className="pointer-events-none absolute bottom-2.5 right-2.5 w-3 h-3 border-b border-r border-[#a87a24]/55" />

              <div className="w-16 h-16 mx-auto mb-5 rounded-full bg-gradient-to-br from-[#184440] to-[#112f2c] border border-[#c99d3e]/55 shadow-[0_10px_26px_rgba(21,61,57,0.22)] flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-[#e8c568]" />
              </div>

              <p className="text-[10px] font-body font-semibold uppercase tracking-[0.3em] text-[#7A5312] mb-2">
                Aurum Atelier
              </p>
              <h1 className="font-display text-3xl md:text-4xl font-medium text-[#153d39] mb-2">
                Something went wrong
              </h1>

              <div className="flex items-center justify-center gap-2 my-4">
                <span className="h-px w-10 bg-[#d6c7ac]" />
                <span className="w-1.5 h-1.5 rotate-45 bg-[#c99d3e]" />
                <span className="h-px w-10 bg-[#d6c7ac]" />
              </div>

              <p className="text-sm text-[#58635f] font-body mb-7 leading-relaxed">
                {this.state.errorMessage}
              </p>

              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <button
                  type="button"
                  onClick={this.handleReload}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl skeuo-gold-btn text-xs font-body font-semibold uppercase tracking-[0.16em]"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Reload App
                </button>
                <button
                  type="button"
                  onClick={this.handleGoHome}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-[#153d39]/25 bg-[#fffdf9]/90 text-[#153d39] hover:bg-[#153d39] hover:text-[#faf5ec] hover:border-[#153d39] text-xs font-body font-semibold uppercase tracking-[0.16em] transition-all duration-200"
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
