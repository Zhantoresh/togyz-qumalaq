import { useSettings } from "../hooks/useSettings.js";
import Board from "./Board.jsx";
import MoveHistory from "./MoveHistory.jsx";
import PlayerCard from "./PlayerCard.jsx";

// The game layout shared by vs Bot, Pass & Play and Online:
//   phones:  opponent card → board → your card → controls → history
//   desktop: players on the left, the board in the middle, history on the right
// players: [cardProps for side 0, cardProps for side 1]
export default function GameScreen({ board, players, perspective, movePairs, controls, banner }) {
  const { boardTheme } = useSettings();
  const top = 1 - perspective;
  return (
    <div className="game">
      <aside className="game__players">
        <PlayerCard {...players[top]} side={top} />
        <PlayerCard {...players[perspective]} side={perspective} />
      </aside>
      <div className="game__center">
        {banner}
        <div className="game__board-wrap">
          <Board {...board} perspective={perspective} theme={boardTheme} names={players.map((player) => player.name)} />
        </div>
        <div className="game__controls">{controls}</div>
      </div>
      <aside className="game__side">
        <MoveHistory pairs={movePairs} names={players.map((player) => player.name)} />
      </aside>
    </div>
  );
}
