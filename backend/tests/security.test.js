import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

import { createApp } from "../app.js";
import { validateEnv } from "../config/env.js";
import connectdb from "../config/db.js";
import { cloudinaryService } from "../config/cloudinary.js";
import User from "../model/user.model.js";
import Post from "../model/post.model.js";
import Listing from "../model/listingModel.js";

const TEST_SECRET = "test-secret-with-at-least-32-characters-123456";
const VALID_PNG_BYTES = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
]);
const VALID_JPEG_BYTES = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46,
  0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01,
]);

let server;
let baseUrl;

// Store original Mongoose & Cloudinary methods so we can restore cleanly
const originals = {
  userFindOne: User.findOne,
  userFindById: User.findById,
  userSave: User.prototype.save,
  postFind: Post.find,
  postFindById: Post.findById,
  postFindOneAndUpdate: Post.findOneAndUpdate,
  postFindOneAndDelete: Post.findOneAndDelete,
  postSave: Post.prototype.save,
  postDeleteOne: Post.prototype.deleteOne,
  listingFind: Listing.find,
  cloudUpload: cloudinaryService.uploadImageBuffer,
  cloudDelete: cloudinaryService.deleteImage,
};

before(async () => {
  process.env.NODE_ENV = "test";
  process.env.JWT_SECRET = TEST_SECRET;
  process.env.MONGODB_URL = "mongodb://127.0.0.1:27017/hostelmart_test";

  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, "127.0.0.1", () => {
      const address = server.address();
      baseUrl = `http://127.0.0.1:${address.port}`;
      resolve();
    });
  });
});

after(async () => {
  User.findOne = originals.userFindOne;
  User.findById = originals.userFindById;
  User.prototype.save = originals.userSave;
  Post.find = originals.postFind;
  Post.findById = originals.postFindById;
  Post.findOneAndUpdate = originals.postFindOneAndUpdate;
  Post.findOneAndDelete = originals.postFindOneAndDelete;
  Post.prototype.save = originals.postSave;
  Post.prototype.deleteOne = originals.postDeleteOne;
  Listing.find = originals.listingFind;
  cloudinaryService.uploadImageBuffer = originals.cloudUpload;
  cloudinaryService.deleteImage = originals.cloudDelete;

  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

beforeEach(() => {
  User.findOne = originals.userFindOne;
  User.findById = originals.userFindById;
  User.prototype.save = originals.userSave;
  Post.find = originals.postFind;
  Post.findById = originals.postFindById;
  Post.findOneAndUpdate = originals.postFindOneAndUpdate;
  Post.findOneAndDelete = originals.postFindOneAndDelete;
  Post.prototype.save = originals.postSave;
  Post.prototype.deleteOne = originals.postDeleteOne;
  Listing.find = originals.listingFind;
  cloudinaryService.uploadImageBuffer = originals.cloudUpload;
  cloudinaryService.deleteImage = originals.cloudDelete;
});

describe("Environment & Database Configuration", () => {
  it("throws a clear error when MONGODB_URL is missing without exposing secrets", async () => {
    const prevMongo = process.env.MONGODB_URL;
    delete process.env.MONGODB_URL;

    try {
      assert.throws(() => validateEnv(), /MONGODB_URL/);
      await assert.rejects(() => connectdb(), /MONGODB_URL/);
    } finally {
      process.env.MONGODB_URL = prevMongo;
    }
  });

  it("throws a clear error when JWT_SECRET is missing", () => {
    const prevSecret = process.env.JWT_SECRET;
    delete process.env.JWT_SECRET;

    try {
      assert.throws(() => validateEnv(), /JWT_SECRET/);
    } finally {
      process.env.JWT_SECRET = prevSecret;
    }
  });

  it("passes validateEnv when valid variables are present", () => {
    assert.doesNotThrow(() => validateEnv());
  });
});

describe("Security Headers & CORS", () => {
  it("sets Helmet security headers and hides x-powered-by", async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.headers.get("x-powered-by"), null);
    assert.equal(res.headers.get("x-content-type-options"), "nosniff");
    assert.equal(res.headers.get("x-frame-options"), "SAMEORIGIN");
  });

  it("allows configured frontend origins and handles OPTIONS preflight while blocking disallowed origins", async () => {
    for (const origin of ["http://localhost:5173", "http://localhost:5174"]) {
      const preflightRes = await fetch(`${baseUrl}/api/posts`, {
        method: "OPTIONS",
        headers: {
          Origin: origin,
          "Access-Control-Request-Method": "POST",
          "Access-Control-Request-Headers": "Content-Type, Authorization",
        },
      });
      assert.equal(preflightRes.status, 204);
      assert.equal(
        preflightRes.headers.get("access-control-allow-origin"),
        origin,
      );
      assert.equal(
        preflightRes.headers.get("access-control-allow-credentials"),
        "true",
      );

      const allowedRes = await fetch(`${baseUrl}/api/health`, {
        headers: { Origin: origin },
      });
      assert.equal(
        allowedRes.headers.get("access-control-allow-origin"),
        origin,
      );
    }

    const blockedRes = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: "https://malicious.example.com" },
    });
    assert.equal(blockedRes.status, 403);
    const body = await blockedRes.json();
    assert.equal(body.stack, undefined);
  });
});

describe("Authentication, JWT & Input Validation", () => {
  it("rejects NoSQL operator injection payloads", async () => {
    const res = await fetch(`${baseUrl}/api/users/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: { $ne: null }, password: "secret" }),
    });
    assert.equal(res.status, 400);
  });

  it("validates registration input and rejects weak passwords", async () => {
    const res = await fetch(`${baseUrl}/api/users/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Aarav",
        email: "aarav@campus.edu",
        password: "123",
      }),
    });
    assert.equal(res.status, 400);
    const data = await res.json();
    assert.match(data.message, /at least|between 6/i);
  });

  it("registers and logs in a user without exposing password hash", async () => {
    let savedUser = null;
    User.findOne = async ({ email }) => {
      if (savedUser && savedUser.email === email) {
        return savedUser;
      }
      return null;
    };
    User.prototype.save = async function saveStub() {
      savedUser = {
        _id: new mongoose.Types.ObjectId(),
        name: this.name,
        email: this.email,
        password: this.password,
      };
      return savedUser;
    };

    const regRes = await fetch(`${baseUrl}/api/users/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Aarav Sharma",
        email: "Aarav@Campus.EDU",
        password: "StrongPassword123",
      }),
    });
    assert.equal(regRes.status, 201);
    const regBody = await regRes.json();
    assert.equal(regBody.message, "User registered successfully");
    assert.ok(savedUser);
    assert.equal(savedUser.email, "aarav@campus.edu");
    assert.ok(await bcrypt.compare("StrongPassword123", savedUser.password));

    // Stub findOne for login (supports .select("+password"))
    User.findOne = ({ email }) => ({
      select: async () => (savedUser.email === email ? savedUser : null),
    });

    const loginRes = await fetch(`${baseUrl}/api/users/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "aarav@campus.edu",
        password: "StrongPassword123",
      }),
    });
    assert.equal(loginRes.status, 200);
    const loginBody = await loginRes.json();
    assert.ok(loginBody.token);
    assert.equal(loginBody.user.email, "aarav@campus.edu");
    assert.equal(loginBody.user.password, undefined);
  });

  it("handles missing, malformed, expired, and deleted-user tokens cleanly", async () => {
    // Missing token
    const noToken = await fetch(`${baseUrl}/api/users/dashboard`);
    assert.equal(noToken.status, 401);

    // Malformed "Bearer" without token (previously crashed with double response)
    const emptyBearer = await fetch(`${baseUrl}/api/users/dashboard`, {
      headers: { Authorization: "Bearer" },
    });
    assert.equal(emptyBearer.status, 401);

    // Malformed scheme prefix
    const badPrefix = await fetch(`${baseUrl}/api/users/dashboard`, {
      headers: { Authorization: "BearerXYZ abc.def.ghi" },
    });
    assert.equal(badPrefix.status, 401);

    // Expired token
    const expiredToken = jwt.sign(
      { id: new mongoose.Types.ObjectId().toString() },
      TEST_SECRET,
      { expiresIn: -10, algorithm: "HS256" },
    );
    const expiredRes = await fetch(`${baseUrl}/api/users/dashboard`, {
      headers: { Authorization: `Bearer ${expiredToken}` },
    });
    assert.equal(expiredRes.status, 401);
    const expiredBody = await expiredRes.json();
    assert.match(expiredBody.message, /expired/i);

    // Valid token for deleted user
    User.findById = () => ({
      select: async () => null,
    });
    const validToken = jwt.sign(
      { id: new mongoose.Types.ObjectId().toString() },
      TEST_SECRET,
      { expiresIn: "1h", algorithm: "HS256" },
    );
    const deletedUserRes = await fetch(`${baseUrl}/api/users/dashboard`, {
      headers: { Authorization: `Bearer ${validToken}` },
    });
    assert.equal(deletedUserRes.status, 401);

    // Valid token for existing user
    const mockUser = {
      _id: new mongoose.Types.ObjectId(),
      name: "Priya",
      email: "priya@campus.edu",
    };
    User.findById = () => ({
      select: async () => mockUser,
    });
    const okRes = await fetch(`${baseUrl}/api/users/dashboard`, {
      headers: { Authorization: `Bearer ${validToken}` },
    });
    assert.equal(okRes.status, 200);
    const okBody = await okRes.json();
    assert.equal(okBody.user.email, "priya@campus.edu");
    assert.equal(okBody.user.password, undefined);
  });
});

describe("Listings, Privacy, Validation & File Upload Security", () => {
  const userId = new mongoose.Types.ObjectId();
  let authToken;

  beforeEach(() => {
    authToken = jwt.sign({ id: userId.toString() }, TEST_SECRET, {
      expiresIn: "1h",
      algorithm: "HS256",
    });
    User.findById = () => ({
      select: async () => ({
        _id: userId,
        name: "Rohan",
        email: "rohan@campus.edu",
      }),
    });
  });

  it("never exposes seller email addresses on public GET /api/posts or /api/listings", async () => {
    let postPopulateFields = null;
    Post.find = () => ({
      sort: () => ({
        populate: async (field, select) => {
          postPopulateFields = { field, select };
          return [
            {
              _id: new mongoose.Types.ObjectId(),
              title: "Study Lamp",
              description: "Warm LED lamp",
              price: 450,
              postedBy: { _id: userId, name: "Rohan" },
            },
          ];
        },
      }),
    });

    const postsRes = await fetch(`${baseUrl}/api/posts`);
    assert.equal(postsRes.status, 200);
    const posts = await postsRes.json();
    assert.equal(postPopulateFields.select, "name");
    assert.equal(posts[0].postedBy.email, undefined);

    let listingPopulateFields = null;
    Listing.find = () => ({
      sort: () => ({
        populate: async (field, select) => {
          listingPopulateFields = { field, select };
          return [
            {
              _id: new mongoose.Types.ObjectId(),
              title: "Cycle",
              price: 2500,
              isLend: false,
              owner: { _id: userId, name: "Rohan" },
            },
          ];
        },
      }),
    });

    const listingsRes = await fetch(`${baseUrl}/api/listings`);
    assert.equal(listingsRes.status, 200);
    const listings = await listingsRes.json();
    assert.equal(listingPopulateFields.select, "name");
    assert.equal(listings[0].owner.email, undefined);
  });

  it("rejects invalid ObjectId on delete and returns 403 for non-owner", async () => {
    const badIdRes = await fetch(`${baseUrl}/api/posts/not-an-object-id`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${authToken}` },
    });
    assert.equal(badIdRes.status, 400);

    const otherOwnerId = new mongoose.Types.ObjectId();
    Post.findById = async () => ({
      _id: new mongoose.Types.ObjectId(),
      postedBy: otherOwnerId,
      deleteOne: async () => {},
    });

    const validId = new mongoose.Types.ObjectId().toString();
    const forbiddenRes = await fetch(`${baseUrl}/api/posts/${validId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${authToken}` },
    });
    assert.equal(forbiddenRes.status, 403);
  });

  it("rejects negative/invalid prices on POST /api/posts", async () => {
    const form = new FormData();
    form.append("title", "Calculator");
    form.append("description", "Scientific calculator");
    form.append("price", "-100");

    const res = await fetch(`${baseUrl}/api/posts`, {
      method: "POST",
      headers: { Authorization: `Bearer ${authToken}` },
      body: form,
    });
    assert.equal(res.status, 400);
  });

  it("rejects SVG/HTML uploads and spoofed PNG magic bytes", async () => {
    const svgForm = new FormData();
    svgForm.append("title", "Test");
    svgForm.append("description", "Desc");
    svgForm.append("price", "100");
    svgForm.append(
      "image",
      new Blob(["<svg><script>alert(1)</script></svg>"], {
        type: "image/svg+xml",
      }),
      "xss.svg",
    );

    const svgRes = await fetch(`${baseUrl}/api/posts`, {
      method: "POST",
      headers: { Authorization: `Bearer ${authToken}` },
      body: svgForm,
    });
    assert.equal(svgRes.status, 400);

    // Spoofed PNG (image/png + .png extension, but HTML content)
    const spoofForm = new FormData();
    spoofForm.append("title", "Test");
    spoofForm.append("description", "Desc");
    spoofForm.append("price", "100");
    spoofForm.append(
      "image",
      new Blob(["<html><body>not a png</body></html>"], {
        type: "image/png",
      }),
      "fake.png",
    );

    const spoofRes = await fetch(`${baseUrl}/api/posts`, {
      method: "POST",
      headers: { Authorization: `Bearer ${authToken}` },
      body: spoofForm,
    });
    assert.equal(spoofRes.status, 400);
    const spoofBody = await spoofRes.json();
    assert.match(spoofBody.message, /content/i);
  });

  it("rejects files larger than 5MB with 413", async () => {
    const bigBuffer = Buffer.concat([
      VALID_PNG_BYTES,
      Buffer.alloc(5 * 1024 * 1024 + 1024),
    ]);
    const form = new FormData();
    form.append("title", "Huge");
    form.append("description", "Desc");
    form.append("price", "100");
    form.append(
      "image",
      new Blob([bigBuffer], { type: "image/png" }),
      "huge.png",
    );

    const res = await fetch(`${baseUrl}/api/posts`, {
      method: "POST",
      headers: { Authorization: `Bearer ${authToken}` },
      body: form,
    });
    assert.equal(res.status, 413);
  });

  it("creates listing with Cloudinary image, replaces on edit, and deletes Cloudinary image on post deletion", async () => {
    const deletedPublicIds = [];
    let uploadCount = 0;

    cloudinaryService.uploadImageBuffer = async () => {
      uploadCount += 1;
      return {
        secure_url: `https://res.cloudinary.com/demo/image/upload/v1/hostelmart/listings/img-${uploadCount}.png`,
        public_id: `hostelmart/listings/img-${uploadCount}`,
      };
    };
    cloudinaryService.deleteImage = async (publicId) => {
      deletedPublicIds.push(publicId);
      return { ok: true };
    };

    let createdDoc = null;
    Post.prototype.save = async function savePostStub() {
      createdDoc = {
        _id: new mongoose.Types.ObjectId(),
        title: this.title,
        description: this.description,
        price: this.price,
        image: this.image,
        imagePublicId: this.imagePublicId,
        postedBy: this.postedBy,
      };
      return createdDoc;
    };

    // 1. Create listing with image
    const createForm = new FormData();
    createForm.append("title", "Desk Lamp");
    createForm.append("description", "Clean condition");
    createForm.append("price", "500");
    createForm.append(
      "image",
      new Blob([VALID_PNG_BYTES], { type: "image/png" }),
      "lamp.png",
    );

    const createRes = await fetch(`${baseUrl}/api/posts`, {
      method: "POST",
      headers: { Authorization: `Bearer ${authToken}` },
      body: createForm,
    });
    assert.equal(createRes.status, 201);
    const createdBody = await createRes.json();
    assert.equal(
      createdBody.image,
      "https://res.cloudinary.com/demo/image/upload/v1/hostelmart/listings/img-1.png",
    );
    assert.equal(createdBody.imagePublicId, "hostelmart/listings/img-1");

    // 2. Edit listing WITHOUT changing image -> should NOT upload or delete
    Post.findById = async () => ({ ...createdDoc });
    Post.findOneAndUpdate = async (_filter, update) => {
      createdDoc = { ...createdDoc, ...update.$set };
      return createdDoc;
    };

    const editNoImgRes = await fetch(`${baseUrl}/api/posts/${createdDoc._id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        title: "Desk Lamp Updated",
        description: "Still clean",
        price: 550,
      }),
    });
    assert.equal(editNoImgRes.status, 200);
    const editNoImgBody = await editNoImgRes.json();
    assert.equal(editNoImgBody.imagePublicId, "hostelmart/listings/img-1");
    assert.equal(uploadCount, 1);
    assert.deepEqual(deletedPublicIds, []);

    // 3. Edit listing WITH replacement image -> uploads new & deletes old public_id
    const replaceForm = new FormData();
    replaceForm.append("title", "Desk Lamp v2");
    replaceForm.append("description", "New photo attached");
    replaceForm.append("price", "600");
    replaceForm.append(
      "image",
      new Blob([VALID_JPEG_BYTES], { type: "image/jpeg" }),
      "lamp-new.jpg",
    );

    const replaceRes = await fetch(`${baseUrl}/api/posts/${createdDoc._id}`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${authToken}` },
      body: replaceForm,
    });
    assert.equal(replaceRes.status, 200);
    const replaceBody = await replaceRes.json();
    assert.equal(
      replaceBody.image,
      "https://res.cloudinary.com/demo/image/upload/v1/hostelmart/listings/img-2.png",
    );
    assert.equal(replaceBody.imagePublicId, "hostelmart/listings/img-2");
    assert.deepEqual(deletedPublicIds, ["hostelmart/listings/img-1"]);

    // 4. Delete listing -> removes associated Cloudinary image
    Post.findById = async () => ({ ...createdDoc });
    Post.findOneAndDelete = async (filter) => {
      assert.equal(filter._id, createdDoc._id.toString());
      assert.equal(filter.postedBy.toString(), userId.toString());
      return createdDoc;
    };

    const delRes = await fetch(`${baseUrl}/api/posts/${createdDoc._id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${authToken}` },
    });
    assert.equal(delRes.status, 200);
    assert.deepEqual(deletedPublicIds, [
      "hostelmart/listings/img-1",
      "hostelmart/listings/img-2",
    ]);
  });

  it("preserves legacy local /uploads images on retrieval, edit, and delete without breaking", async () => {
    const legacyId = new mongoose.Types.ObjectId();
    const deletedPublicIds = [];
    cloudinaryService.deleteImage = async (id) => {
      deletedPublicIds.push(id);
      return { ok: true };
    };

    const legacyPost = {
      _id: legacyId,
      title: "Legacy Bicycle",
      description: "Uploaded before Cloudinary",
      price: 1800,
      image: "/uploads/legacy-bike.jpg",
      postedBy: userId,
    };

    Post.find = () => ({
      sort: () => ({
        populate: async () => [{ ...legacyPost, postedBy: { _id: userId, name: "Rohan" } }],
      }),
    });

    const feedRes = await fetch(`${baseUrl}/api/posts`);
    assert.equal(feedRes.status, 200);
    const feed = await feedRes.json();
    assert.equal(feed[0].image, "/uploads/legacy-bike.jpg");

    Post.findById = async () => ({ ...legacyPost });
    Post.findOneAndUpdate = async (_filter, update) => ({
      ...legacyPost,
      ...update.$set,
    });

    const editLegacyRes = await fetch(`${baseUrl}/api/posts/${legacyId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        title: "Legacy Bicycle Updated",
        description: "Still good",
        price: 1700,
      }),
    });
    assert.equal(editLegacyRes.status, 200);
    const editedLegacy = await editLegacyRes.json();
    assert.equal(editedLegacy.image, "/uploads/legacy-bike.jpg");

    Post.findOneAndDelete = async () => legacyPost;
    const delLegacyRes = await fetch(`${baseUrl}/api/posts/${legacyId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${authToken}` },
    });
    assert.equal(delLegacyRes.status, 200);
    assert.deepEqual(deletedPublicIds, []);
  });

  it("creates listing without image and handles Cloudinary/DB failures cleanly", async () => {
    let cloudUploaded = false;
    const deletedPublicIds = [];

    cloudinaryService.uploadImageBuffer = async () => {
      cloudUploaded = true;
      throw Object.assign(new Error("Failed to upload image. Please try again."), {
        status: 502,
      });
    };
    cloudinaryService.deleteImage = async (publicId) => {
      deletedPublicIds.push(publicId);
      return { ok: true };
    };

    // 1. Create listing without image succeeds even without Cloudinary upload
    let dbSaveCalls = 0;
    Post.prototype.save = async function saveNoImg() {
      dbSaveCalls += 1;
      return {
        _id: new mongoose.Types.ObjectId(),
        title: this.title,
        description: this.description,
        price: this.price,
        postedBy: this.postedBy,
      };
    };

    const noImgForm = new FormData();
    noImgForm.append("title", "Textbooks Bundle");
    noImgForm.append("description", "Semester 3 books");
    noImgForm.append("price", "400");

    const noImgRes = await fetch(`${baseUrl}/api/posts`, {
      method: "POST",
      headers: { Authorization: `Bearer ${authToken}` },
      body: noImgForm,
    });
    assert.equal(noImgRes.status, 201);
    assert.equal(cloudUploaded, false);
    assert.equal(dbSaveCalls, 1);

    // 2. Cloudinary upload failure does NOT create an incomplete DB record
    dbSaveCalls = 0;
    const failUploadForm = new FormData();
    failUploadForm.append("title", "Broken Upload");
    failUploadForm.append("description", "Should not save to DB");
    failUploadForm.append("price", "200");
    failUploadForm.append(
      "image",
      new Blob([VALID_PNG_BYTES], { type: "image/png" }),
      "item.png",
    );

    const failUploadRes = await fetch(`${baseUrl}/api/posts`, {
      method: "POST",
      headers: { Authorization: `Bearer ${authToken}` },
      body: failUploadForm,
    });
    assert.equal(failUploadRes.status, 502);
    assert.equal(dbSaveCalls, 0);

    // 3. DB failure after Cloudinary upload cleans up the uploaded Cloudinary asset
    cloudinaryService.uploadImageBuffer = async () => ({
      secure_url: "https://res.cloudinary.com/demo/image/upload/v1/hostelmart/listings/orphan.png",
      public_id: "hostelmart/listings/orphan",
    });
    Post.prototype.save = async function saveFail() {
      throw new Error("Simulated DB failure");
    };

    const failDbRes = await fetch(`${baseUrl}/api/posts`, {
      method: "POST",
      headers: { Authorization: `Bearer ${authToken}` },
      body: failUploadForm,
    });
    assert.equal(failDbRes.status, 500);
    assert.deepEqual(deletedPublicIds, ["hostelmart/listings/orphan"]);
  });

  it("enforces auth, ownership, ID validation, and allowlist on PUT/PATCH /api/posts/:id", async () => {
    const postId = new mongoose.Types.ObjectId();
    const otherUserId = new mongoose.Types.ObjectId();

    // Unauthenticated
    const unauthRes = await fetch(`${baseUrl}/api/posts/${postId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "New", description: "New desc", price: 200 }),
    });
    assert.equal(unauthRes.status, 401);

    // Malformed ID
    const badIdRes = await fetch(`${baseUrl}/api/posts/invalid-id`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ title: "New", description: "New desc", price: 200 }),
    });
    assert.equal(badIdRes.status, 400);

    // Non-existent listing -> 404
    Post.findById = async () => null;
    const notFoundRes = await fetch(`${baseUrl}/api/posts/${postId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ title: "New", description: "New desc", price: 200 }),
    });
    assert.equal(notFoundRes.status, 404);

    // Non-owner edit (even with image) -> 403 and no Cloudinary upload or DB update executed
    let updateCalled = false;
    let nonOwnerUploadCalled = false;
    cloudinaryService.uploadImageBuffer = async () => {
      nonOwnerUploadCalled = true;
      return { secure_url: "https://example.com/x.png", public_id: "x" };
    };
    Post.findById = async () => ({
      _id: postId,
      postedBy: otherUserId,
    });
    Post.findOneAndUpdate = async () => {
      updateCalled = true;
      return null;
    };

    const nonOwnerImgForm = new FormData();
    nonOwnerImgForm.append("title", "Hacked");
    nonOwnerImgForm.append("description", "Nope");
    nonOwnerImgForm.append("price", "99");
    nonOwnerImgForm.append(
      "image",
      new Blob([VALID_PNG_BYTES], { type: "image/png" }),
      "hack.png",
    );

    const forbiddenRes = await fetch(`${baseUrl}/api/posts/${postId}`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
      body: nonOwnerImgForm,
    });
    assert.equal(forbiddenRes.status, 403);
    assert.equal(updateCalled, false);
    assert.equal(nonOwnerUploadCalled, false);

    // Owner edit ignores spoofed postedBy/owner and enforces ownership in DB query
    let capturedFilter = null;
    let capturedUpdate = null;
    Post.findById = async () => ({
      _id: postId,
      title: "Old",
      description: "Old desc",
      price: 100,
      postedBy: userId,
    });
    Post.findOneAndUpdate = async (filter, update) => {
      capturedFilter = filter;
      capturedUpdate = update;
      return {
        _id: postId,
        title: update.$set.title,
        description: update.$set.description,
        price: update.$set.price,
        postedBy: userId,
      };
    };

    const ownerRes = await fetch(`${baseUrl}/api/posts/${postId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        title: "Updated Lamp",
        description: "Updated description",
        price: 450,
        postedBy: otherUserId.toString(),
        owner: otherUserId.toString(),
      }),
    });
    assert.equal(ownerRes.status, 200);
    const updatedBody = await ownerRes.json();
    assert.equal(updatedBody.title, "Updated Lamp");
    assert.equal(updatedBody.price, 450);
    assert.equal(updatedBody.postedBy, userId.toString());
    assert.equal(capturedFilter._id, postId.toString());
    assert.equal(capturedFilter.postedBy.toString(), userId.toString());
    assert.equal(capturedUpdate.$set.postedBy, undefined);
    assert.equal(capturedUpdate.$set.owner, undefined);
  });
});
