import { useEffect, useState } from "react";
import LoginPage from "./LoginPage";
import RegisterPage from "./RegisterPage";
import ForgotPage from "./ForgotPage";
import GroupsPage from "./GroupsPage";
import GroupPage from "./GroupPage";
import ProfilePage from "./ProfilePage";

const loginPages = ["login", "register", "forgot"];

function checkPlace(place) {
  const loggedIn = localStorage.getItem("token") !== null;
  const start = { page: loggedIn ? "groups" : "login", group: null };
  if (!place || !place.page) {
    return start;
  }
  if (loginPages.includes(place.page) === loggedIn) {
    return start;
  }
  return place;
}

function App() {
  const [place, setPlace] = useState(() => checkPlace(window.history.state));
  const page = place.page;
  const group = place.group;

  useEffect(() => {
    function pressBack(event) {
      setPlace(checkPlace(event.state));
    }
    window.addEventListener("popstate", pressBack);
    return () => window.removeEventListener("popstate", pressBack);
  }, []);

  function goTo(newPage, newGroup = null) {
    if (newPage === page) {
      return;
    }
    const newPlace = { page: newPage, group: newGroup };
    window.history.pushState(newPlace, "");
    setPlace(newPlace);
  }

  function showLogin() {
    goTo("login");
  }

  function showRegister() {
    goTo("register");
  }

  function showForgot() {
    goTo("forgot");
  }

  function showGroups() {
    goTo("groups");
  }

  function showProfile() {
    goTo("profile");
  }

  function openGroup(chosenGroup) {
    goTo("group", chosenGroup);
  }

  function startAtGroups() {
    const newPlace = { page: "groups", group: null };
    window.history.replaceState(newPlace, "");
    setPlace(newPlace);
  }

  function logout() {
    if (!window.confirm("Are you sure you want to log out?")) {
      return;
    }
    localStorage.removeItem("token");
    goTo("login");
  }

  function showTabs() {
    return (
      <nav className="tabs">
        <button
          className={page === "profile" ? "" : "open-tab"}
          onClick={showGroups}
        >
          Groups
        </button>
        <button
          className={page === "profile" ? "open-tab" : ""}
          onClick={showProfile}
        >
          Profile
        </button>
        <button className="logout" onClick={logout}>
          Logout
        </button>
      </nav>
    );
  }

  function showAppName() {
    return (
      <div>
        <p className="app-name">Hostel Expense Splitter</p>
        <p className="app-line">Share the bills, not the arguments</p>
      </div>
    );
  }

  if (page === "login") {
    return (
      <div className="login-page">
        {showAppName()}
        <div className="card">
          <LoginPage afterLogin={startAtGroups} />
          <div className="below-form">
            <button className="link-button" onClick={showForgot}>
              Forgot password?
            </button>
          </div>
        </div>
        <p className="below-form">
          New here?{" "}
          <button className="link-button" onClick={showRegister}>
            Create an account
          </button>
        </p>
      </div>
    );
  }

  if (page === "register") {
    return (
      <div className="login-page">
        {showAppName()}
        <div className="card">
          <RegisterPage />
        </div>
        <p className="below-form">
          Already have an account?{" "}
          <button className="link-button" onClick={showLogin}>
            Go to login
          </button>
        </p>
      </div>
    );
  }

  if (page === "forgot") {
    return (
      <div className="login-page">
        {showAppName()}
        <div className="card">
          <ForgotPage />
        </div>
        <p className="below-form">
          <button className="link-button" onClick={showLogin}>
            Go to login
          </button>
        </p>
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
      <GroupPage
        key={group.id}
        group={group}
        goBack={showGroups}
        afterDelete={startAtGroups}
      />
    </div>
  );
}

export default App;
