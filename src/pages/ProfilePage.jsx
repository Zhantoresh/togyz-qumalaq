import { useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router";
import StateMessage from "../components/StateMessage.jsx";
import { selectProgress } from "../features/progress/progressSlice.js";
import { useAuth } from "../hooks/useAuth.js";
import { useGameHistory, useProfile, useUpdateNickname } from "../hooks/useServerData.js";
import { useTranslation } from "../hooks/useTranslation.js";
import { ACHIEVEMENTS } from "../services/achievements.js";

export default function ProfilePage() {
  const { t, language } = useTranslation();
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const profile = useProfile(user.uid);
  const history = useGameHistory(user.uid);
  const progress = useSelector(selectProgress);
  const unlocked = new Set([...progress.achievements.map((item) => item.id), ...(profile.data?.achievements ?? [])]);
  const date = new Intl.DateTimeFormat(language, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  return (
    <section className="page profile">
      <div className="profile__head card">
        <div className="profile__avatar" aria-hidden="true">
          {user.photoURL ? <img src={user.photoURL} alt="" referrerPolicy="no-referrer" /> : user.displayName.slice(0, 1).toUpperCase()}
        </div>
        <div className="profile__who">
          {profile.isPending ? (
            <StateMessage type="loading" title={t("profile.loading")} />
          ) : profile.isError ? (
            <StateMessage type="error" title={t("profile.error")} action={<button className="btn btn--small" onClick={() => profile.refetch()}>{t("common.retry")}</button>} />
          ) : (
            <NicknameForm uid={user.uid} nickname={profile.data?.nickname ?? user.displayName} />
          )}
          <p className="profile__email">{user.email}</p>
        </div>
        <button
          type="button"
          className="btn btn--ghost btn--small"
          onClick={async () => {
            await signOut();
            navigate("/", { replace: true });
          }}
        >
          {t("profile.signOut")}
        </button>
      </div>

      {profile.data && (
        <dl className="stats">
          <div className="stat stat--rating">
            <dt>{t("profile.rating")}</dt>
            <dd>{profile.data.rating}</dd>
          </div>
          <div className="stat">
            <dt>{t("profile.wins")}</dt>
            <dd>{profile.data.wins}</dd>
          </div>
          <div className="stat">
            <dt>{t("profile.losses")}</dt>
            <dd>{profile.data.losses}</dd>
          </div>
          <div className="stat">
            <dt>{t("profile.draws")}</dt>
            <dd>{profile.data.draws}</dd>
          </div>
        </dl>
      )}

      <section className="card">
        <h2>{t("profile.achievements")}</h2>
        <ul className="achievements">
          {ACHIEVEMENTS.map((achievement) => {
            const has = unlocked.has(achievement.id);
            return (
              <li key={achievement.id} className={`achievement ${has ? "is-unlocked" : ""}`}>
                <span className="achievement__icon" aria-hidden="true">
                  {has ? achievement.icon : "🔒"}
                </span>
                <span>
                  <strong>{t(`achievements.${achievement.id}.title`)}</strong>
                  <small>{t(`achievements.${achievement.id}.text`)}</small>
                </span>
                <span className="visually-hidden">{has ? t("profile.unlocked") : t("profile.locked")}</span>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="card">
        <h2>{t("profile.history")}</h2>
        {history.isPending ? (
          <StateMessage type="loading" title={t("profile.historyLoading")} />
        ) : history.isError ? (
          <StateMessage type="error" title={t("profile.historyError")} action={<button className="btn btn--small" onClick={() => history.refetch()}>{t("common.retry")}</button>} />
        ) : history.data.length === 0 ? (
          <StateMessage type="empty" title={t("profile.historyEmpty")} />
        ) : (
          <ul className="games">
            {history.data.map((item) => (
              <li key={item.id} className={`games__item games__item--${item.result}`}>
                <span className="games__result">{t(`profile.result.${item.result}`)}</span>
                <span className="games__opponent">
                  {item.mode === "bot" ? t("bot.name", { level: t(`bot.levels.${item.botLevel}.title`) }) : item.opponentName}
                </span>
                <span className="games__score">
                  {item.myStones} : {item.opponentStones}
                </span>
                <span className="games__rating">
                  {item.mode === "online" && item.ratingAfter !== item.ratingBefore
                    ? `${item.ratingAfter > item.ratingBefore ? "+" : ""}${item.ratingAfter - item.ratingBefore}`
                    : ""}
                </span>
                <span className="games__date">{item.finishedAt ? date.format(item.finishedAt) : ""}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  );
}

// Controlled form with validation and a TanStack mutation (optimistic cache update on success).
function NicknameForm({ uid, nickname }) {
  const { t } = useTranslation();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(nickname);
  const [error, setError] = useState("");
  const update = useUpdateNickname(uid);

  async function handleSubmit(event) {
    event.preventDefault();
    const clean = value.trim();
    if (clean.length < 2 || clean.length > 24) {
      setError(t("profile.nicknameLength"));
      return;
    }
    try {
      await update.mutateAsync(clean);
      setEditing(false);
    } catch {
      setError(t("profile.nicknameFailed"));
    }
  }

  if (!editing) {
    return (
      <div className="nickname">
        <h1 className="page__title">{nickname}</h1>
        <button
          type="button"
          className="btn btn--ghost btn--small"
          onClick={() => {
            setValue(nickname);
            setError("");
            setEditing(true);
          }}
        >
          ✎ {t("profile.edit")}
        </button>
      </div>
    );
  }
  return (
    <form className="nickname nickname--edit" onSubmit={handleSubmit} noValidate>
      <label className="field">
        <span className="field__label">{t("profile.nickname")}</span>
        <input
          type="text"
          value={value}
          maxLength={24}
          autoFocus
          onChange={(event) => {
            setError("");
            setValue(event.target.value);
          }}
        />
      </label>
      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}
      <div className="nickname__actions">
        <button type="submit" className="btn btn--small" disabled={update.isPending}>
          {update.isPending ? t("common.saving") : t("common.save")}
        </button>
        <button type="button" className="btn btn--ghost btn--small" onClick={() => setEditing(false)}>
          {t("common.cancel")}
        </button>
      </div>
    </form>
  );
}
