import axios from "axios";

const rawBaseUrl = import.meta.env.VITE_API_URL || "http://localhost:6000";
export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, "");

const apiClient = axios.create({
  baseURL: API_BASE_URL,
});

export function getImageUrl(imagePath) {
  if (!imagePath) return null;
  if (imagePath.startsWith("http://") || imagePath.startsWith("https://")) {
    return imagePath;
  }
  const normalizedPath = imagePath.startsWith("/") ? imagePath : `/${imagePath}`;
  return `${API_BASE_URL}${normalizedPath}`;
}

export function getErrorMessage(error, fallback = "Something went wrong. Please try again.") {
  return error?.response?.data?.message || error?.message || fallback;
}

// Auth & User APIs (preserving exact backend routes, methods & payloads)
export async function registerUser({ name, email, password }) {
  const res = await apiClient.post("/api/users/register", { name, email, password });
  return res.data;
}

export async function loginUser({ email, password }) {
  const res = await apiClient.post("/api/users/login", { email, password });
  return res.data;
}

export async function fetchDashboard(token) {
  const res = await apiClient.get("/api/users/dashboard", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return res.data;
}

// Posts / Marketplace APIs (preserving exact backend routes, methods & payloads)
export async function fetchPosts() {
  const res = await apiClient.get("/api/posts");
  return res.data;
}

export async function fetchMyPosts(token) {
  const res = await apiClient.get("/api/posts/myposts", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return res.data;
}

export async function createPost({ title, description, price, image }, token) {
  const data = new FormData();
  data.append("title", title);
  data.append("description", description);
  data.append("price", price);
  if (image) {
    data.append("image", image);
  }

  const res = await apiClient.post("/api/posts", data, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return res.data;
}

export async function updatePost(id, { title, description, price, image }, token) {
  let payload;
  if (image) {
    const data = new FormData();
    data.append("title", title);
    data.append("description", description);
    data.append("price", price);
    data.append("image", image);
    payload = data;
  } else {
    payload = { title, description, price };
  }

  const res = await apiClient.put(`/api/posts/${id}`, payload, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return res.data;
}

export async function deletePost(id, token) {
  const res = await apiClient.delete(`/api/posts/${id}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return res.data;
}
