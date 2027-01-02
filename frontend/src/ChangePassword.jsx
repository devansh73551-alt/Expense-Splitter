import { useState } from "react";
import { sendRequest } from "./api";

function ChangePassword() {
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [message, setMessage] = useState("");
  const [done, setDone] = useState("");

  function typeCurrent(event) {
    setCurrent(event.target.value);
  }

  function typePassword(event) {
    setPassword(event.target.value);
  }

  function typePassword2(event) {
    setPassword2(event.target.value);
  }

  function findMistake() {
    if (current === "") {
      return "Current password cannot be empty";
    }
    if (password === "") {
      return "New password cannot be empty";
    }
    if (password.length < 6) {
      return "Password must have at least 6 characters";
    }
    if (password2 === "") {
      return "Type the new password again in the last box";
    }
    if (password !== password2) {
      return "Passwords do not match";
    }
    return "";
  }

  async function clickChange(event) {
    event.preventDefault();
    setMessage("");
    setDone("");
    const mistake = findMistake();
    if (mistake) {
      setMessage(mistake);
      return;
    }
    const data = { current_password: current, new_password: password };
    const answer = await sendRequest("POST", "/me/password", data);
    if (answer.ok) {
      localStorage.setItem("token", answer.result.access_token);
      setCurrent("");
      setPassword("");
      setPassword2("");
      setMessage("");
      setDone("Password changed. Other devices are logged out.");
    } else {
      setMessage(answer.error);
    }
  }

  return (
    <form className="card" onSubmit={clickChange}>
      <h2>Change password</h2>
      <input
        placeholder="Current password"
        type="password"
        value={current}
        onChange={typeCurrent}
      />
      <input
        placeholder="New password"
        type="password"
        value={password}
        onChange={typePassword}
      />
      <input
        placeholder="New password again"
        type="password"
        value={password2}
        onChange={typePassword2}
      />
      <button className="main-button">Change password</button>
      <p className="message">{message}</p>
      <p className="message good">{done}</p>
      <p className="soft small">
        Forgot it? Log out and choose "Forgot password?" on the login page.
      </p>
    </form>
  );
}

export default ChangePassword;
