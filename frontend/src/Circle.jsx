function Circle({ name }) {
  const letter = Array.from(name)[0].toUpperCase();
  return <span className="circle">{letter}</span>;
}

export default Circle;
