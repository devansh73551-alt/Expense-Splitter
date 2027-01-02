import { useEffect, useState } from "react";
import { sendRequest } from "./api";
import { makeUpiLink, showMoney, toPaise } from "./money";

function Balances({ group, members, myId, changes, afterChange }) {
  const [balances, setBalances] = useState([]);
  const [payments, setPayments] = useState([]);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadBalances() {
      const path = "/groups/" + group.id;
      const first = await sendRequest("GET", path + "/balances");
      const second = await sendRequest("GET", path + "/settle-up");
      if (first.ok && second.ok) {
        setBalances(first.result);
        setPayments(second.result);
      } else {
        setMessage(first.error || second.error);
      }
    }
    loadBalances();
  }, [group.id, changes]);

  function chooseFrom(event) {
    setFrom(event.target.value);
  }

  function chooseTo(event) {
    setTo(event.target.value);
  }

  function typeAmount(event) {
    setAmount(event.target.value);
  }

  function findName(id) {
    const member = members.find((person) => person.id === id);
    return member ? member.name : "";
  }

  async function savePayment(payment) {
    const path = "/groups/" + group.id + "/settlements";
    const answer = await sendRequest("POST", path, payment);
    if (answer.ok) {
      setFrom("");
      setTo("");
      setAmount("");
      setMessage("");
      afterChange();
    } else {
      setMessage(answer.error);
    }
  }

  function clickPaid(payment) {
    const question =
      "Did " +
      findName(payment.from_user_id) +
      " pay ₹" +
      showMoney(payment.amount_paise) +
      " to " +
      findName(payment.to_user_id) +
      "?";
    if (window.confirm(question)) {
      savePayment(payment);
    }
  }

  function clickSave(event) {
    event.preventDefault();
    const paise = toPaise(amount);
    if (from === "" || to === "") {
      setMessage("Choose both people");
      return;
    }
    if (!(paise > 0)) {
      setMessage("Write an amount more than 0");
      return;
    }
    if (paise > 1000000000) {
      setMessage("The amount is too big");
      return;
    }
    savePayment({
      from_user_id: Number(from),
      to_user_id: Number(to),
      amount_paise: paise,
    });
  }

  function showBalance(balance) {
    let text = "settled up";
    let color = "soft";
    if (balance.balance_paise > 0) {
      text = "gets back ₹" + showMoney(balance.balance_paise);
      color = "good-money";
    }
    if (balance.balance_paise < 0) {
      text = "owes ₹" + showMoney(-balance.balance_paise);
      color = "bad-money";
    }
    return (
      <li key={balance.user_id} className="row">
        <span>{balance.name}</span>
        <span className={color}>{text}</span>
      </li>
    );
  }

  function showUpi(payment) {
    const receiver = members.find((person) => person.id === payment.to_user_id);
    if (payment.from_user_id !== myId || !receiver) {
      return null;
    }
    if (receiver.upi_id === "") {
      return (
        <p className="soft small">{receiver.name} has not added a UPI ID yet</p>
      );
    }
    return (
      <div>
        <a
          className="pay-link"
          href={makeUpiLink(receiver, payment.amount_paise)}
        >
          Pay with UPI
        </a>
        <p className="soft small">UPI ID: {receiver.upi_id}</p>
      </div>
    );
  }

  function showPayment(payment) {
    return (
      <li key={payment.from_user_id + "-" + payment.to_user_id} className="item">
        <div className="top-line">
          <span>
            {findName(payment.from_user_id)} pays {findName(payment.to_user_id)}
          </span>
          <strong>₹{showMoney(payment.amount_paise)}</strong>
        </div>
        <div className="buttons">
          {showUpi(payment)}
          <button className="small-button" onClick={() => clickPaid(payment)}>
            Mark as paid
          </button>
        </div>
      </li>
    );
  }

  function showOption(member) {
    return (
      <option key={member.id} value={member.id}>
        {member.name}
      </option>
    );
  }

  return (
    <div className="card">
      <h2>Balances</h2>
      <ul>{balances.map(showBalance)}</ul>

      <h3>Settle up</h3>
      {payments.length === 0 && <p className="soft">Nobody owes anything</p>}
      <ul>{payments.map(showPayment)}</ul>

      <details>
        <summary>Record another payment</summary>
        <form onSubmit={clickSave}>
          <select value={from} onChange={chooseFrom}>
            <option value="">Who paid?</option>
            {members.map(showOption)}
          </select>
          <select value={to} onChange={chooseTo}>
            <option value="">Who received it?</option>
            {members.map(showOption)}
          </select>
          <input
            placeholder="Payment in rupees"
            inputMode="decimal"
            value={amount}
            onChange={typeAmount}
          />
          <button>Save payment</button>
        </form>
      </details>
      <p className="message">{message}</p>
    </div>
  );
}

export default Balances;
