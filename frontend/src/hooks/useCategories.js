import { useEffect, useState } from "react";
import { getAllCategories } from "../services/categoryService";

// Categories only help people narrow things down, so pages still work if they fail to load.
const useCategories = () => {
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    let active = true;
    getAllCategories()
      .then((res) => active && res?.success && setCategories(res.categories))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return categories;
};

export default useCategories;
