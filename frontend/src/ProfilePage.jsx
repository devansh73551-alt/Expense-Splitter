import { useEffect, useState } from "react";
import { sendRequest } from "./api";
import PersonalInfo from "./PersonalInfo";
import ChangePassword from "./ChangePassword";

function ProfilePage() {
  const [user, setUser] = useState(null);
  const [section, setSection] = useState("info");
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadUser() {
      const answer = await sendRequest("GET", "/me");
      if (answer.ok) {
        setUser(answer.result);
      } else {
        setMessage(answer.error);
      }
    }
    loadUser();
  }, []);

  function showInfo() {
    setSection("info");
  }

  function showPassword() {
    setSection("password");
  }

  if (user === null) {
    return <p>{message || "Loading..."}</p>;
  }

  return (
    <div>
      <h1>{user.name}</h1>
      <p>{user.email}</p>

      <button onClick={showInfo}>Personal info</button>
      <button onClick={showPassword}>Password and security</button>

      {section === "info" && <PersonalInfo user={user} afterSave={setUser} />}
      {section === "password" && <ChangePassword />}
    </div>
  );
}

export default ProfilePage;
