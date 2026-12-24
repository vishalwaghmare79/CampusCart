import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import useAuth from "../hooks/useAuth";
import { deleteProduct, getUserProducts } from "../services/productService";
import { getErrorMessage } from "../utils/errors";
import { formatRupees } from "../utils/format";
import { imageUrl } from "../utils/images";
import PageHeader from "./PageHeader";
import { ButtonLink } from "./ui/Button";
import { ConfirmDialog } from "./ui/Dialog";
import Pagination from "./ui/Pagination";
import { EmptyState, Loading, LoadError } from "./ui/States";

const ManageProducts = () => {
  const { auth } = useAuth();
  const isAdmin = auth.user.role === 1;
  const editPath = `/${isAdmin ? "admin" : "user"}/dashboard/update-product`;
  const [params] = useSearchParams();
  const page = params.get("page") ?? "";
  const [state, setState] = useState({ status: "loading", products: [] });
  const [toDelete, setToDelete] = useState(null);

  const load = useCallback(async () => {
    setState({ status: "loading", products: [] });
    try {
      const result = await getUserProducts({ page }, auth.token);
      setState({ ...result, status: "ready" });
    } catch {
      setState({ status: "error", products: [] });
    }
  }, [auth.token, page]);

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = async () => {
    try {
      await deleteProduct(toDelete._id);
      toast.success("Listing deleted");
      load();
    } catch (error) {
      toast.error(getErrorMessage(error, "The listing could not be deleted."));
    }
  };

  const sellLink = <ButtonLink to="/user/dashboard/sell-product">Sell an item</ButtonLink>;

  return (
    <>
      <PageHeader title={isAdmin ? "All listings" : "My listings"} action={!isAdmin && sellLink} />

      {state.status === "loading" && <Loading />}
      {state.status === "error" && <LoadError onRetry={load}>Listings could not be loaded.</LoadError>}
      {state.status === "ready" && state.products.length === 0 && (
        <EmptyState title="No listings yet" action={!isAdmin && sellLink}>
          Items you list for sale will appear here.
        </EmptyState>
      )}

      <ul className="divide-y divide-line border-line has-[li]:border-y">
        {state.products.map((product) => (
          <li key={product._id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-4">
            <img
              src={imageUrl(product.image?.url, 160)}
              alt=""
              loading="lazy"
              className="size-16 shrink-0 rounded-lg bg-surface object-cover"
            />
            <div className="min-w-0 flex-1">
              <Link
                to={isAdmin ? `${editPath}/${product._id}` : `/products/productdetailspage/${product._id}`}
                className="block truncate font-medium underline-offset-4 hover:underline"
              >
                {product.name}
              </Link>
              <p className="text-sm text-muted">
                {product.quantity === 0 ? "Sold out" : `${product.quantity} in stock`}
                {product.category && `, ${product.category.name}`}
                {isAdmin && product.createdBy && `, sold by ${product.createdBy.name}`}
              </p>
            </div>
            <p className="font-semibold sm:w-24 sm:text-right">{formatRupees(product.price)}</p>
            <div className="flex w-full gap-1 pl-20 sm:w-auto sm:pl-0">
              <Link
                to={`${editPath}/${product._id}`}
                className="-ml-3 rounded-lg px-3 py-2 font-medium hover:bg-surface sm:ml-0"
              >
                Edit<span className="sr-only"> {product.name}</span>
              </Link>
              <button
                type="button"
                onClick={() => setToDelete(product)}
                className="rounded-lg px-3 py-2 font-medium text-danger hover:bg-danger-soft"
              >
                Delete<span className="sr-only"> {product.name}</span>
              </button>
            </div>
          </li>
        ))}
      </ul>
      <Pagination page={state.page} totalPages={state.totalPages} />

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete this listing?"
        confirmLabel="Delete listing"
        cancelLabel="Keep it"
        onConfirm={handleDelete}
        onClose={() => setToDelete(null)}
      >
        {toDelete?.name} will be removed from CampusCart. This cannot be undone.
      </ConfirmDialog>
    </>
  );
};

export default ManageProducts;
