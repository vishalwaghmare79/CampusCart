const LINKS = [
  { label: "Contact support", href: "mailto:waghmarevishal438@gmail.com" },
  { label: "GitHub", href: "https://github.com/vishalwaghmare79" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/vishalwaghmare79" },
];

const Footer = () => (
  <footer className="on-dark mt-20 bg-accent pb-20 text-white md:pb-0">
    <div className="page flex flex-col gap-4 py-8 text-sm text-white/85 sm:flex-row sm:items-center sm:justify-between">
      <p>CampusCart, built by Vishal Waghmare</p>
      <ul className="flex flex-wrap gap-x-6 gap-y-2">
        {LINKS.map(({ label, href }) => (
          <li key={label}>
            <a href={href} className="inline-block py-1 underline-offset-4 hover:text-white hover:underline">
              {label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  </footer>
);

export default Footer;
