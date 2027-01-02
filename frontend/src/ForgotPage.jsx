import { useState } from "react";
import { sendRequest } from "./api";

function ForgotPage() {
  const [step, setStep] = useState("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [message, setMessage] = useState("");
  const [done, setDone] = useState("");

  function typeEmail(event) {
    setEmail(event.target.value);
  }

  function typeCode(event) {
    setCode(event.target.value);
  }

  function typePassword(event) {
    setPassword(event.target.value);
  }

  function typePassword2(event) {
    setPassword2(event.target.value);
  }

  async function clickSendCode(event) {
    event.preventDefault();
    setMessage("");
    setDone("");
    if (email.trim() === "") {
      setMessage("Email cannot be empty");
      return;
    }
    const answer = await sendRequest("POST", "/forgot-password", {
      email: email,
    });
    if (answer.ok) {
      setMessage("");
      setDone(answer.result.message);
      setStep("code");
    } else {
      setMessage(answer.error);
    }
  }

  async function clickCheckCode(event) {
    event.preventDefault();
    setMessage("");
    setDone("");
    if (code.trim() === "") {
      setMessage("Code cannot be empty");
      return;
    }
    if (code.trim().length !== 6) {
      setMessage("The code has 6 numbers");
      return;
    }
    const data = { email: email, code: code.trim() };
    const answer = await sendRequest("POST", "/check-code", data);
    if (answer.ok) {
      setMessage("");
      setStep("password");
    } else {
      setMessage(answer.error);
    }
  }

  async function clickChange(event) {
    event.preventDefault();
    setMessage("");
    setDone("");
    if (password === "") {
      setMessage("New password cannot be empty");
      return;
    }
    if (password.length < 6) {
      setMessage("Password must have at least 6 characters");
      return;
    }
    if (password2 === "") {
      setMessage("Type the new password again in the second box");
      return;
    }
    if (password !== password2) {
      setMessage("Passwords do not match");
      return;
    }
    const data = { email: email, code: code.trim(), new_password: password };
    const answer = await sendRequest("POST", "/reset-password", data);
    if (answer.ok) {
      setMessage("");
      setDone("Password changed. Now go to login.");
      setStep("done");
    } else {
      setMessage(answer.error);
    }
  }

  return (
    <div>
      <h1>Forgot password</h1>

      {step === "email" && (
        <form onSubmit={clickSendCode}>
          <input placeholder="Email" value={email} onChange={typeEmail} />
          <button className="main-button">Send code</button>
        </form>
      )}

      {step === "code" && (
        <form onSubmit={clickCheckCode}>
          <input
            placeholder="6-digit code"
            inputMode="numeric"
            value={code}
            onChange={typeCode}
          />
          <button className="main-button">Check code</button>
          <p className="soft small">
            No email? Check spam, or wait 1 minute and try again.
          </p>
          <button
            type="button"
            className="link-button"
            onClick={clickSendCode}
          >
            Send a new code
          </button>
        </form>
      )}

      {step === "password" && (
        <form onSubmit={clickChange}>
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
        </form>
      )}

      <p className="message">{message}</p>
      <p className="message good">{done}</p>
    </div>
  );
}

export default ForgotPage;
