import express from 'express'
import {
  createProductController,
  deleteProductController,
  getProductController,
  getSingleProductController,
  getUserProductsController,
  updateProductController,
} from '../controllers/productController.js';
import { requireSignIn, verifyLogin } from '../middlewares/authMiddleware.js';
import { upload, uploadImage } from '../middlewares/uploadImage.js';
const router = express.Router();

router.post('/create-product', requireSignIn, upload.single("image"), uploadImage, createProductController); // create product

router.put('/update-product/:id', requireSignIn, upload.single('image'), uploadImage, updateProductController); // update product

router.get('/get-products',verifyLogin, getProductController); // search and page through products

router.delete('/delete-product/:id', requireSignIn, deleteProductController); // delete product

router.get('/get-product/:productId', getSingleProductController); // get single product

router.get('/user-products',requireSignIn, getUserProductsController); // get products by user

export const productRoutes = router;
