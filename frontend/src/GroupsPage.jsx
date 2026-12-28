import { useEffect, useState } from "react";
import { sendRequest } from "./api";

function GroupsPage({ openGroup }) {
  const [groups, setGroups] = useState([]);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadGroups() {
      const answer = await sendRequest("GET", "/groups");
      if (answer.ok) {
        setGroups(answer.result);
      } else {
        setMessage(answer.error);
      }
    }
    loadGroups();
  }, []);

  function typeName(event) {
    setName(event.target.value);
  }

  async function clickCreate() {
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
        <button onClick={() => openGroup(group)}>{group.name}</button>
      </li>
    );
  }

  return (
    <div>
      <h1>My Groups</h1>
      <ul>{groups.map(showGroup)}</ul>

      <h2>Make a new group</h2>
      <input placeholder="Group name" value={name} onChange={typeName} />
      <button onClick={clickCreate}>Create group</button>
      <p>{message}</p>
    </div>
  );
}

export default GroupsPage;
