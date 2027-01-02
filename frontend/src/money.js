export function toPaise(rupees) {
  return Math.round(Number(rupees) * 100);
}

export function toRupees(paise) {
  return (paise / 100).toFixed(2);
}

export function showMoney(paise) {
  return (paise / 100).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function makeUpiLink(receiver, paise) {
  return (
    "upi://pay?pa=" +
    receiver.upi_id +
    "&pn=" +
    encodeURIComponent(receiver.name) +
    "&am=" +
    toRupees(paise) +
    "&cu=INR&tn=" +
    encodeURIComponent("Hostel Expense Splitter")
  );
}
