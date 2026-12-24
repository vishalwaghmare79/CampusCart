import { Link, useSearchParams } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";

const box = "grid h-11 min-w-11 place-items-center rounded-lg px-2 font-medium";

// First, last and the pages around the current one, with null marking a gap.
const pagesToShow = (page, total) => {
  const pages = Array.from({ length: total }, (_, index) => index + 1).filter(
    (number) => number === 1 || number === total || Math.abs(number - page) <= 1,
  );
  return pages.flatMap((number, index) => (index && number - pages[index - 1] > 1 ? [null, number] : [number]));
};

// The page number lives in the address, so it can be shared and the back button works.
const Pagination = ({ page, totalPages }) => {
  const [params] = useSearchParams();
  if (totalPages <= 1) return null;

  const linkTo = (number) => {
    const next = new URLSearchParams(params);
    if (number === 1) next.delete("page");
    else next.set("page", number);
    return { search: next.toString() };
  };

  const step = (number, label, Icon) =>
    number < 1 || number > totalPages ? (
      <span className={`${box} opacity-30`} aria-hidden="true">
        <Icon size={20} />
      </span>
    ) : (
      <Link to={linkTo(number)} aria-label={label} className={`${box} hover:bg-surface`}>
        <Icon size={20} aria-hidden="true" />
      </Link>
    );

  return (
    <nav aria-label="Pages" className="mt-12 flex items-center justify-center gap-1">
      {step(page - 1, "Previous page", ChevronLeft)}
      {pagesToShow(page, totalPages).map((number, index) =>
        number === null ? (
          <span key={`gap-${index}`} className="px-1 text-muted" aria-hidden="true">
            …
          </span>
        ) : (
          <Link
            key={number}
            to={linkTo(number)}
            aria-label={`Page ${number}`}
            aria-current={number === page ? "page" : undefined}
            className={`${box} ${number === page ? "bg-accent text-white" : "hover:bg-surface"}`}
          >
            {number}
          </Link>
        ),
      )}
      {step(page + 1, "Next page", ChevronRight)}
    </nav>
  );
};

export default Pagination;
