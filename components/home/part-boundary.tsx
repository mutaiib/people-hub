"use client";

import { Component, startTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { HOME_TEXT } from "@/components/home/text";
import { COMMON_TEXT } from "@/components/people/text";

type Props = { children: ReactNode; onRetry: () => void };

class Boundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  // In one transition, so the part is drawn again only once the fresh page has arrived.
  retry = () =>
    startTransition(() => {
      this.props.onRetry();
      this.setState({ failed: false });
    });

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert">
        <EmptyState
          title={HOME_TEXT.partError}
          headingLevel={3}
          actions={<Button label={COMMON_TEXT.tryAgain} onClick={this.retry} />}
        />
      </div>
    );
  }
}

/** Catches a failure in one part of Home, so the other parts stay on screen. */
export function PartBoundary({ children }: { children: ReactNode }) {
  const router = useRouter();
  return <Boundary onRetry={() => router.refresh()}>{children}</Boundary>;
}
