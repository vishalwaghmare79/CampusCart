import React from "react";
import { FaHeart, FaShoppingCart, FaTrash } from "react-icons/fa";
import { toast } from "react-toastify";
import useCart from "../hooks/useCart";
import { Link } from "react-router-dom";

const ProductCard = ({
  name,
  pickupPoint,
  quantity,
  image,
  _id,
  price,
  category,
  isWishlist = false, 
  onAddToWishlist, 
  onRemove, 
}) => {
  const soldOut = quantity === 0;
  const { addToCart } = useCart();

  const handleAddToCart = () => {
    if (addToCart({ _id, name, price, image, category }, quantity)) {
      toast.success(`${name} added to cart!`);
    } else {
      toast.info("Your cart already has all the available stock.");
    }
  };

  const handleWishlistClick = () => {
    if (isWishlist) {
      onRemove();
    } else {
      onAddToWishlist();
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow duration-300 p-4 relative">
      <img
        src={image?.url}
        alt={name}
        className="w-full h-48 object-cover rounded-lg mb-4"
      />

      <div className="flex items-center justify-between mb-2">
        <h3 className="text-lg font-semibold text-gray-800">{name}</h3>
        <button
          onClick={handleWishlistClick} 
          className="p-2 text-gray-500 hover:text-red-500 transition-colors duration-300"
        >
          {isWishlist ? (
            <FaTrash className="w-5 h-5" /> 
          ) : (
            <FaHeart className="w-5 h-5" /> 
          )}
        </button>
      </div>

      <p className="text-gray-600">{price} ₹</p>
      <p className="text-sm text-gray-500">{category?.name}</p>

      <p className="text-sm mt-2">
        {soldOut ? (
          <span className="text-red-600">Sold out</span>
        ) : (
          <span className="text-gray-600">Campus pickup{pickupPoint ? `: ${pickupPoint}` : ""}</span>
        )}
      </p>

      <div className="mt-4 flex gap-2">
        <Link
          to={`/products/productdetailspage/${_id}`}
          className="w-1/2 py-2 px-4 text-blue-500 border border-blue-500 rounded-lg hover:bg-blue-100 transition"
        >
          View Details
        </Link>
        <button
          onClick={handleAddToCart}
          className={`w-1/2 flex items-center justify-center gap-2 py-2 px-4 rounded-lg transition-colors duration-300 ${
            soldOut
              ? "bg-gray-300 text-gray-500 cursor-not-allowed"
              : "bg-blue-500 text-white hover:bg-blue-600"
          }`}
          disabled={soldOut}
        >
          <FaShoppingCart className="w-5 h-5" />
          Add to Cart
        </button>
      </div>
    </div>
  );
};

export default ProductCard;
