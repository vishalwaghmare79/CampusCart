// Asks Cloudinary for a compressed image at the size being shown. Other addresses are left alone.
export const imageUrl = (url, width) =>
  url
    ?.replace(/^http:\/\/res\.cloudinary\.com/, "https://res.cloudinary.com")
    .replace("/image/upload/", `/image/upload/f_auto,q_auto,c_limit,w_${width}/`);
