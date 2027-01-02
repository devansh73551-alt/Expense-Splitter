import { useState } from "react";
import { sendRequest } from "./api";
import { toPaise, toRupees } from "./money";

function firstForm(members, expense) {
  const values = {};

  if (expense) {
    const chosen = [];
    for (const split of expense.splits) {
      chosen.push(split.user_id);
      if (expense.split_type === "exact") {
        values[split.user_id] = toRupees(split.value);
      }
      if (expense.split_type === "percent") {
        values[split.user_id] = String(split.value);
      }
    }
    return {
      description: expense.description,
      amount: toRupees(expense.amount_paise),
      payer: String(expense.payer_id),
      splitType: expense.split_type,
      chosen: chosen,
      values: values,
    };
  }

  return {
    description: "",
    amount: "",
    payer: "",
    splitType: "equal",
    chosen: members.map((member) => member.id),
    values: values,
  };
}

function ExpenseForm({ group, members, expense, afterSave, cancel }) {
  const start = firstForm(members, expense);
  const [description, setDescription] = useState(start.description);
  const [amount, setAmount] = useState(start.amount);
  const [payer, setPayer] = useState(start.payer);
  const [splitType, setSplitType] = useState(start.splitType);
  const [chosen, setChosen] = useState(start.chosen);
  const [values, setValues] = useState(start.values);
  const [message, setMessage] = useState("");

  function typeDescription(event) {
    setDescription(event.target.value);
  }

  function typeAmount(event) {
    setAmount(event.target.value);
  }

  function choosePayer(event) {
    setPayer(event.target.value);
  }

  function chooseSplitType(event) {
    setSplitType(event.target.value);
    setValues({});
  }

  function tickMember(id) {
    if (chosen.includes(id)) {
      setChosen(chosen.filter((other) => other !== id));
    } else {
      setChosen([...chosen, id]);
    }
  }

  function typeValue(id, text) {
    setValues({ ...values, [id]: text });
  }

  function findMistake() {
    const paise = toPaise(amount);
    if (description.trim() === "") {
      return "Write what the expense was for";
    }
    if (!(paise > 0)) {
      return "Write an amount more than 0";
    }
    if (paise > 1000000000) {
      return "The amount is too big";
    }
    if (payer === "") {
      return "Choose who paid";
    }
    if (chosen.length === 0) {
      return "Choose at least one person";
    }
    if (splitType !== "equal") {
      for (const id of chosen) {
        const value = Number(values[id] || 0);
        if (!(value >= 0)) {
          return "Write only numbers in the split";
        }
        if (splitType === "percent" && !Number.isInteger(value)) {
          return "Use whole numbers for percentages";
        }
      }
    }
    return "";
  }

  function makeSplit(id) {
    const value = values[id] || 0;
    if (splitType === "exact") {
      return { user_id: id, value: toPaise(value) };
    }
    if (splitType === "percent") {
      return { user_id: id, value: Number(value) };
    }
    return { user_id: id };
  }

  async function clickSave(event) {
    event.preventDefault();
    const mistake = findMistake();
    if (mistake) {
      setMessage(mistake);
      return;
    }

    const data = {
      description: description,
      amount_paise: toPaise(amount),
      payer_id: Number(payer),
      split_type: splitType,
      splits: chosen.map(makeSplit),
    };

    let method = "POST";
    let path = "/groups/" + group.id + "/expenses";
    if (expense) {
      method = "PUT";
      path = path + "/" + expense.id;
    }

    const answer = await sendRequest(method, path, data);
    if (answer.ok) {
      afterSave(answer.result);
    } else {
      setMessage(answer.error);
    }
  }

  function showPayer(member) {
    return (
      <option key={member.id} value={member.id}>
        {member.name}
      </option>
    );
  }

  function showMember(member) {
    const ticked = chosen.includes(member.id);
    return (
      <li key={member.id} className="sharer">
        <label>
          <input
            type="checkbox"
            checked={ticked}
            onChange={() => tickMember(member.id)}
          />
          {member.name}
        </label>
        {ticked && splitType !== "equal" && (
          <input
            placeholder={splitType === "exact" ? "Rupees" : "Percent"}
            inputMode="decimal"
            value={values[member.id] || ""}
            onChange={(event) => typeValue(member.id, event.target.value)}
          />
        )}
      </li>
    );
  }

  return (
    <form className="expense-form" onSubmit={clickSave}>
      <h3>{expense ? "Edit expense" : "New expense"}</h3>
      <input
        placeholder="What was it for?"
        value={description}
        onChange={typeDescription}
      />
      <input
        placeholder="Amount in rupees"
        inputMode="decimal"
        value={amount}
        onChange={typeAmount}
      />
      <select value={payer} onChange={choosePayer}>
        <option value="">Who paid?</option>
        {members.map(showPayer)}
      </select>
      <select value={splitType} onChange={chooseSplitType}>
        <option value="equal">Split equally</option>
        <option value="exact">Exact amounts</option>
        <option value="percent">Percentages</option>
      </select>

      <h3>Who shares it?</h3>
      <ul>{members.map(showMember)}</ul>
      <div className="side-by-side">
        <button className="main-button">Save</button>
        <button type="button" onClick={cancel}>
          Cancel
        </button>
      </div>
      <p className="message">{message}</p>
    </form>
  );
}

export default ExpenseForm;
