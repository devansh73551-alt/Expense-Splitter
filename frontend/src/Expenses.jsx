import { useEffect, useState } from "react";
import { sendRequest } from "./api";
import { showDate } from "./dates";
import { showMoney } from "./money";
import ExpenseForm from "./ExpenseForm";

function Expenses({ group, members, myId, afterChange }) {
  const [expenses, setExpenses] = useState([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadExpenses() {
      const answer = await sendRequest("GET", "/groups/" + group.id + "/expenses");
      if (answer.ok) {
        setExpenses(answer.result);
      } else {
        setMessage(answer.error);
      }
    }
    loadExpenses();
  }, [group.id]);

  function clickAdd() {
    setEditing(null);
    setFormOpen(true);
  }

  function clickEdit(expense) {
    setEditing(expense);
    setFormOpen(true);
  }

  function closeForm() {
    setEditing(null);
    setFormOpen(false);
  }

  function afterSave(saved) {
    if (editing) {
      setExpenses(expenses.map((old) => (old.id === saved.id ? saved : old)));
    } else {
      setExpenses([saved, ...expenses]);
    }
    setMessage("");
    closeForm();
    afterChange();
  }

  async function clickDelete(expense) {
    if (!window.confirm("Delete " + expense.description + "?")) {
      return;
    }
    const path = "/groups/" + group.id + "/expenses/" + expense.id;
    const answer = await sendRequest("DELETE", path);
    if (answer.ok) {
      setExpenses(expenses.filter((old) => old.id !== expense.id));
      setMessage("");
      afterChange();
      if (editing && editing.id === expense.id) {
        closeForm();
      }
    } else {
      setMessage(answer.error);
    }
  }

  function findName(id) {
    const member = members.find((person) => person.id === id);
    return member ? member.name : "";
  }

  function showSplit(split) {
    return (
      <li key={split.user_id}>
        {findName(split.user_id)} ₹{showMoney(split.share_paise)}
      </li>
    );
  }

  function showExpense(expense) {
    return (
      <li key={expense.id} className="item">
        <div className="top-line">
          <strong>{expense.description}</strong>
          <strong>₹{showMoney(expense.amount_paise)}</strong>
        </div>
        <p className="soft small">
          Paid by {findName(expense.payer_id)} on {showDate(expense.created_at)}
          {expense.added_by !== expense.payer_id &&
            ", added by " + findName(expense.added_by)}
        </p>
        <ul className="shares">{expense.splits.map(showSplit)}</ul>
        {expense.added_by === myId && (
          <div className="buttons">
            <button className="small-button" onClick={() => clickEdit(expense)}>
              Edit
            </button>
            <button
              className="small-button red-button"
              onClick={() => clickDelete(expense)}
            >
              Delete
            </button>
          </div>
        )}
      </li>
    );
  }

  return (
    <div className="card">
      <h2>Expenses</h2>
      {!formOpen && (
        <button className="main-button" onClick={clickAdd}>
          Add expense
        </button>
      )}
      {formOpen && (
        <ExpenseForm
          key={editing ? editing.id : "new"}
          group={group}
          members={members}
          expense={editing}
          afterSave={afterSave}
          cancel={closeForm}
        />
      )}
      {expenses.length === 0 && <p className="soft">No expenses yet</p>}
      <ul>{expenses.map(showExpense)}</ul>
      <p className="message">{message}</p>
    </div>
  );
}

export default Expenses;
