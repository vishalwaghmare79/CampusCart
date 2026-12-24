import mongoose from "mongoose";
import { findProductsByIds, searchProducts } from "../services/productSearch.js";
import { Product } from "../models/productSchema.Model.js";
import slugify from "slugify";
import cloudinary from "../config/cloudinary.js";
import dotenv from "dotenv";
dotenv.config();

export const createProductController = async (req, res) => {
  try {
    const { name, price, description, category, quantity, pickupPoint } = req.body;

    const file = req.file;
    const userId = req.user._id;

    switch (true) {
      case !name:
        return res.status(400).send({ error: "Name is required" });
      case !price:
        return res.status(400).send({ error: "Price is required" });
      case !description:
        return res.status(400).send({ error: "Description is required" });
      case !category:
        return res.status(400).send({ error: "Category is required" });
      case !quantity:
        return res.status(400).send({ error: "Quantity is required" });
      case !file:
        return res.status(400).send({ error: "Image is required" });
    }

    const image = {
      url: file.path,
      publicId: file.filename,
    };

    const product = new Product({
      name,
      description,
      price,
      category,
      quantity,
      image,
      pickupPoint,
      createdBy: userId,
    });

    await product.save();

    res.status(201).send({
      success: true,
      message: "Product created successfully!",
      product,
    });
  } catch (error) {
    console.error("Error while creating product:", error);
    res.status(500).send({
      success: false,
      message: "Error in creating product",
      error: error.message,
    });
  }
};

export const updateProductController = async (req, res) => {
  try {
      const { name, price, description, category, quantity, pickupPoint } = req.body;
      const file = req.file;
      const userId = req.user._id;
      const userRole = req.user.role;

      if (!name || !price || !description || !category || !quantity) {
          return res.status(400).send({ error: "All fields are required" });
      }

      const product = await Product.findById(req.params.id).select("createdBy image");
      if (!product) {
          return res.status(404).send({ success: false, message: "Product not found" });
      }

      if (userRole !== 1 && product.createdBy.toString() !== userId.toString()) {
          return res.status(403).send({
              success: false,
              message: "Unauthorized to update this product",
          });
      }

      let updatedImage = product.image;
      if (file) {
          // uploadImage has already sent the file to Cloudinary.
          updatedImage = { url: file.path, publicId: file.filename };
      }

      const updatedProduct = await Product.findByIdAndUpdate(
          req.params.id,
          {
              name,
              description,
              price,
              category,
              quantity,
              pickupPoint,
              image: updatedImage,
          },
          { returnDocument: "after", runValidators: true }
      );

      res.status(200).send({
          success: true,
          message: "Product updated successfully!",
          product: updatedProduct,
      });
  } catch (error) {
      console.error("Error while updating product:", error);
      res.status(500).send({
          success: false,
          message: "Error in updating product",
          error: error.message, 
      });
  }
};

// Public results may be reused briefly. A signed-in user's own items are left out, so theirs are private.
const setListingCache = (req, res) => {
  res.vary("Authorization");
  res.set("Cache-Control", req.user ? "private, no-store" : "public, max-age=30, stale-while-revalidate=300");
};

export const getProductController = async (req, res) => {
  if (req.query.ids !== undefined) {
    res.set("Cache-Control", "no-store");
    return res.json({ success: true, products: await findProductsByIds(req.query.ids) });
  }

  const scope = req.user ? { createdBy: { $ne: new mongoose.Types.ObjectId(req.user._id) } } : {};
  const result = await searchProducts(req.query, scope);
  setListingCache(req, res);
  res.json({ success: true, ...result });
};

export const deleteProductController = async (req, res) => {
  try {
    const userId = req.user._id;
    const userRole = req.user.role;
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).send({
        success: false,
        message: "Product not found",
      });
    }

    if (userRole !== 1 && product.createdBy.toString() !== userId.toString()) {
      return res.status(403).send({
        success: false,
        message: "Unauthorized to delete this product",
      });
    }

    if (product.image && product.image.publicId) {
      try {
        const publicId = product.image.publicId;
        await cloudinary.uploader.destroy(publicId);
      } catch (error) {
        console.error("Error deleting image from Cloudinary:", error);
      }
    }

    await Product.findByIdAndDelete(req.params.id);

    res.status(200).send({
      success: true,
      message: "Product deleted successfully",
    });
  } catch (error) {
    console.error("Error while deleting product:", error);
    res.status(500).send({
      success: false,
      message: "Error while deleting product",
      error,
    });
  }
};

// A seller's own listings, or every listing for an admin.
export const getUserProductsController = async (req, res) => {
  const isAdmin = req.user.role === 1;
  const result = await searchProducts(req.query, isAdmin ? {} : { createdBy: req.user._id }, { withSeller: isAdmin });
  res.json({ success: true, ...result });
};

export const getSingleProductController = async (req, res) => {
  try {
    const { productId } = req.params;

    const product = await Product.findOne({ _id: productId }).populate(
      "category"
    );

    res.status(200).send({
      success: true,
      message: "Product retrieved successfully",
      product,
    });
  } catch (error) {
    console.error("Error while retrieving product:", error);
    res.status(500).send({
      success: false,
      message: "Error in retrieving product",
      error,
    });
  }
};
