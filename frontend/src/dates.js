export function showDate(time) {
  return new Date(time).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
}
