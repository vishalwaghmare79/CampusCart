const AuthLayout = ({ title, children, footer }) => (
  <div className="page flex justify-center py-12 sm:py-20">
    <div className="w-full max-w-sm">
      <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
      <div className="mt-6">{children}</div>
      {footer && <p className="mt-8 border-t border-line pt-6 text-muted">{footer}</p>}
    </div>
  </div>
);

export const authLinkClass = "font-medium text-accent underline-offset-4 hover:underline";

export default AuthLayout;
