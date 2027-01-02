import { useState } from "react";
import { sendRequest } from "./api";

function LoginPage({ afterLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  function typeEmail(event) {
    setEmail(event.target.value);
  }

  function typePassword(event) {
    setPassword(event.target.value);
  }

  async function clickLogin(event) {
    event.preventDefault();
    if (email.trim() === "") {
      setMessage("Email cannot be empty");
      return;
    }
    if (password === "") {
      setMessage("Password cannot be empty");
      return;
    }
    const user = { email: email, password: password };
    const answer = await sendRequest("POST", "/login", user);

    if (answer.ok) {
      // keep the token, so we stay logged in
      localStorage.setItem("token", answer.result.access_token);
      afterLogin();
    } else {
      setMessage(answer.error);
    }
  }

  return (
    <form onSubmit={clickLogin}>
      <h1>Welcome back</h1>
      <p className="soft form-line">Log in to see your groups</p>
      <input placeholder="Email" onChange={typeEmail} />
      <input placeholder="Password" type="password" onChange={typePassword} />
      <button className="main-button">Login</button>
      <p className="message">{message}</p>
    </form>
  );
}

export default LoginPage;
