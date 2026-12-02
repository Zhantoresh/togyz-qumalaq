import StateMessage from "../components/StateMessage.jsx";
import { useAuth } from "../hooks/useAuth.js";
import { useOnlineStatus } from "../hooks/useOnlineStatus.js";
import { useLeaderboard } from "../hooks/useServerData.js";
import { useTranslation } from "../hooks/useTranslation.js";
import { firebaseEnabled } from "../services/firebase.js";

const MEDALS = ["🥇", "🥈", "🥉"];

export default function LeaderboardPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const online = useOnlineStatus();
  const leaderboard = useLeaderboard();

  let content;
  if (!firebaseEnabled) {
    content = <StateMessage type="info" title={t("errors.notConfigured")}>{t("errors.notConfiguredText")}</StateMessage>;
  } else if (leaderboard.isPending) {
    content = <StateMessage type="loading" title={t("leaderboard.loading")} />;
  } else if (leaderboard.isError) {
    content = (
      <StateMessage
        type={online ? "error" : "offline"}
        title={online ? t("leaderboard.error") : t("net.offlineTitle")}
        action={<button className="btn btn--small" onClick={() => leaderboard.refetch()}>{t("common.retry")}</button>}
      />
    );
  } else if (leaderboard.data.length === 0) {
    content = <StateMessage type="empty" title={t("leaderboard.empty")}>{t("leaderboard.emptyText")}</StateMessage>;
  } else {
    content = (
      <ol className="leaders">
        {leaderboard.data.map((player, index) => (
          <li key={player.uid} className={`leader ${player.uid === user?.uid ? "is-me" : ""}`}>
            <span className="leader__rank">{MEDALS[index] ?? index + 1}</span>
            <span className="leader__avatar" aria-hidden="true">
              {player.photoURL ? <img src={player.photoURL} alt="" referrerPolicy="no-referrer" /> : player.nickname.slice(0, 1).toUpperCase()}
            </span>
            <span className="leader__name">
              {player.nickname}
              {player.uid === user?.uid && <small> · {t("leaderboard.you")}</small>}
            </span>
            <span className="leader__record" title={t("leaderboard.recordTitle")}>
              {player.wins}–{player.losses}–{player.draws}
            </span>
            <span className="leader__rating">{player.rating}</span>
          </li>
        ))}
      </ol>
    );
  }

  return (
    <section className="page page--narrow">
      <div className="page__head">
        <div>
          <h1 className="page__title">{t("leaderboard.title")}</h1>
          <p className="page__lead">{t("leaderboard.lead")}</p>
        </div>
        {firebaseEnabled && (
          <button type="button" className="btn btn--ghost btn--small" onClick={() => leaderboard.refetch()} disabled={leaderboard.isFetching}>
            {leaderboard.isFetching ? t("common.updating") : t("common.refresh")}
          </button>
        )}
      </div>
      {content}
    </section>
  );
}
