import { showMoney } from "./money";

function MyBalance({ balances, myId }) {
  const mine = balances.find((balance) => balance.user_id === myId);
  if (!mine) {
    return null;
  }

  const paise = mine.balance_paise;
  if (paise > 0) {
    return (
      <div className="my-balance get">
        <span>You get back</span>
        <strong>₹{showMoney(paise)}</strong>
      </div>
    );
  }
  if (paise < 0) {
    return (
      <div className="my-balance owe">
        <span>You owe</span>
        <strong>₹{showMoney(-paise)}</strong>
      </div>
    );
  }
  return (
    <div className="my-balance">
      <span>You are settled up</span>
      <strong>₹0.00</strong>
    </div>
  );
}

export default MyBalance;
