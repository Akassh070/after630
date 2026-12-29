/**
 * Stands in for Cashfree and MongoDB while Playwright runs, so the tests never
 * touch a real account. Started by playwright.config.ts.
 *
 * The fake payment page (/checkout) has one button per outcome. Like the real
 * one, it sends people back to the order's return URL whatever happened.
 */
import http from "node:http";
import { MongoClient } from "mongodb";
import { MongoMemoryServer } from "mongodb-memory-server";
import { hashPassword } from "../../src/lib/admin/password.ts";

const PORT = Number(process.env.FAKE_CASHFREE_PORT);
const mongo = await MongoMemoryServer.create({ instance: { port: Number(process.env.FAKE_MONGO_PORT), ip: "127.0.0.1" } });

const client = await new MongoClient(mongo.getUri()).connect();
await client.db("after630_e2e").collection("admin_users").insertOne({ _id: "tester", role: "owner", passwordHash: await hashPassword(process.env.ADMIN_TEST_PASSWORD) });
await client.close();

/** order ID → { status, amount, payment, returnUrl } */
const orders = new Map();
const OUTCOMES = {
  success: { status: "PAID", payment: "SUCCESS" },
  failed: { status: "ACTIVE", payment: "FAILED" },
  dropped: { status: "ACTIVE", payment: "USER_DROPPED" },
  pending: { status: "ACTIVE", payment: "PENDING" },
  expired: { status: "EXPIRED", payment: null },
  // Cashfree stops answering about this order.
  down: { down: true },
  // Paid, but not the amount we asked for.
  wrong: { status: "PAID", payment: "SUCCESS", amount: 1 },
};

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url, `http://localhost:${PORT}`);
  const json = (status, body) => response.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(body));

  let raw = "";
  for await (const chunk of request) raw += chunk;
  const body = raw ? JSON.parse(raw) : null;
  if (request.method === "POST" && url.pathname === "/pg/orders") {
    orders.set(body.order_id, { status: "ACTIVE", amount: body.order_amount, payment: null, returnUrl: body.order_meta.return_url });
    return json(200, { order_id: body.order_id, payment_session_id: body.order_id });
  }

  const refund = url.pathname.match(/^\/pg\/orders\/([^/]+)\/refunds(?:\/(.+))?$/);
  if (refund) {
    const refunds = (orders.get(refund[1]).refunds ??= new Map());
    const refundId = refund[2] ?? body.refund_id;
    if (request.method === "POST") {
      if (refunds.has(refundId)) return json(409, { code: "refund_already_exists" });
      refunds.set(refundId, { refund_id: refundId, refund_amount: body.refund_amount, refund_status: "PENDING" });
    }
    return refunds.has(refundId) ? json(200, refunds.get(refundId)) : json(404, { code: "refund_not_found" });
  }

  const [, id, payments] = url.pathname.match(/^\/pg\/orders\/([^/]+)(\/payments)?$/) ?? [];
  if (id) {
    const order = orders.get(id);
    if (!order) return json(404, { code: "order_not_found" });
    if (order.down) return json(500, { code: "api_error" });
    if (request.method === "PATCH") order.status = body.order_status;
    if (payments) return json(200, order.payment ? [{ payment_status: order.payment }] : []);
    return json(200, { order_id: id, order_status: order.status, order_amount: order.amount, order_currency: "INR" });
  }

  const order = orders.get(url.searchParams.get("session"));
  if (url.pathname === "/checkout" && order) {
    const outcome = url.searchParams.get("outcome");
    if (outcome) {
      Object.assign(order, OUTCOMES[outcome]);
      return response.writeHead(302, { Location: order.returnUrl }).end();
    }
    const links = Object.keys(OUTCOMES).map((name) => `<a href="${url.pathname}${url.search}&outcome=${name}">${name}</a>`);
    return response.writeHead(200, { "Content-Type": "text/html" })
      .end(`<!doctype html><title>Fake Cashfree</title><h1>Pay ${order.amount}</h1>${links.join(" ")}`);
  }

  response.writeHead(url.pathname === "/" ? 200 : 404).end();
});
server.listen(PORT);

async function stop() {
  server.close();
  await mongo.stop();
  process.exit(0);
}
process.on("SIGTERM", stop);
process.on("SIGINT", stop);
