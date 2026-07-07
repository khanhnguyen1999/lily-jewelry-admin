"use client";

import { Component, type ReactNode } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
}

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed py-16 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-destructive/10">
            <AlertTriangle className="size-6 text-destructive" />
          </div>
          <div>
            <p className="font-medium">{this.props.fallbackTitle ?? "Đã xảy ra lỗi"}</p>
            <p className="mt-1 max-w-md text-sm text-muted-foreground">{this.state.error.message}</p>
          </div>
          <Button variant="outline" onClick={() => this.setState({ error: null })}>
            <RotateCcw className="size-4" /> Thử lại
          </Button>
        </div>
      );
    }
    return this.props.children;
  }
}
