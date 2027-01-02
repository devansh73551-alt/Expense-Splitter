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

  async function clickUndo(payment) {
    const question =
      "Change ₹" +
      showMoney(payment.amount_paise) +
      " to " +
      findName(payment.to_user_id) +
      " back to not paid?";
    if (!window.confirm(question)) {
      return;
    }
    const path = "/groups/" + group.id + "/settlements/" + payment.id;
    const answer = await sendRequest("DELETE", path);
    if (answer.ok) {
      afterChange();
    } else {
      setMessage(answer.error);
    }
  }

  function showPayment(payment) {
    return (
      <li key={payment.id} className="row">
        <div>
          {findName(payment.from_user_id)} paid {findName(payment.to_user_id)}{" "}
          <strong>₹{showMoney(payment.amount_paise)}</strong>
          <p className="soft small">{showDate(payment.created_at)}</p>
        </div>
        {payment.from_user_id === myId && (
          <button className="small-button" onClick={() => clickUndo(payment)}>
            Not paid
          </button>
        )}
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
