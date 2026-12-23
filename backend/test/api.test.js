import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { after, before, test } from "node:test";

const root = new URL("../../", import.meta.url);
let server;
let baseUrl;
let output = "";

before(async () => {
  const port = await reservePort();
  baseUrl = `http://127.0.0.1:${port}/api`;
  server = spawn(process.execPath, ["backend/src/dev.js"], {
    cwd: root,
    env: {
      ...process.env,
      NODE_ENV: "development",
      MONGODB_URI: "",
      JWT_SECRET: "",
      PORT: String(port),
      CLIENT_ORIGIN: "http://127.0.0.1:5173",
      DEMO_ADMIN_EMAIL: "admin-test@example.test",
      DEMO_ADMIN_PASSWORD: "IntegrationTestAdmin123"
    },
    stdio: ["ignore", "pipe", "pipe"]
  });
  server.stdout.on("data", (chunk) => { output += chunk.toString(); });
  server.stderr.on("data", (chunk) => { output += chunk.toString(); });
  await waitForServer();
});

after(async () => {
  if (!server || server.exitCode !== null) return;
  server.kill();
  await Promise.race([
    new Promise((resolve) => server.once("exit", resolve)),
    new Promise((resolve) => setTimeout(resolve, 3000))
  ]);
});

test("local API validates auth, protects admin actions, and persists listing workflows", async () => {
  const health = await request("/health");
  assert.equal(health.status, 200);
  assert.equal(health.body.mode, "local-demo");

  const unauthenticatedAdmin = await request("/admin/summary");
  assert.equal(unauthenticatedAdmin.status, 401);

  const email = `home-seeker-${Date.now()}@example.test`;
  const registration = await request("/auth/register", {
    method: "POST",
    body: { name: "Test Home Seeker", email, password: "TestPassword123" }
  });
  assert.equal(registration.status, 201);
  const userToken = registration.body.token;
  const duplicate = await request("/auth/register", {
    method: "POST",
    body: { name: "Test Home Seeker", email, password: "TestPassword123" }
  });
  assert.equal(duplicate.status, 409);

  const login = await request("/auth/login", {
    method: "POST",
    body: { email, password: "TestPassword123" }
  });
  assert.equal(login.status, 200);
  assert.equal(login.body.user.email, email);

  const forbiddenAdmin = await request("/admin/summary", { token: userToken });
  assert.equal(forbiddenAdmin.status, 403);

  const adminLogin = await request("/auth/login", {
    method: "POST",
    body: { email: "admin-test@example.test", password: "IntegrationTestAdmin123" }
  });
  assert.equal(adminLogin.status, 200);
  const adminToken = adminLogin.body.token;
  const adminSummary = await request("/admin/summary", { token: adminToken });
  assert.equal(adminSummary.status, 200);
  const adminListings = await request("/admin/properties?page=1", { token: adminToken });
  assert.equal(adminListings.status, 200);
  assert.equal(adminListings.body.pageSize, 24);

  const villas = await request("/properties?type=Villa");
  assert.equal(villas.status, 200);
  assert.ok(villas.body.total > 0);
  assert.ok(villas.body.properties.every((property) => property.propertyType === "Villa"));
  const neighborhood = await request("/properties?city=Indiranagar");
  assert.equal(neighborhood.body.total, 1);
  assert.equal(neighborhood.body.properties[0].city, "Bengaluru");
  const injection = await request("/properties?type%5B%24ne%5D=Plot");
  assert.equal(injection.status, 400);

  const propertyPayload = {
    title: "Test Home in Bengaluru",
    address: "12 Test Road, Whitefield",
    city: "Bengaluru",
    locality: "Whitefield",
    price: 9000000,
    bedrooms: 2,
    bathrooms: 2,
    area: 1000,
    propertyType: "Apartment",
    status: "For sale",
    description: "An integration-test property.",
    image: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=85",
    images: ["https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=85"],
    amenities: ["Balcony"]
  };
  const invalidListing = await request("/properties", { method: "POST", token: userToken, body: { ...propertyPayload, price: -5 } });
  assert.equal(invalidListing.status, 400);

  const created = await request("/properties", { method: "POST", token: userToken, body: propertyPayload });
  assert.equal(created.status, 201);
  const propertyId = created.body.property._id;
  assert.equal(created.body.property.approvalStatus, "pending");

  const hiddenListing = await request(`/properties/${propertyId}`);
  assert.equal(hiddenListing.status, 404);
  const ownerListing = await request(`/properties/${propertyId}`, { token: userToken });
  assert.equal(ownerListing.status, 200);

  const otherRegistration = await request("/auth/register", {
    method: "POST",
    body: { name: "Other Seeker", email: `other-${Date.now()}@example.test`, password: "TestPassword123" }
  });
  const unauthorizedEdit = await request(`/properties/${propertyId}`, {
    method: "PATCH",
    token: otherRegistration.body.token,
    body: { title: "Unauthorized edit" }
  });
  assert.equal(unauthorizedEdit.status, 404);

  const approval = await request(`/admin/properties/${propertyId}/approval`, {
    method: "PATCH",
    token: adminToken,
    body: { status: "approved" }
  });
  assert.equal(approval.status, 200);
  const publicListing = await request(`/properties/${propertyId}`);
  assert.equal(publicListing.status, 200);

  const saved = await request("/users/me/favorites/prop-001", { method: "PUT", token: userToken });
  assert.equal(saved.status, 200);
  const favorites = await request("/users/me/favorites", { token: userToken });
  assert.ok(favorites.body.properties.some((property) => property._id === "prop-001"));
  const removedFavorite = await request("/users/me/favorites/prop-001", { method: "DELETE", token: userToken });
  assert.equal(removedFavorite.status, 200);

  const inquiry = await request("/inquiries", {
    method: "POST",
    body: {
      propertyId: "prop-001",
      type: "viewing",
      name: "Test Home Seeker",
      email,
      phone: "9876543210",
      message: "Please arrange a visit."
    }
  });
  assert.equal(inquiry.status, 201);
  const inquiryList = await request("/inquiries", { token: adminToken });
  assert.ok(inquiryList.body.inquiries.some((item) => item._id === inquiry.body.inquiry.id));
  const inquiryUpdate = await request(`/inquiries/${inquiry.body.inquiry.id}`, {
    method: "PATCH",
    token: adminToken,
    body: { status: "contacted" }
  });
  assert.equal(inquiryUpdate.status, 200);

  const userUpdate = await request(`/properties/${propertyId}`, {
    method: "PATCH",
    token: userToken,
    body: { title: "Updated Test Home in Bengaluru" }
  });
  assert.equal(userUpdate.status, 200);
  assert.equal(userUpdate.body.property.approvalStatus, "pending");
  assert.equal((await request(`/properties/${propertyId}`)).status, 404);

  const reapproval = await request(`/admin/properties/${propertyId}/approval`, {
    method: "PATCH",
    token: adminToken,
    body: { status: "approved" }
  });
  assert.equal(reapproval.status, 200);
  const ownerDelete = await request(`/properties/${propertyId}`, { method: "DELETE", token: userToken });
  assert.equal(ownerDelete.status, 200);
  assert.equal((await request(`/properties/${propertyId}`)).status, 404);

  const secondListing = await request("/properties", { method: "POST", token: userToken, body: propertyPayload });
  const adminDelete = await request(`/admin/properties/${secondListing.body.property._id}`, { method: "DELETE", token: adminToken });
  assert.equal(adminDelete.status, 200);
  assert.equal((await request(`/properties/${secondListing.body.property._id}`)).status, 404);
});

async function request(path, { method = "GET", token, body } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });
  const payload = await response.json().catch(() => ({}));
  return { status: response.status, body: payload };
}

async function reservePort() {
  const reservation = createServer();
  await new Promise((resolve, reject) => {
    reservation.once("error", reject);
    reservation.listen(0, "127.0.0.1", resolve);
  });
  const { port } = reservation.address();
  await new Promise((resolve) => reservation.close(resolve));
  return port;
}

async function waitForServer() {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    if (server.exitCode !== null) throw new Error(`Test API exited early: ${output}`);
    try {
      const response = await fetch(`${baseUrl}/health`);
      if (response.ok) return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 125));
    }
  }
  throw new Error(`Test API did not become ready: ${output}`);
}
