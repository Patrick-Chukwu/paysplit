import type { ReactNode } from "react";

/** The three stacked list rows, the middle one picked out, that the designs show on every empty list. */
function EmptyListIllustration() {
  return (
    <svg viewBox="0 0 104 66" aria-hidden="true" className="h-16.5 w-26">
      <g className="fill-gray-50 stroke-gray-100">
        <rect x="41" y="0.5" width="62.5" height="17" rx="2" />
        <rect x="41" y="48.5" width="62.5" height="17" rx="2" />
      </g>
      <rect x="0.5" y="24.5" width="63" height="17" rx="2" className="fill-gray-150 stroke-gray-500" />
      <g className="fill-gray-800">
        <circle cx="50" cy="9" r="4.5" />
        <circle cx="9.5" cy="33" r="4.5" />
        <circle cx="50" cy="57" r="4.5" />
      </g>
      <g className="stroke-gray-150" strokeWidth="1">
        <path d="M59 6.5h22M59 11.5h38M59 54.5h22M59 59.5h38" />
      </g>
      <g className="stroke-gray-800" strokeWidth="1.2">
        <path d="M18 30.5h22M18 35.5h38" />
      </g>
    </svg>
  );
}

type EmptyStateProps = {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  /** The heading level that fits the surrounding outline. */
  headingLevel?: 2 | 3;
  /** Lets a section use the title as its accessible name. */
  titleId?: string;
};

/** The empty-list illustration, title, explanation and next action, as on the designs' empty screens. */
export function EmptyState({ title, description, action, headingLevel = 3, titleId }: EmptyStateProps) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-12 text-center">
      <EmptyListIllustration />
      <Heading id={titleId} className="mt-3 text-xl font-semibold text-blue-850">
        {title}
      </Heading>
      {description ? <p className="max-w-sm text-sm text-muted-foreground">{description}</p> : null}
      {action}
    </div>
  );
}
