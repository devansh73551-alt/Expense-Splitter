import { useState } from "react";
import { sendRequest } from "./api";

function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [done, setDone] = useState("");

  function typeName(event) {
    setName(event.target.value);
  }

  function typeEmail(event) {
    setEmail(event.target.value);
  }

  function typePassword(event) {
    setPassword(event.target.value);
  }

  async function clickRegister(event) {
    event.preventDefault();
    setMessage("");
    setDone("");
    if (name.trim() === "") {
      setMessage("Name cannot be empty");
      return;
    }
    if (email.trim() === "") {
      setMessage("Email cannot be empty");
      return;
    }
    if (password === "") {
      setMessage("Password cannot be empty");
      return;
    }
    if (password.length < 6) {
      setMessage("Password must have at least 6 characters");
      return;
    }
    const user = { name: name, email: email, password: password };
    const answer = await sendRequest("POST", "/register", user);

    if (answer.ok) {
      setMessage("");
      setDone("Account created. Now go to login.");
    } else {
      setMessage(answer.error);
    }
  }

  return (
    <form onSubmit={clickRegister}>
      <h1>Register</h1>
      <input placeholder="Name" onChange={typeName} />
      <input placeholder="Email" onChange={typeEmail} />
      <input placeholder="Password" type="password" onChange={typePassword} />
      <button className="main-button">Register</button>
      <p className="message">{message}</p>
      <p className="message good">{done}</p>
    </form>
  );
}

export default RegisterPage;
