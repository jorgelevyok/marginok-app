import { SearchX } from "lucide-react";
import type { ReactNode } from "react";
import { EmptyState } from "./EmptyState";

interface NoResultsStateProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export function NoResultsState({
  title,
  description,
  action,
}: NoResultsStateProps) {
  return (
    <EmptyState
      icon={SearchX}
      title={title}
      description={description}
      action={action}
    />
  );
}
