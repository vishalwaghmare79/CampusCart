import usePageTitle from "../hooks/usePageTitle";

const PageHeader = ({ title, action }) => {
  usePageTitle(title);
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
      {action}
    </div>
  );
};

export default PageHeader;
