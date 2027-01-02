import { useEffect, useState } from "react";
import { sendRequest } from "./api";
import Circle from "./Circle";

function GroupsPage({ openGroup }) {
  const [groups, setGroups] = useState([]);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadGroups() {
      const answer = await sendRequest("GET", "/groups");
      if (answer.ok) {
        setGroups(answer.result);
      } else {
        setMessage(answer.error);
      }
      setLoading(false);
    }
    loadGroups();
  }, []);

  function typeName(event) {
    setName(event.target.value);
  }

  async function clickCreate(event) {
    event.preventDefault();
    if (name.trim() === "") {
      setMessage("Group name cannot be empty");
      return;
    }
    const answer = await sendRequest("POST", "/groups", { name: name });
    if (answer.ok) {
      setGroups([...groups, answer.result]);
      setName("");
      setMessage("");
    } else {
      setMessage(answer.error);
    }
  }

  function showGroup(group) {
    return (
      <li key={group.id}>
        <button className="group-button" onClick={() => openGroup(group)}>
          <Circle name={group.name} />
          <span>{group.name}</span>
        </button>
      </li>
    );
  }

  return (
    <div>
      <h1>My Groups</h1>
      {!loading && groups.length === 0 && (
        <p className="soft">No groups yet. Make your first one below.</p>
      )}
      <ul>{groups.map(showGroup)}</ul>

      <form className="card" onSubmit={clickCreate}>
        <h2>Make a new group</h2>
        <div className="side-by-side">
          <input placeholder="Group name" value={name} onChange={typeName} />
          <button className="main-button">Create group</button>
        </div>
        <p className="message">{message}</p>
      </form>
    </div>
  );
}

export default GroupsPage;
