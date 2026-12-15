import { useRef, useState } from "react";
import Home from "./pages/Home";
import CharacterCreation from "./pages/CharacterCreation";
import Game from "./pages/Game";
import LifeSummary from "./pages/LifeSummary";

import { createCharacter } from "./services/api";

import "./styles/global.css";

function App() {
  const [screen, setScreen] = useState("home");
  const [character, setCharacter] = useState(null);
  const [biography, setBiography] = useState(null);

  const creationLock = useRef(false);

  const startLife = async (data) => {
    if (creationLock.current) return;

    creationLock.current = true;

    try {
      const savedCharacter = await createCharacter(data);

      if (!savedCharacter || !savedCharacter._id) {
        throw new Error("The server could not create your character.");
      }

      setCharacter(savedCharacter);
      setBiography(null);
      setScreen("game");
    } finally {
      creationLock.current = false;
    }
  };

  const finishLife = (result) => {
    if (!result?.character || !result?.biography) {
      console.error("Invalid life completion response:", result);
      return;
    }

    setCharacter(result.character);
    setBiography(result.biography);
    setScreen("summary");
  };

  const returnHome = () => {
    setScreen("home");
  };

  return (
    <div className="app">
      {screen === "home" && (
        <Home onStart={() => setScreen("create")} />
      )}

      {screen === "create" && (
        <CharacterCreation
          onBack={returnHome}
          onCreate={startLife}
        />
      )}

      {screen === "game" && character && (
        <Game
          character={character}
          onHome={returnHome}
          onFinishLife={finishLife}
        />
      )}

      {screen === "summary" && character && (
        <LifeSummary
          character={character}
          biography={biography}
          onHome={returnHome}
        />
      )}

      {!["home", "create", "game", "summary"].includes(screen) && (
        <main className="error-page">
          <h1>Something went wrong.</h1>
          <p>We couldn't open this part of your life.</p>

          <button
            type="button"
            className="primary-btn"
            onClick={returnHome}
          >
            Return Home
          </button>
        </main>
      )}
    </div>
  );
}

export default App;