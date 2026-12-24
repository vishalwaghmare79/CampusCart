import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import mongoose from "mongoose";
import request from "supertest";
import { MongoMemoryReplSet } from "mongodb-memory-server";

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
const { Sale } = await import("../src/models/saleSchema.Model.js");
const { Ledger } = await import("../src/models/ledgerSchema.Model.js");
const { getBalances } = await import("../src/services/ledgerService.js");
const { completeSale } = await import("../src/services/saleService.js");

const API = "/api/v1";
const PASSWORD = "correct-horse";
let mongo;
let app;
let lastOTP;
let charged;

before(async () => {
  mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(mongo.getUri());
  await Promise.all([User, Product, Order, Wishlist, Sale, Ledger].map((model) => model.init()));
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
  await Promise.all([User, Product, Order, Wishlist, Sale, Ledger].map((model) => model.deleteMany({})));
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

const get = (path, token) => request(app).get(API + path).set("Authorization", token);
const userId = async (email) => (await User.findOne({ email }))._id;

// Signs up a buyer and a seller, and pays for one of the seller's items.
const paidSale = async ({ price = 1000, quantity = 1 } = {}) => {
  const [buyer, seller] = [await signUp("buyer@test.dev"), await signUp("seller@test.dev")];
  const product = await addProduct({
    price,
    pickupPoint: "Main gate",
    createdBy: await userId("seller@test.dev"),
  });
  await post("/order/verify-payment", sign(await checkout(buyer, product, quantity)), buyer).expect(200);
  const sale = (await get("/order/get-order", buyer).expect(200)).body.data[0].sales[0];
  return { buyer, seller, product, sale, code: sale.handoverCode };
};
const wrongCode = (code) => (code === "000000" ? "000001" : "000000");
const ledgerTotal = async () => Object.values(await getBalances()).reduce((sum, value) => sum + value, 0);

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
  assert.equal(await Sale.countDocuments(), 1);
  assert.equal((await getBalances())["refunds-due"], -49950);
  assert.equal(await ledgerTotal(), 0);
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

const browse = async (query = "", token) => {
  const call = request(app).get(`${API}/product/get-products${query}`);
  return (await (token ? call.set("Authorization", token) : call).expect(200)).body;
};
const namesOf = (body) => body.products.map((product) => product.name);

test("search treats special characters as plain text", async () => {
  await addProduct({ name: "C++ book" });
  await addProduct({ name: "Lamp" });
  assert.equal((await browse("?q=c%2B%2B")).totalProducts, 1);
  assert.equal((await browse("?q=.*")).totalProducts, 0);
  assert.equal((await browse("?q[$ne]=x")).totalProducts, 2);
});

test("products are paged without gaps or repeats, with sold-out items last", async () => {
  await addProduct({ name: "Gone", quantity: 0 });
  for (let i = 0; i < 24; i++) await addProduct({ name: `Item ${i}` });

  const pages = [await browse("?page=1"), await browse("?page=2"), await browse("?page=3")];
  assert.deepEqual(pages.map((page) => page.products.length), [12, 12, 1]);
  assert.equal(pages[0].totalPages, 3);
  assert.equal(new Set(pages.flatMap(namesOf)).size, 25);
  assert.equal(pages[0].products[0].name, "Item 23");
  assert.deepEqual(namesOf(pages[2]), ["Gone"]);

  assert.equal((await browse("?page=99")).page, 3);
  assert.equal((await browse("?page=-1&limit=abc")).products.length, 12);
  assert.equal((await browse("?limit=1000")).products.length, 25);
});

test("products can be filtered by category and sorted by price", async () => {
  const category = new mongoose.Types.ObjectId();
  await addProduct({ name: "Mid", price: 50, category });
  await addProduct({ name: "Low", price: 10, category });
  await addProduct({ name: "High", price: 90, category });
  await addProduct({ name: "Other", price: 1 });
  assert.deepEqual(namesOf(await browse(`?category=${category}&sort=low`)), ["Low", "Mid", "High"]);
  assert.deepEqual(namesOf(await browse(`?category=${category}&sort=high`)), ["High", "Mid", "Low"]);
  assert.equal((await browse("?category=not-an-id")).totalProducts, 0);
});

test("listings include the category name, and the seller's name only for an admin", async () => {
  await signUp("seller@test.dev");
  const token = await signUp("admin@test.dev");
  await User.updateOne({ email: "admin@test.dev" }, { role: 1 });
  const createdBy = await userId("seller@test.dev");
  const { insertedId } = await mongoose.connection.collection("categories").insertOne({ name: "Books", slug: "books" });
  await addProduct({ name: "Old", createdBy });
  await addProduct({ name: "New", createdBy, category: insertedId });

  const [first, second] = (await browse()).products;
  assert.deepEqual(first.category, { _id: String(insertedId), name: "Books" });
  assert.equal(first.createdBy, String(createdBy));
  assert.equal(second.category, null);

  const { body } = await get("/product/user-products", token).expect(200);
  assert.deepEqual(body.products[0].createdBy, { _id: String(createdBy), name: "Student" });
});

test("sellers do not see their own items when browsing, and only theirs in My listings", async () => {
  const seller = await signUp("seller@test.dev");
  await addProduct({ name: "Mine", createdBy: await userId("seller@test.dev") });
  await addProduct({ name: "Theirs" });
  assert.deepEqual(namesOf(await browse("", seller)), ["Theirs"]);
  const { body } = await get("/product/user-products", seller).expect(200);
  assert.deepEqual(namesOf(body), ["Mine"]);
});

test("only public results may be cached", async () => {
  const token = await signUp("a@test.dev");
  const guest = await request(app).get(`${API}/product/get-products`);
  const member = await get("/product/get-products", token);
  assert.match(guest.headers["cache-control"], /public/);
  assert.match(guest.headers.vary, /Authorization/);
  assert.match(member.headers["cache-control"], /no-store/);
});

test("a cart can refresh its items by ID", async () => {
  const [a, b] = [await addProduct({ name: "A" }), await addProduct({ name: "B" })];
  await addProduct({ name: "C" });
  assert.deepEqual(namesOf(await browse(`?ids=${a.id},${b.id},bad`)).sort(), ["A", "B"]);
  assert.deepEqual(namesOf(await browse("?ids=")), []);
});

test("the seller is paid, less the 5% fee, only after entering the buyer's code", async () => {
  const { seller, product, sale, code } = await paidSale();
  assert.match(code, /^\d{6}$/);

  let { body } = await get("/sale", seller).expect(200);
  assert.deepEqual(body.earnings, { available: 0, held: 95000 });
  assert.equal(body.sales[0].buyerName, "Student");
  assert.equal(body.sales[0].pickup.place, "Main gate");

  await post(`/sale/${sale._id}/complete`, { code: wrongCode(code) }, seller).expect(400);
  await post(`/sale/${sale._id}/complete`, { code }, seller).expect(200);
  await post(`/sale/${sale._id}/complete`, { code }, seller).expect(409);

  body = (await get("/sale", seller).expect(200)).body;
  assert.deepEqual(body.earnings, { available: 95000, held: 0 });
  assert.equal(body.sales[0].status, "Completed");

  const balances = await getBalances();
  assert.equal(balances.received, 100000);
  assert.equal(balances["platform-fees"], -5000);
  assert.equal(balances.held, 0);
  assert.equal(await ledgerTotal(), 0);
  assert.equal((await Product.findById(product.id)).quantity, 2);
});

test("the seller is never shown the handover code", async () => {
  const { seller, code } = await paidSale();
  const res = await get("/sale", seller).expect(200);
  assert.ok(!res.text.includes(code));
  assert.ok(!res.text.includes("handoverCode"));
});

test("the buyer and strangers cannot complete, cancel or change a seller's sale", async () => {
  const { buyer, sale, code } = await paidSale();
  const stranger = await signUp("stranger@test.dev");
  const pickup = { place: "Library gate", at: new Date(Date.now() + 86400000).toISOString() };
  const put = (token) => request(app).put(`${API}/sale/${sale._id}/pickup`).set("Authorization", token).send(pickup);

  for (const token of [buyer, stranger]) {
    await post(`/sale/${sale._id}/complete`, { code }, token).expect(404);
    await put(token).expect(404);
  }
  await post(`/sale/${sale._id}/cancel`, {}, stranger).expect(404);
  assert.equal((await Sale.findById(sale._id)).status, "Awaiting Handover");
});

test("five wrong codes lock the handover for 24 hours", async () => {
  const { seller, sale, code } = await paidSale();
  const attempt = (value) => post(`/sale/${sale._id}/complete`, { code: value }, seller);
  await Promise.all(Array.from({ length: 5 }, () => attempt(wrongCode(code)).expect(400)));
  await attempt(code).expect(429);

  await Sale.updateOne({ _id: sale._id }, { codeWindowStart: new Date(Date.now() - 25 * 60 * 60 * 1000) });
  await attempt(code).expect(200);
});

test("cancelling returns the stock and records the full refund", async () => {
  const { buyer, seller, product, sale, code } = await paidSale({ quantity: 2 });
  assert.equal((await Product.findById(product.id)).quantity, 1);
  await post(`/sale/${sale._id}/cancel`, {}, buyer).expect(200);
  await post(`/sale/${sale._id}/cancel`, {}, buyer).expect(409);
  await post(`/sale/${sale._id}/complete`, { code }, seller).expect(409);

  assert.equal((await Product.findById(product.id)).quantity, 3);
  const balances = await getBalances();
  assert.equal(balances["refunds-due"], -200000);
  assert.equal(balances.held, 0);
  const { body } = await get("/sale", seller).expect(200);
  assert.deepEqual(body.earnings, { available: 0, held: 0 });
  assert.equal(body.sales[0].cancelledBy, "buyer");
});

test("if both happen together, a sale is either completed or cancelled, never both", async () => {
  const { buyer, seller, sale, code } = await paidSale();
  const results = await Promise.all([
    post(`/sale/${sale._id}/complete`, { code }, seller),
    post(`/sale/${sale._id}/cancel`, {}, buyer),
  ]);
  assert.deepEqual(results.map((res) => res.status).sort(), [200, 409]);
  assert.equal(await Ledger.countDocuments(), 2);
  assert.equal(await ledgerTotal(), 0);
});

test("if recording the money fails, the sale is not completed", async () => {
  const { sale } = await paidSale();
  // Takes the unique key, so the real entry cannot be written.
  const lines = [{ account: "a", amount: 1 }, { account: "b", amount: -1 }];
  await Ledger.create({ key: `release:${sale._id}`, type: "release", order: new mongoose.Types.ObjectId(), lines });
  await assert.rejects(completeSale(sale._id));
  assert.equal((await Sale.findById(sale._id)).status, "Awaiting Handover");
});

test("ledger entries that do not add up are refused", async () => {
  const lines = [{ account: "a", amount: 100 }, { account: "b", amount: -99 }];
  const entry = { key: "x", type: "payment", order: new mongoose.Types.ObjectId(), lines };
  await assert.rejects(Ledger.create(entry), /add up to zero/);
});

test("one payment for two sellers creates two separate sales", async () => {
  const buyer = await signUp("buyer@test.dev");
  const [first, second] = [await signUp("one@test.dev"), await signUp("two@test.dev")];
  const a = await addProduct({ price: 499.5, createdBy: await userId("one@test.dev") });
  const b = await addProduct({ price: 99.99, createdBy: await userId("two@test.dev") });
  const items = [a, b].map((product) => ({ productId: product.id, quantity: 1 }));
  const { order } = (await post("/order/create-order", { items }, buyer).expect(201)).body;
  await post("/order/verify-payment", sign(order.id), buyer).expect(200);

  const [one, two] = [(await get("/sale", first)).body.sales, (await get("/sale", second)).body.sales];
  assert.deepEqual([one.length, two.length], [1, 1]);
  assert.deepEqual([one[0].amount, two[0].amount], [49950, 9999]);
  for (const sale of [one[0], two[0]]) assert.equal(sale.fee + sale.sellerAmount, sale.amount);
  assert.equal((await getBalances()).received, order.amount);

  const codes = (await get("/order/get-order", buyer)).body.data[0].sales.map((sale) => sale.handoverCode);
  await post(`/sale/${one[0]._id}/complete`, { code: codes[codes.length - 1] }, second).expect(404);
});

test("the seller sets a pickup that the buyer can see", async () => {
  const { buyer, seller, sale } = await paidSale();
  const put = (body) => request(app).put(`${API}/sale/${sale._id}/pickup`).set("Authorization", seller).send(body);
  const at = new Date(Date.now() + 86400000).toISOString();
  await put({ place: "x", at }).expect(400);
  await put({ place: "Library gate", at: "not a date" }).expect(400);
  await put({ place: "Library gate", at: new Date(Date.now() - 1000).toISOString() }).expect(400);
  await put({ place: "Library gate", at }).expect(200);
  const { body } = await get("/order/get-order", buyer).expect(200);
  assert.deepEqual(body.data[0].sales[0].pickup, { place: "Library gate", at });
});

test("a seller cannot buy their own item", async () => {
  const seller = await signUp("seller@test.dev");
  const product = await addProduct({ createdBy: await userId("seller@test.dev") });
  await post("/order/create-order", { items: [{ productId: product.id, quantity: 1 }] }, seller).expect(400);
});

test("security headers let Razorpay open its payment popup", async () => {
  const res = await request(app).get(`${API}/product/get-products`).expect(200);
  assert.equal(res.headers["cross-origin-opener-policy"], "same-origin-allow-popups");
  assert.equal(res.headers["x-content-type-options"], "nosniff");
});

test("a login for a deleted account is rejected as expired", async () => {
  const token = await signUp("a@test.dev");
  await User.deleteOne({ email: "a@test.dev" });
  await get("/order/get-order", token).expect(401);
});
