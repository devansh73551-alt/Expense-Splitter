import { useEffect, useState } from "react";
import { sendRequest } from "./api";
import { showMoney } from "./money";
import Circle from "./Circle";

function GroupsPage({ openGroup }) {
  const [groups, setGroups] = useState([]);
  const [myName, setMyName] = useState("");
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

  useEffect(() => {
    async function loadMe() {
      const answer = await sendRequest("GET", "/me");
      if (answer.ok) {
        setMyName(answer.result.name);
      }
    }
    loadMe();
  }, []);

  let getBack = 0;
  let owe = 0;
  for (const group of groups) {
    if (group.my_balance_paise > 0) {
      getBack = getBack + group.my_balance_paise;
    } else {
      owe = owe - group.my_balance_paise;
    }
  }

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

  function showMyBalance(paise) {
    if (paise > 0) {
      return <span className="good-money">You get back ₹{showMoney(paise)}</span>;
    }
    if (paise < 0) {
      return <span className="bad-money">You owe ₹{showMoney(-paise)}</span>;
    }
    return <span className="soft">Settled up</span>;
  }

  function showGroup(group) {
    return (
      <li key={group.id}>
        <button className="group-button" onClick={() => openGroup(group)}>
          <Circle name={group.name} />
          <div className="group-words">
            <strong>{group.name}</strong>
            <span className="soft small">
              {group.member_count}{" "}
              {group.member_count === 1 ? "member" : "members"}
            </span>
            <span className="small">{showMyBalance(group.my_balance_paise)}</span>
          </div>
          <span className="arrow" aria-hidden="true">
            →
          </span>
        </button>
      </li>
    );
  }

  return (
    <div>
      <div className="welcome">
        <h1>{myName ? "Hi, " + myName : "Hi"}</h1>
        <p>Here is how things stand in all your groups</p>
        <div className="totals">
          <div>
            <span>You get back</span>
            <strong>{loading ? "..." : "₹" + showMoney(getBack)}</strong>
          </div>
          <div>
            <span>You owe</span>
            <strong>{loading ? "..." : "₹" + showMoney(owe)}</strong>
          </div>
        </div>
      </div>

      <h2>My Groups</h2>
      {!loading && groups.length === 0 && (
        <p className="soft">No groups yet. Make your first one below.</p>
      )}
      <ul className="groups">{groups.map(showGroup)}</ul>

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
