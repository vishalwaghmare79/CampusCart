import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import mongoose from "mongoose";
import request from "supertest";
import { MongoMemoryServer } from "mongodb-memory-server";

process.env.JWT_SECRET_KEY = "test-only-secret";
process.env.RAZORPAY_KEY_ID = "rzp_test_dummy";
process.env.RAZORPAY_KEY_SECRET = "test-only-razorpay-secret";

const { createApp } = await import("../src/app.js");
const { razorpayInstance } = await import("../src/config/razorpay.js");
const { mailer } = await import("../src/helpers/authHelper.js");
const { User } = await import("../src/models/UserSchema.Model.js");
const { Product } = await import("../src/models/productSchema.Model.js");
const { Order } = await import("../src/models/orderSchema.Model.js");
const { Wishlist } = await import("../src/models/wishlistSchema.Model.js");

const API = "/api/v1";
const PASSWORD = "correct-horse";
let mongo;
let app;
let lastOTP;
let charged;

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await Promise.all([User.init(), Order.init()]);
  app = createApp({ authLimit: 1000, resetLimit: 1000 });
  mailer.sendOTP = async (email, otp) => {
    lastOTP = otp;
  };
  razorpayInstance.orders.create = async ({ amount }) => {
    charged = amount;
    return { id: `order_${crypto.randomUUID()}`, amount, currency: "INR" };
  };
});

after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

beforeEach(async () => {
  await Promise.all([User, Product, Order, Wishlist].map((model) => model.deleteMany({})));
  lastOTP = undefined;
  charged = undefined;
});

const post = (path, body, token) => {
  const call = request(app).post(API + path).send(body);
  return token ? call.set("Authorization", token) : call;
};
const login = (email, password = PASSWORD) => post("/auth/login", { email, password });
const signUp = async (email) => {
  await post("/auth/register", { name: "Student", email, password: PASSWORD }).expect(201);
  return (await login(email).expect(200)).body.token;
};
const addProduct = (fields = {}) =>
  Product.create({
    name: "Calculator",
    description: "Works well",
    price: 499.5,
    quantity: 3,
    category: new mongoose.Types.ObjectId(),
    createdBy: new mongoose.Types.ObjectId(),
    ...fields,
  });
const sign = (orderId, paymentId = "pay_1") => ({
  razorpay_order_id: orderId,
  razorpay_payment_id: paymentId,
  razorpay_signature: crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest("hex"),
});
const checkout = async (token, product, quantity = 1) =>
  (await post("/order/create-order", { items: [{ productId: product.id, quantity }] }, token).expect(201))
    .body.order.id;

test("register never returns the password hash", async () => {
  const res = await post("/auth/register", { name: "A", email: "a@test.dev", password: PASSWORD }).expect(201);
  assert.ok(!JSON.stringify(res.body).includes("$2"));
  assert.equal(res.body.user.password, undefined);
});

test("register rejects short passwords, duplicates and self-assigned admin", async () => {
  await post("/auth/register", { name: "A", email: "a@test.dev", password: "short" }).expect(400);
  await post("/auth/register", { name: "A", email: "a@test.dev", password: PASSWORD, role: 1 }).expect(201);
  await post("/auth/register", { name: "A", email: "A@test.dev", password: PASSWORD }).expect(400);
  assert.equal((await User.findOne({ email: "a@test.dev" })).role, 0);
});

test("login gives the same answer for unknown email and wrong password", async () => {
  await signUp("a@test.dev");
  const wrong = await login("a@test.dev", "wrong-password").expect(401);
  const unknown = await login("nobody@test.dev").expect(401);
  assert.deepEqual(wrong.body, unknown.body);
  await post("/auth/login", { email: { $ne: null }, password: PASSWORD }).expect(400);
});

test("a password cannot be reset without the OTP", async () => {
  await signUp("a@test.dev");
  const attack = (otp) =>
    post("/auth/reset-password/new-password", { email: "a@test.dev", password: "hacked-password", otp });

  await attack(undefined).expect(400);
  await post("/auth/reset-password", { email: "a@test.dev" }).expect(200);
  await attack(undefined).expect(400);
  await attack({ $ne: null }).expect(400);
  await login("a@test.dev", "hacked-password").expect(401);
  await login("a@test.dev").expect(200);
});

test("a valid OTP resets the password once and ends old sessions", async () => {
  const oldToken = await signUp("a@test.dev");
  // Token times have one-second precision, so the reset must fall in a later second.
  await new Promise((resolve) => setTimeout(resolve, 1100));
  await post("/auth/reset-password", { email: "a@test.dev" }).expect(200);
  const otp = lastOTP;
  assert.notEqual((await User.findOne({ email: "a@test.dev" })).otp, otp);

  await post("/auth/reset-password/verify", { email: "a@test.dev", otp }).expect(200);
  const body = { email: "a@test.dev", otp, password: "brand-new-password" };
  await post("/auth/reset-password/new-password", body).expect(200);
  await post("/auth/reset-password/new-password", body).expect(400);

  await login("a@test.dev").expect(401);
  const { token } = (await login("a@test.dev", "brand-new-password").expect(200)).body;
  await request(app).get(`${API}/order/get-order`).set("Authorization", oldToken).expect(401);
  await request(app).get(`${API}/order/get-order`).set("Authorization", token).expect(200);
});

test("an OTP stops working after five wrong guesses", async () => {
  await signUp("a@test.dev");
  await post("/auth/reset-password", { email: "a@test.dev" }).expect(200);
  const wrong = lastOTP === "111111" ? "222222" : "111111";
  for (let i = 0; i < 5; i++) {
    await post("/auth/reset-password/verify", { email: "a@test.dev", otp: wrong }).expect(400);
  }
  await post("/auth/reset-password/verify", { email: "a@test.dev", otp: lastOTP }).expect(400);
});

test("password reset does not reveal which emails are registered", async () => {
  await signUp("a@test.dev");
  const known = await post("/auth/reset-password", { email: "a@test.dev" }).expect(200);
  const unknown = await post("/auth/reset-password", { email: "nobody@test.dev" }).expect(200);
  assert.deepEqual(known.body, unknown.body);
});

test("auth routes are rate limited", async () => {
  const limited = createApp({ authLimit: 2, resetLimit: 2 });
  const attempt = () =>
    request(limited).post(`${API}/auth/login`).send({ email: "x@test.dev", password: PASSWORD });
  await attempt().expect(401);
  await attempt().expect(401);
  await attempt().expect(429);
});

test("the server sets the price, not the browser", async () => {
  const token = await signUp("a@test.dev");
  const product = await addProduct();
  await post("/order/create-order", { total: 1 }).expect(401);
  await post("/order/create-order", { total: 1 }, token).expect(400);

  const res = await post(
    "/order/create-order",
    { total: 1, items: [{ productId: product.id, quantity: 2, price: 1 }] },
    token
  ).expect(201);
  assert.equal(charged, 99900);
  assert.equal(res.body.order.amount, 99900);
});

test("invalid quantities and out-of-stock items are rejected", async () => {
  const token = await signUp("a@test.dev");
  const product = await addProduct({ quantity: 1 });
  const order = (items) => post("/order/create-order", { items }, token);
  for (const quantity of [0, -1, 1.5, "2"]) {
    await order([{ productId: product.id, quantity }]).expect(400);
  }
  await order([{ productId: String(new mongoose.Types.ObjectId()), quantity: 1 }]).expect(400);
  await order([{ productId: product.id, quantity: 1 }, { productId: product.id, quantity: 1 }]).expect(409);
  assert.equal(charged, undefined);
});

test("a paid order reduces stock once, even if verification repeats", async () => {
  const token = await signUp("a@test.dev");
  const product = await addProduct();
  const payment = sign(await checkout(token, product, 2));

  await Promise.all([1, 2, 3].map(() => post("/order/verify-payment", payment, token).expect(200)));
  assert.equal((await Product.findById(product.id)).quantity, 1);

  const { body } = await request(app).get(`${API}/order/get-order`).set("Authorization", token).expect(200);
  assert.equal(body.data.length, 1);
  assert.equal(body.data[0].total, 999);
  assert.equal(body.data[0].status, "Order Placed");
});

test("forged signatures and other people's orders are rejected", async () => {
  const buyer = await signUp("a@test.dev");
  const other = await signUp("b@test.dev");
  const payment = sign(await checkout(buyer, await addProduct()));

  await post("/order/verify-payment", { ...payment, razorpay_signature: "0".repeat(64) }, buyer).expect(400);
  await post("/order/verify-payment", payment, other).expect(404);

  const { body } = await request(app).get(`${API}/order/get-order`).set("Authorization", buyer).expect(200);
  assert.deepEqual(body.data, []);
});

test("if the last item sells out first, the order is marked for refund", async () => {
  const [first, second] = [await signUp("a@test.dev"), await signUp("b@test.dev")];
  const product = await addProduct({ quantity: 1 });
  const paymentA = sign(await checkout(first, product), "pay_a");
  const paymentB = sign(await checkout(second, product), "pay_b");

  await post("/order/verify-payment", paymentA, first).expect(200);
  await post("/order/verify-payment", paymentB, second).expect(409);
  await post("/order/verify-payment", paymentB, second).expect(409);
  assert.equal((await Product.findById(product.id)).quantity, 0);
  assert.equal(await Order.countDocuments({ status: "Refund Due" }), 1);
});

test("a user cannot delete someone else's wishlist item", async () => {
  const [owner, other] = [await signUp("a@test.dev"), await signUp("b@test.dev")];
  const product = await addProduct();
  const { body } = await post("/wishlist/add-wishlist", { productId: product.id }, owner).expect(201);
  const remove = (token) =>
    request(app).delete(`${API}/wishlist/remove-wishlist/${body.newWishlistItem._id}`).set("Authorization", token);
  await remove(other).expect(404);
  await remove(owner).expect(200);
});

test("search treats special characters as plain text", async () => {
  await addProduct({ name: "C++ book" });
  await addProduct({ name: "Lamp" });
  const search = async (word) =>
    (await request(app).get(`${API}/product/search/${encodeURIComponent(word)}`).expect(200)).body.data.length;
  assert.equal(await search("c++"), 1);
  assert.equal(await search(".*"), 0);
});
