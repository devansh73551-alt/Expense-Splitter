import { useState } from "react";

function App() {
  const [count, setCount] = useState(10);

  function decreaseOne() {
    setCount(count - 1);
  }

  return <button onClick={decreaseOne}> {count} times</button>;
}

export default App;