import { useEffect, useState } from "react";
import { sendRequest } from "./api";
import Circle from "./Circle";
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
      <div className="profile-top">
        <Circle name={user.name} />
        <div>
          <h1>{user.name}</h1>
          <p className="soft">{user.email}</p>
        </div>
      </div>

      <div className="sections">
        <button
          className={section === "info" ? "open-section" : ""}
          onClick={showInfo}
        >
          Personal info
        </button>
        <button
          className={section === "password" ? "open-section" : ""}
          onClick={showPassword}
        >
          Password and security
        </button>
      </div>

      {section === "info" && <PersonalInfo user={user} afterSave={setUser} />}
      {section === "password" && <ChangePassword />}
    </div>
  );
}

export default ProfilePage;
