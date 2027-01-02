import { useEffect, useState } from "react";
import { sendRequest } from "./api";
import { showDate } from "./dates";
import { showMoney } from "./money";

function Payments({ group, members, myId, changes, afterChange }) {
  const [payments, setPayments] = useState([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadPayments() {
      const path = "/groups/" + group.id + "/settlements";
      const answer = await sendRequest("GET", path);
      if (answer.ok) {
        setPayments(answer.result);
        setMessage("");
      } else {
        setMessage(answer.error);
      }
    }
    loadPayments();
  }, [group.id, changes]);

  function findName(id) {
    const member = members.find((person) => person.id === id);
    return member ? member.name : "";
  }

  async function change(method, path) {
    const start = "/groups/" + group.id + "/settlements/";
    const answer = await sendRequest(method, start + path);
    if (answer.ok) {
      afterChange();
    } else {
      setMessage(answer.error);
    }
  }

  function clickReceived(payment) {
    change("POST", payment.id + "/received");
  }

  function clickNotPaid(payment) {
    const question =
      "Change ₹" +
      showMoney(payment.amount_paise) +
      " from " +
      findName(payment.from_user_id) +
      " to " +
      findName(payment.to_user_id) +
      " back to unpaid?";
    if (window.confirm(question)) {
      change("DELETE", payment.id);
    }
  }

  function showStatus(payment) {
    if (payment.received) {
      return <p className="small good-money">Received</p>;
    }
    if (payment.to_user_id === myId) {
      return <p className="soft small">Did you get this money?</p>;
    }
    return (
      <p className="soft small">
        Waiting for {findName(payment.to_user_id)} to confirm
      </p>
    );
  }

  function showButtons(payment) {
    if (payment.to_user_id === myId) {
      return (
        <div className="buttons">
          {!payment.received && (
            <button
              className="small-button"
              onClick={() => clickReceived(payment)}
            >
              Received
            </button>
          )}
          <button
            className="small-button red-button"
            onClick={() => clickNotPaid(payment)}
          >
            Not received
          </button>
        </div>
      );
    }
    if (payment.from_user_id === myId && !payment.received) {
      return (
        <div className="buttons">
          <button className="small-button" onClick={() => clickNotPaid(payment)}>
            Not paid
          </button>
        </div>
      );
    }
    return null;
  }

  function showPayment(payment) {
    return (
      <li key={payment.id} className="item">
        <div className="top-line">
          <span>
            {findName(payment.from_user_id)} paid {findName(payment.to_user_id)}
          </span>
          <strong>₹{showMoney(payment.amount_paise)}</strong>
        </div>
        <p className="soft small">{showDate(payment.created_at)}</p>
        {showStatus(payment)}
        {showButtons(payment)}
      </li>
    );
  }

  return (
    <div className="card">
      <h2>Payment history</h2>
      {payments.length === 0 && <p className="soft">No payments yet</p>}
      <ul>{payments.map(showPayment)}</ul>
      <p className="message">{message}</p>
    </div>
  );
}

export default Payments;
