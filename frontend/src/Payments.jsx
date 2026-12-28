import { useEffect, useState } from "react";
import { sendRequest } from "./api";
import { toRupees } from "./money";

function Payments({ group, members, changes, afterChange }) {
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

  function showDate(time) {
    return new Date(time).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
    });
  }

  async function clickUndo(payment) {
    const question =
      "Undo the payment of ₹" +
      toRupees(payment.amount_paise) +
      " from " +
      findName(payment.from_user_id) +
      " to " +
      findName(payment.to_user_id) +
      "?";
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
      <li key={payment.id}>
        {showDate(payment.created_at)}: {findName(payment.from_user_id)} paid{" "}
        {findName(payment.to_user_id)} ₹{toRupees(payment.amount_paise)}
        <button onClick={() => clickUndo(payment)}>Undo</button>
      </li>
    );
  }

  return (
    <div>
      <h2>Payment history</h2>
      {payments.length === 0 && <p>No payments yet</p>}
      <ul>{payments.map(showPayment)}</ul>
      <p>{message}</p>
    </div>
  );
}

export default Payments;
