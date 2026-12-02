import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router";
import StateMessage from "../components/StateMessage.jsx";
import { createRoom } from "../features/room/roomSlice.js";
import { useAuth } from "../hooks/useAuth.js";
import { useProfile } from "../hooks/useServerData.js";
import { useTranslation } from "../hooks/useTranslation.js";
import { normalizeCode } from "../services/rooms.js";

const CODE_PATTERN = /^[A-HJ-NP-Z2-9]{5}$/;

export default function OnlineLobbyPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const profile = useProfile(user.uid);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const creating = useSelector((state) => state.room.status === "connecting");
  const [createError, setCreateError] = useState("");
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState("");

  async function handleCreate() {
    setCreateError("");
    try {
      const newCode = await dispatch(createRoom({ user, profile: profile.data })).unwrap();
      navigate(`/room/${newCode}`);
    } catch (key) {
      setCreateError(t(key));
    }
  }

  function handleJoin(event) {
    event.preventDefault();
    const clean = normalizeCode(code);
    if (!CODE_PATTERN.test(clean)) {
      setCodeError(t("online.codeInvalid"));
      return;
    }
    navigate(`/room/${clean}`); // the room page joins (works the same for invite links)
  }

  return (
    <section className="page page--narrow">
      <h1 className="page__title">{t("online.title")}</h1>
      <p className="page__lead">{t("online.lead")}</p>

      <div className="lobby">
        <div className="card lobby__card">
          <h2>{t("online.createTitle")}</h2>
          <p>{t("online.createText")}</p>
          <button type="button" className="btn btn--big" onClick={handleCreate} disabled={creating}>
            {creating ? t("online.creating") : t("online.create")}
          </button>
          {createError && <StateMessage type="error" title={createError} />}
        </div>

        <form className="card lobby__card" onSubmit={handleJoin} noValidate>
          <h2>{t("online.joinTitle")}</h2>
          <p>{t("online.joinText")}</p>
          <label className="field">
            <span className="field__label">{t("online.code")}</span>
            <input
              className="code-input"
              type="text"
              inputMode="text"
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              maxLength={5}
              value={code}
              placeholder="K7Q2M"
              onChange={(event) => {
                setCodeError("");
                setCode(event.target.value.toUpperCase());
              }}
              aria-invalid={Boolean(codeError)}
            />
          </label>
          {codeError && (
            <p className="field__error" role="alert">
              {codeError}
            </p>
          )}
          <button type="submit" className="btn btn--big btn--ghost">
            {t("online.join")}
          </button>
        </form>
      </div>
    </section>
  );
}
