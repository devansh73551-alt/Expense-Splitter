import { useState } from "react";
import LoginPage from "./LoginPage";
import RegisterPage from "./RegisterPage";
import GroupsPage from "./GroupsPage";
import GroupPage from "./GroupPage";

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

  function showGroups() {
    setPage("groups");
  }

  function openGroup(chosenGroup) {
    setGroup(chosenGroup);
    setPage("group");
  }

  function logout() {
    localStorage.removeItem("token");
    setPage("login");
  }

  if (page === "login") {
    return (
      <div>
        <LoginPage afterLogin={showGroups} />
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

  if (page === "groups") {
    return (
      <div>
        <button onClick={logout}>Logout</button>
        <GroupsPage openGroup={openGroup} />
      </div>
    );
  }

  return (
    <div>
      <button onClick={logout}>Logout</button>
      <GroupPage group={group} goBack={showGroups} />
    </div>
  );
}

export default App;
