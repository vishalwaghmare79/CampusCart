import PageHeader from "../components/PageHeader";
import { Button } from "../components/ui/Button";
import useAuth from "../hooks/useAuth";
import { authLinkClass } from "../layouts/AuthLayout";
import { Link } from "react-router-dom";

const Profile = () => {
  const { auth, logout } = useAuth();
  const { name, email, phone, address } = auth.user;
  const details = [
    ["Name", name],
    ["Email", email],
    ["Phone", phone],
    ["Address", address],
  ].filter(([, value]) => value);

  return (
    <>
      <PageHeader title="Profile" />
      <dl className="max-w-xl divide-y divide-line border-y border-line">
        {details.map(([label, value]) => (
          <div key={label} className="grid gap-1 py-4 sm:grid-cols-[8rem_1fr]">
            <dt className="text-muted">{label}</dt>
            <dd className="break-words font-medium">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-6 flex flex-wrap items-center gap-6">
        <Button variant="secondary" onClick={logout}>
          Log out
        </Button>
        <Link to="/forgot-password" className={authLinkClass}>
          Change password
        </Link>
      </div>
    </>
  );
};

export default Profile;
