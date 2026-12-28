import { useEffect, useState } from "react";
import { sendRequest } from "./api";

function GroupPage({ group, goBack }) {
  const [members, setMembers] = useState([]);
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadMembers() {
      const path = "/groups/" + group.id + "/members";
      const answer = await sendRequest("GET", path);
      if (answer.ok) {
        setMembers(answer.result);
      } else {
        setMessage(answer.error);
      }
    }
    loadMembers();
  }, [group.id]);

  function typeEmail(event) {
    setEmail(event.target.value);
  }

  async function clickAdd() {
    const path = "/groups/" + group.id + "/members";
    const answer = await sendRequest("POST", path, { email: email });
    if (answer.ok) {
      setMembers([...members, answer.result]);
      setEmail("");
      setMessage("");
    } else {
      setMessage(answer.error);
    }
  }

  function showMember(member) {
    return (
      <li key={member.id}>
        {member.name} ({member.email})
      </li>
    );
  }

  return (
    <div>
      <button onClick={goBack}>Back to groups</button>
      <h1>{group.name}</h1>

      <h2>Members</h2>
      <ul>{members.map(showMember)}</ul>
      <input placeholder="Friend's email" value={email} onChange={typeEmail} />
      <button onClick={clickAdd}>Add member</button>
      <p>{message}</p>
    </div>
  );
}

export default GroupPage;
