// One helper for every request to the server
export async function api(path, { method = "GET", body } = {}) {
  const token = localStorage.getItem("token");

  const response = await fetch(`/api${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  });

  const data = await response.json().catch(() => ({}));

  // Token expired or invalid: log out
  if (response.status === 401 && token) {
    localStorage.removeItem("token");
    window.location.reload();
  }
  if (!response.ok) {
    throw new Error(data.error || "Request failed");
  }
  return data;
}