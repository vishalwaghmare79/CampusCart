import { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import PageHeader from "../components/PageHeader";
import { Button } from "../components/ui/Button";
import { ConfirmDialog, Dialog } from "../components/ui/Dialog";
import { Field } from "../components/ui/Field";
import { EmptyState, Loading, LoadError } from "../components/ui/States";
import { createCategory, deleteCategory, getAllCategories, updateCategory } from "../services/categoryService";
import { getErrorMessage } from "../utils/errors";
import { imageUrl } from "../utils/images";

const CategoryForm = ({ category, onSaved }) => {
  const [name, setName] = useState(category?.name ?? "");
  const [image, setImage] = useState(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const data = new FormData();
    data.append("name", name);
    if (image) data.append("image", image);
    setBusy(true);
    try {
      await (category ? updateCategory(category._id, data) : createCategory(data));
      toast.success(category ? "Category updated" : "Category added");
      onSaved();
    } catch (error) {
      toast.error(getErrorMessage(error, "The category could not be saved."));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mt-5 space-y-5">
      <Field label="Name" value={name} onChange={(event) => setName(event.target.value)} maxLength={60} required />
      <Field
        label={category ? "New photo (optional)" : "Photo"}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(event) => setImage(event.target.files[0])}
        required={!category}
      />
      <Button type="submit" disabled={busy} className="w-full">
        {busy ? "Saving..." : category ? "Save changes" : "Add category"}
      </Button>
    </form>
  );
};

const ManageCategory = () => {
  const [state, setState] = useState({ status: "loading", categories: [] });
  // null when closed, {} for a new category, or the category being edited.
  const [editing, setEditing] = useState(null);
  const [toDelete, setToDelete] = useState(null);

  const load = useCallback(async () => {
    try {
      const { categories } = await getAllCategories();
      setState({ status: "ready", categories });
    } catch {
      setState({ status: "error", categories: [] });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = async () => {
    try {
      await deleteCategory(toDelete._id);
      toast.success("Category deleted");
      await load();
    } catch (error) {
      toast.error(getErrorMessage(error, "The category could not be deleted."));
    }
  };

  return (
    <>
      <PageHeader title="Categories" action={<Button onClick={() => setEditing({})}>Add category</Button>} />

      {state.status === "loading" && <Loading />}
      {state.status === "error" && <LoadError onRetry={load}>Categories could not be loaded.</LoadError>}
      {state.status === "ready" && state.categories.length === 0 && (
        <EmptyState title="No categories yet">Sellers need at least one category to list an item.</EmptyState>
      )}

      <ul className="divide-y divide-line border-line has-[li]:border-y">
        {state.categories.map((category) => (
          <li key={category._id} className="flex items-center gap-4 py-4">
            <img
              src={imageUrl(category.image?.url, 160)}
              alt=""
              className="size-14 shrink-0 rounded-lg bg-surface object-cover"
            />
            <p className="min-w-0 flex-1 font-medium">{category.name}</p>
            <button
              type="button"
              onClick={() => setEditing(category)}
              className="rounded-lg px-3 py-2 font-medium hover:bg-surface"
            >
              Edit<span className="sr-only"> {category.name}</span>
            </button>
            <button
              type="button"
              onClick={() => setToDelete(category)}
              className="rounded-lg px-3 py-2 font-medium text-danger hover:bg-danger-soft"
            >
              Delete<span className="sr-only"> {category.name}</span>
            </button>
          </li>
        ))}
      </ul>

      <Dialog
        open={Boolean(editing)}
        title={editing?._id ? "Edit category" : "Add category"}
        onClose={() => setEditing(null)}
      >
        <CategoryForm
          category={editing?._id ? editing : null}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
        <Button variant="quiet" className="mt-2 w-full" onClick={() => setEditing(null)}>
          Cancel
        </Button>
      </Dialog>

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete this category?"
        confirmLabel="Delete category"
        cancelLabel="Keep it"
        onConfirm={handleDelete}
        onClose={() => setToDelete(null)}
      >
        Items in {toDelete?.name} will stay listed without a category. This cannot be undone.
      </ConfirmDialog>
    </>
  );
};

export default ManageCategory;
