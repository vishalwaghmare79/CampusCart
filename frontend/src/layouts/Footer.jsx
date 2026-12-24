import React from "react";
import { FaGithub, FaLinkedin, FaTwitter } from "react-icons/fa";

const SUPPORT_EMAIL = "waghmarevishal438@gmail.com";

const SOCIAL_LINKS = [
  { label: "LinkedIn", href: "https://www.linkedin.com/in/vishalwaghmare79", Icon: FaLinkedin },
  { label: "GitHub", href: "https://github.com/vishalwaghmare79", Icon: FaGithub },
  { label: "Twitter", href: "https://twitter.com/_vishalwaghmare", Icon: FaTwitter },
];

const Footer = () => (
  <footer className="bg-gray-800 text-white py-8">
    <div className="container mx-auto px-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div>
          <h4 className="text-lg font-semibold mb-4">Support</h4>
          <a href={`mailto:${SUPPORT_EMAIL}`} className="hover:text-gray-400 break-all">
            {SUPPORT_EMAIL}
          </a>
        </div>
        <div>
          <h4 className="text-lg font-semibold mb-4">Follow Us</h4>
          <div className="flex space-x-4 text-2xl">
            {SOCIAL_LINKS.map(({ label, href, Icon }) => (
              <a
                key={label}
                href={href}
                aria-label={label}
                target="_blank"
                rel="noreferrer"
                className="hover:text-gray-400"
              >
                <Icon aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>
      </div>
      <p className="mt-8 text-center text-sm text-gray-400">Developed and Designed by Vishal Waghmare</p>
    </div>
  </footer>
);

export default Footer;
