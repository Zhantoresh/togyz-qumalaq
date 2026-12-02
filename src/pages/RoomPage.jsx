import { useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { Link, useParams } from "react-router";
import GameOverDialog from "../components/GameOverDialog.jsx";
import GameScreen from "../components/GameScreen.jsx";
import PageLoader from "../components/PageLoader.jsx";
import StateMessage from "../components/StateMessage.jsx";
import { joinRoom } from "../features/room/roomSlice.js";
import { toastShown } from "../features/ui/toastsSlice.js";
import { useAuth } from "../hooks/useAuth.js";
import { useGame } from "../hooks/useGame.js";
import { useGameClock, useNow } from "../hooks/useGameClock.js";
import { useGameRecorder } from "../hooks/useGameRecorder.js";
import { PRESENCE_TIMEOUT_MS, useRoom } from "../hooks/useRoom.js";
import { useProfile } from "../hooks/useServerData.js";
import { useTranslation } from "../hooks/useTranslation.js";
import { normalizeCode } from "../services/rooms.js";

export default function RoomPage() {
  const { t } = useTranslation();
  const { code: rawCode } = useParams();
  const code = normalizeCode(rawCode);
  const { user } = useAuth();
  const profile = useProfile(user.uid);
  const dispatch = useDispatch();
  const room = useRoom(code, user);
  const game = useGame();
  const joining = useRef(false);

  // opened an invite link: join as the second player automatically
  const data = room.room;
  const canJoin = data && room.mySide === null && data.status === "waiting" && data.playerUids.length < 2;
  useEffect(() => {
    if (!canJoin || joining.current || profile.isPending) return;
    joining.current = true; // one join request at a time (the room update ends the waiting)
    dispatch(joinRoom({ code, user, profile: profile.data }))
      .unwrap()
      .catch(() => {})
      .finally(() => {
        joining.current = false;
      });
  }, [canJoin, profile.isPending, profile.data, dispatch, code, user]);

  if (room.status === "error") {
    return (
      <section className="page page--narrow">
        <StateMessage type="error" title={t(room.error ?? "errors.room.network")} action={<Link className="btn" to="/online">{t("online.backToLobby")}</Link>} />
      </section>
    );
  }
  if (!data || room.status === "connecting") return <PageLoader />;
  if (room.mySide === null) {
    return data.status === "waiting" ? (
      <PageLoader />
    ) : (
      <section className="page page--narrow">
        <StateMessage type="error" title={t("errors.room.full")} action={<Link className="btn" to="/online">{t("online.backToLobby")}</Link>} />
      </section>
    );
  }
  if (data.status === "waiting") return <WaitingRoom code={code} />;
  return <OnlineGame room={room} game={game} />;
}

function WaitingRoom({ code }) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const link = `${window.location.origin}${window.location.pathname}#/room/${code}`;

  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({ title: t("app.name"), text: t("online.shareText", { code }), url: link });
      } else {
        await navigator.clipboard.writeText(link);
        dispatch(toastShown({ kind: "success", key: "online.linkCopied" }));
      }
    } catch {
      // the share sheet was closed — nothing to do
    }
  }

  return (
    <section className="page page--narrow waiting">
      <h1 className="page__title">{t("online.waitingTitle")}</h1>
      <p className="page__lead">{t("online.waitingText")}</p>
      <div className="waiting__code" aria-label={t("online.code")}>
        {code.split("").map((char, i) => (
          <span key={i}>{char}</span>
        ))}
      </div>
      <div className="waiting__actions">
        <button type="button" className="btn btn--big" onClick={share}>
          {t("online.share")}
        </button>
        <Link to="/online" className="btn btn--ghost">
          {t("online.backToLobby")}
        </Link>
      </div>
      <div className="waiting__dots" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
    </section>
  );
}

function OnlineGame({ room, game }) {
  const { t } = useTranslation();
  const data = room.room;
  const mySide = room.mySide;
  const opponentSide = 1 - mySide;
  const opponent = data.players[opponentSide];
  const [dialogClosed, setDialogClosed] = useState(null);
  const gameId = `${data.code}-${data.round}`;
  const summary = useGameRecorder({ mySide, gameId, opponentName: opponent?.name, opponentRating: opponent?.rating });

  const turn = game.position.turn;
  const playing = data.status === "playing";
  const secondsLeft = useGameClock(data.turnStartedAt, room.turnLimitMs, playing && !game.over.over);
  const now = useNow(5000);
  const opponentOnline = opponent && now - (data.presence[opponent.uid] ?? 0) < PRESENCE_TIMEOUT_MS;
  const canClaim = playing && turn === opponentSide && secondsLeft === 0;

  const players = [0, 1].map((side) => {
    const player = data.players[side];
    const myTurn = turn === side && playing && !game.animating;
    return {
      name: player?.name ?? "—",
      photoURL: player?.photoURL,
      rating: player?.rating,
      stones: game.display.qazans[side],
      active: turn === side && playing,
      online: side === mySide ? true : Boolean(opponentOnline),
      timer: myTurn ? secondsLeft : null,
      status: !playing ? "" : myTurn ? (side === mySide ? t("game.yourTurn") : t("online.theirTurn")) : side === opponentSide && !opponentOnline ? t("online.offline") : "",
    };
  });

  const outcome = game.over.winner === null ? "draw" : game.over.winner === mySide ? "win" : "loss";
  const showDialog = game.over.over && !game.animating && dialogClosed !== gameId;
  const iAskedRematch = data.rematch[mySide];
  const theyAskedRematch = data.rematch[opponentSide];

  return (
    <section className="page page--game">
      <GameScreen
        perspective={mySide}
        players={players}
        movePairs={game.movePairs}
        banner={
          <>
            {room.actionError && (
              <StateMessage type="error" title={t(room.actionError)} action={<button className="btn btn--small" onClick={room.clearError}>{t("common.ok")}</button>} />
            )}
            {canClaim && (
              <StateMessage type="info" title={t("online.timeUp", { name: opponent?.name })} action={<button className="btn btn--small" onClick={room.claimTimeout}>{t("online.claim")}</button>} />
            )}
          </>
        }
        board={{
          pits: game.display.pits,
          qazans: game.display.qazans,
          tuzdyk: game.display.tuzdyk,
          turn: game.animating ? game.game.animation.player : turn,
          legalMoves: game.legalMoves,
          onPlay: room.move,
          active: game.active,
          hand: game.hand,
          lastMove: game.lastMove,
        }}
        controls={
          <>
            <span className="room-code">
              {t("online.room")} <strong>{data.code}</strong>
            </span>
            <button type="button" className="btn btn--ghost" onClick={room.resign} disabled={!playing}>
              ⚑ {t("game.resign")}
            </button>
            {data.status === "finished" && (
              <button type="button" className="btn" onClick={room.rematch} disabled={iAskedRematch}>
                {iAskedRematch ? t("online.rematchWaiting") : t("online.rematch")}
              </button>
            )}
          </>
        }
      />
      {showDialog && (
        <GameOverDialog
          outcome={outcome}
          reason={game.over.reason}
          score={game.position.qazans}
          names={data.players.map((player) => player?.name ?? "—")}
          achievements={summary.newAchievements}
          ratingChange={summary.ratingChange}
          onClose={() => setDialogClosed(gameId)}
        >
          <button type="button" className="btn" onClick={room.rematch} disabled={iAskedRematch}>
            {iAskedRematch ? t("online.rematchWaiting") : theyAskedRematch ? t("online.acceptRematch") : t("online.rematch")}
          </button>
          <Link to="/online" className="btn btn--ghost">
            {t("online.backToLobby")}
          </Link>
        </GameOverDialog>
      )}
    </section>
  );
}
