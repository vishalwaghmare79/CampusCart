import { ButtonLink } from "../components/ui/Button";
import { EmptyState } from "../components/ui/States";
import usePageTitle from "../hooks/usePageTitle";

const Unauthorized = () => {
  usePageTitle("No access");
  return (
    <div className="page py-16">
      <EmptyState
        heading="h1"
        title="You do not have access to this page"
        action={<ButtonLink to="/">Go to home</ButtonLink>}
      >
        It is only for CampusCart admins.
      </EmptyState>
    </div>
  );
};

export default Unauthorized;
