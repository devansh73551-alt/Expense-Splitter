import { useState } from "react";
import { sendRequest } from "./api";

function PersonalInfo({ user, afterSave }) {
  const [name, setName] = useState(user.name);
  const [upi, setUpi] = useState(user.upi_id);
  const [message, setMessage] = useState("");

  function typeName(event) {
    setName(event.target.value);
  }

  function typeUpi(event) {
    setUpi(event.target.value);
  }

  async function clickSave() {
    const upiId = upi.trim();
    if (name.trim() === "") {
      setMessage("Name cannot be empty");
      return;
    }
    if (upiId !== "" && !/^[a-zA-Z0-9._-]+@[a-zA-Z0-9]+$/.test(upiId)) {
      setMessage("A UPI ID looks like name@bank");
      return;
    }
    const data = { name: name, upi_id: upiId };
    const answer = await sendRequest("PUT", "/me", data);
    if (answer.ok) {
      afterSave(answer.result);
      setName(answer.result.name);
      setUpi(answer.result.upi_id);
      setMessage("Saved");
    } else {
      setMessage(answer.error);
    }
  }

  return (
    <div>
      <h2>Personal info</h2>
      <label>
        Name
        <input value={name} onChange={typeName} />
      </label>
      <label>
        UPI ID
        <input placeholder="name@bank" value={upi} onChange={typeUpi} />
      </label>
      <p>Your group members can see your UPI ID, so they can pay you.</p>
      <p>Email: {user.email}</p>
      <button onClick={clickSave}>Save</button>
      <p>{message}</p>
    </div>
  );
}

export default PersonalInfo;
