import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import { ImagePlus } from "lucide-react";
import useAuth from "../hooks/useAuth";
import { getAllCategories } from "../services/categoryService";
import { createProduct, getProductById, updateProduct } from "../services/productService";
import { getErrorMessage } from "../utils/errors";
import { imageUrl } from "../utils/images";
import PageHeader from "./PageHeader";
import { Button } from "./ui/Button";
import { Field } from "./ui/Field";
import { Loading, LoadError } from "./ui/States";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const EMPTY = { name: "", description: "", price: "", quantity: "1", category: "", pickupPoint: "" };

// Creates a listing, or edits the one in the address.
const ProductForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { auth } = useAuth();
  const [status, setStatus] = useState("loading");
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    setStatus("loading");
    Promise.all([getAllCategories(), id ? getProductById(id, auth.token) : null])
      .then(([categoryResult, productResult]) => {
        if (!current) return;
        const product = productResult?.product;
        if (id && !product) throw new Error("Listing not found");
        setCategories(categoryResult.categories);
        setForm(
          product
            ? {
                name: product.name,
                description: product.description,
                price: String(product.price),
                quantity: String(product.quantity),
                category: product.category?._id ?? "",
                pickupPoint: product.pickupPoint ?? "",
              }
            : EMPTY,
        );
        setPreview(imageUrl(product?.image?.url, 600) ?? "");
        setImage(null);
        setStatus("ready");
      })
      .catch(() => current && setStatus("error"));
    return () => {
      current = false;
    };
  }, [id, auth.token, attempt]);

  const update = (key) => (event) => setForm((values) => ({ ...values, [key]: event.target.value }));

  const handleImage = (event) => {
    const file = event.target.files[0];
    if (!file) return;
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("Choose a photo smaller than 5 MB.");
      event.target.value = "";
      return;
    }
    setImage(file);
    setPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!id && !image) {
      toast.error("Add a photo of your item.");
      return;
    }
    const data = new FormData();
    Object.entries(form).forEach(([key, value]) => data.append(key, value));
    if (image) data.append("image", image);

    setBusy(true);
    try {
      await (id ? updateProduct(id, data) : createProduct(data));
      toast.success(id ? "Listing updated" : "Your item is listed");
      navigate(`/${auth.user.role === 1 ? "admin" : "user"}/dashboard/manage-products`);
    } catch (error) {
      toast.error(getErrorMessage(error, "Your listing could not be saved. Please try again."));
      setBusy(false);
    }
  };

  const title = id ? "Edit listing" : "Sell an item";

  if (status !== "ready") {
    return (
      <>
        <PageHeader title={title} />
        {status === "loading" ? (
          <Loading />
        ) : (
          <LoadError onRetry={() => setAttempt((value) => value + 1)}>This form could not be loaded.</LoadError>
        )}
      </>
    );
  }

  return (
    <>
      <PageHeader title={title} />
      <form onSubmit={handleSubmit} className="max-w-xl space-y-6">
        <div>
          <span className="mb-1.5 block text-sm font-medium">Photo</span>
          <label className="relative grid aspect-[4/3] cursor-pointer place-items-center overflow-hidden rounded-xl border border-dashed border-muted/50 bg-surface text-center hover:border-ink has-focus-visible:outline-2 has-focus-visible:outline-accent">
            {preview ? (
              <>
                <img src={preview} alt="Your item" className="size-full object-cover" />
                <span className="absolute bottom-3 rounded-md bg-raised px-3 py-1.5 text-sm font-medium">
                  Change photo
                </span>
              </>
            ) : (
              <span className="flex flex-col items-center gap-2 p-6">
                <ImagePlus size={28} strokeWidth={1.5} aria-hidden="true" />
                <span className="font-medium">Add a photo</span>
                <span className="text-sm text-muted">JPEG, PNG or WebP, up to 5 MB</span>
              </span>
            )}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleImage}
              aria-label="Item photo"
              className="sr-only"
            />
          </label>
        </div>

        <Field label="Item name" value={form.name} onChange={update("name")} maxLength={120} required />
        <Field label="Category" as="select" value={form.category} onChange={update("category")} required>
          <option value="" disabled>
            Choose a category
          </option>
          {categories.map((category) => (
            <option key={category._id} value={category._id}>
              {category.name}
            </option>
          ))}
        </Field>
        <Field
          label="Description"
          hint="Mention its age, condition and anything that does not work."
          as="textarea"
          rows={5}
          value={form.description}
          onChange={update("description")}
          required
        />
        <div className="grid grid-cols-2 gap-4">
          <Field
            label="Price (₹)"
            type="number"
            inputMode="decimal"
            min="1"
            step="0.01"
            value={form.price}
            onChange={update("price")}
            required
          />
          <Field
            label="Quantity"
            type="number"
            inputMode="numeric"
            min={id ? "0" : "1"}
            step="1"
            value={form.quantity}
            onChange={update("quantity")}
            required
          />
        </div>
        <Field
          label="Pickup place (optional)"
          hint="For example, Library main gate. You confirm the time after a sale."
          maxLength={120}
          value={form.pickupPoint}
          onChange={update("pickupPoint")}
        />
        <Button type="submit" disabled={busy} className="w-full sm:w-auto sm:px-10">
          {busy ? "Saving..." : id ? "Save changes" : "List item"}
        </Button>
      </form>
    </>
  );
};

export default ProductForm;
