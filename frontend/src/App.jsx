import { useState } from "react";
import LoginPage from "./LoginPage";
import RegisterPage from "./RegisterPage";
import ForgotPage from "./ForgotPage";
import GroupsPage from "./GroupsPage";
import GroupPage from "./GroupPage";
import ProfilePage from "./ProfilePage";

function firstPage() {
  if (localStorage.getItem("token")) {
    return "groups";
  }
  return "login";
}

function App() {
  const [page, setPage] = useState(firstPage);
  const [group, setGroup] = useState(null);

  function showLogin() {
    setPage("login");
  }

  function showRegister() {
    setPage("register");
  }

  function showForgot() {
    setPage("forgot");
  }

  function showGroups() {
    setPage("groups");
  }

  function showProfile() {
    setPage("profile");
  }

  function openGroup(chosenGroup) {
    setGroup(chosenGroup);
    setPage("group");
  }

  function logout() {
    localStorage.removeItem("token");
    setPage("login");
  }

  function showTabs() {
    return (
      <nav>
        <button onClick={showGroups}>Groups</button>
        <button onClick={showProfile}>Profile</button>
        <button onClick={logout}>Logout</button>
      </nav>
    );
  }

  if (page === "login") {
    return (
      <div>
        <LoginPage afterLogin={showGroups} />
        <button onClick={showForgot}>Forgot password?</button>
        <p>New here?</p>
        <button onClick={showRegister}>Create an account</button>
      </div>
    );
  }

  if (page === "register") {
    return (
      <div>
        <RegisterPage />
        <p>Already have an account?</p>
        <button onClick={showLogin}>Go to login</button>
      </div>
    );
  }

  if (page === "forgot") {
    return (
      <div>
        <ForgotPage />
        <button onClick={showLogin}>Go to login</button>
      </div>
    );
  }

  if (page === "groups") {
    return (
      <div>
        {showTabs()}
        <GroupsPage openGroup={openGroup} />
      </div>
    );
  }

  if (page === "profile") {
    return (
      <div>
        {showTabs()}
        <ProfilePage />
      </div>
    );
  }

  return (
    <div>
      {showTabs()}
      <GroupPage group={group} goBack={showGroups} />
    </div>
  );
}

export default App;
