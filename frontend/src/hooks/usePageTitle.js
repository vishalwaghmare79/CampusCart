import { useEffect } from "react";

const usePageTitle = (title) => {
  useEffect(() => {
    document.title = title ? `${title} | CampusCart` : "CampusCart";
  }, [title]);
};

export default usePageTitle;
