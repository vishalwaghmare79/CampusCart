import { Link } from "react-router-dom";
import { buttonStyles } from "./buttonStyles";

export const Button = ({ variant, className, type = "button", ...props }) => (
  <button type={type} className={buttonStyles(variant, className)} {...props} />
);

export const ButtonLink = ({ variant, className, ...props }) => (
  <Link className={buttonStyles(variant, className)} {...props} />
);
