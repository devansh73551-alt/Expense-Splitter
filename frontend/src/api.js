// the address of our Python backend
const backend = import.meta.env.VITE_API_URL || "http://localhost:8000";

// turns the backend's error into one line of text
function getError(result) {
  if (typeof result.detail === "string") {
    return result.detail;
  }
  // when a box is filled wrongly, FastAPI sends a list of problems
  const problem = result.detail[0];
  const box = problem.loc[problem.loc.length - 1];
  return box + ": " + problem.msg;
}

let saving = false;

// every page uses this function to talk to the backend
// method: "GET" or "POST", path: like "/groups", data: what we want to send
export async function sendRequest(method, path, data) {
  if (method === "GET") {
    return send(method, path, data);
  }
  if (saving) {
    return { ok: false, error: "Please wait..." };
  }
  saving = true;
  const answer = await send(method, path, data);
  saving = false;
  return answer;
}

async function send(method, path, data) {
  const token = localStorage.getItem("token");
  const options = {
    method: method,
    headers: { "Content-Type": "application/json" },
  };

  // show our "ID card" if we are logged in
  if (token) {
    options.headers["Authorization"] = "Bearer " + token;
  }
  if (data) {
    options.body = JSON.stringify(data);
  }

  try {
    const answer = await fetch(backend + path, options);

    // the ID card is too old, so go back to the login page
    if (answer.status === 401 && token) {
      localStorage.removeItem("token");
      window.location.reload();
    }

    const result = await answer.json();
    if (answer.ok) {
      return { ok: true, result: result };
    }
    return { ok: false, error: getError(result) };
  } catch {
    return { ok: false, error: "Cannot reach the server" };
  }
}
