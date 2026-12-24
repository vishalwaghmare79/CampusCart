import { ButtonLink } from "../components/ui/Button";
import { EmptyState } from "../components/ui/States";
import usePageTitle from "../hooks/usePageTitle";

const NotFound = () => {
  usePageTitle("Page not found");
  return (
    <div className="page py-16">
      <EmptyState heading="h1" title="Page not found" action={<ButtonLink to="/">Go to home</ButtonLink>}>
        The link may be old, or the page may have moved.
      </EmptyState>
    </div>
  );
};

export default NotFound;
