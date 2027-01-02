import { useEffect, useState } from "react";
import { sendRequest } from "./api";
import Circle from "./Circle";
import Expenses from "./Expenses";
import MyBalance from "./MyBalance";
import Balances from "./Balances";
import Payments from "./Payments";

function GroupPage({ group, goBack, afterDelete }) {
  const [members, setMembers] = useState([]);
  const [balances, setBalances] = useState([]);
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [changes, setChanges] = useState(0);
  const [myId, setMyId] = useState(null);
  const [deleteMessage, setDeleteMessage] = useState("");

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

  useEffect(() => {
    async function loadMe() {
      const answer = await sendRequest("GET", "/me");
      if (answer.ok) {
        setMyId(answer.result.id);
      } else {
        setMessage(answer.error);
      }
    }
    loadMe();
  }, []);

  function afterChange() {
    setChanges(changes + 1);
  }

  function typeEmail(event) {
    setEmail(event.target.value);
  }

  async function clickAdd(event) {
    event.preventDefault();
    if (email.trim() === "") {
      setMessage("Email cannot be empty");
      return;
    }
    const path = "/groups/" + group.id + "/members";
    const answer = await sendRequest("POST", path, { email: email });
    if (answer.ok) {
      setMembers([...members, answer.result]);
      afterChange();
      setEmail("");
      setMessage("");
    } else {
      setMessage(answer.error);
    }
  }

  async function clickDelete() {
    const question =
      "Delete " +
      group.name +
      " for everyone? Its expenses and payments will be gone forever.";
    if (!window.confirm(question)) {
      return;
    }
    const answer = await sendRequest("DELETE", "/groups/" + group.id);
    if (answer.ok) {
      afterDelete();
    } else {
      setDeleteMessage(answer.error);
    }
  }

  function showMember(member) {
    return (
      <li key={member.id} className="member">
        <Circle name={member.name} />
        <div>
          <strong>{member.name}</strong>
          <p className="soft small">{member.email}</p>
        </div>
      </li>
    );
  }

  return (
    <div>
      <div className="group-top">
        <button
          className="back-button"
          aria-label="Back to groups"
          title="Back to groups"
          onClick={goBack}
        >
          ←
        </button>
        <h1>{group.name}</h1>
      </div>

      <MyBalance balances={balances} myId={myId} />

      <form className="card" onSubmit={clickAdd}>
        <h2>Members</h2>
        <ul className="members">{members.map(showMember)}</ul>
        <div className="side-by-side">
          <input
            placeholder="Friend's email"
            value={email}
            onChange={typeEmail}
          />
          <button>Add member</button>
        </div>
        <p className="message">{message}</p>
      </form>

      <Balances
        group={group}
        members={members}
        myId={myId}
        balances={balances}
        setBalances={setBalances}
        changes={changes}
        afterChange={afterChange}
      />
      <Expenses
        group={group}
        members={members}
        myId={myId}
        afterChange={afterChange}
      />
      <Payments
        group={group}
        members={members}
        myId={myId}
        changes={changes}
        afterChange={afterChange}
      />

      {group.created_by === myId && (
        <div className="card">
          <h2>Delete group</h2>
          <p className="soft small">
            You made this group, so only you can delete it. Everyone must be
            settled up, and every payment must be confirmed first.
          </p>
          <p className="message">{deleteMessage}</p>
          <button className="red-button" onClick={clickDelete}>
            Delete group
          </button>
        </div>
      )}
    </div>
  );
}

export default GroupPage;
