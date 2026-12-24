import { Button } from "./Button";

export const Loading = ({ label = "Loading" }) => (
  <div role="status" className="flex min-h-60 items-center justify-center gap-3 text-muted">
    <span className="size-5 animate-spin rounded-full border-2 border-line border-t-accent" aria-hidden="true" />
    {label}...
  </div>
);

export const LoadError = ({ children, onRetry }) => (
  <div role="alert" className="rounded-xl border border-line bg-raised px-6 py-12 text-center">
    <p>{children}</p>
    <Button variant="secondary" className="mt-5" onClick={onRetry}>
      Try again
    </Button>
  </div>
);

// Pass heading="h1" when this is the only thing on the page.
export const EmptyState = ({ title, children, action, heading: Heading = "h2" }) => (
  <div className="rounded-xl border border-line bg-raised px-6 py-14 text-center">
    <Heading className="text-lg font-semibold">{title}</Heading>
    {children && <p className="mx-auto mt-2 max-w-md text-muted">{children}</p>}
    {action && <div className="mt-6">{action}</div>}
  </div>
);
