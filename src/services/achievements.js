// Achievements: which ones a finished game earns. Names and descriptions are in the i18n
// dictionaries ("achievements.<id>.title" / ".text").
export const ACHIEVEMENTS = [
  { id: "first_game", icon: "🎲" },
  { id: "first_win", icon: "🏆" },
  { id: "first_tuzdyk", icon: "✦" },
  { id: "beat_medium", icon: "🥈" },
  { id: "beat_hard", icon: "🥇" },
  { id: "big_win", icon: "💯" },
  { id: "online_win", icon: "🌐" },
];

export const achievementById = (id) => ACHIEVEMENTS.find((item) => item.id === id);

// summary: { mode, mySide, position, botLevel }
export function earnedAchievements({ mode, mySide, position, botLevel }) {
  if (!position.result || mySide == null) return [];
  const won = position.result.winner === mySide;
  const earned = ["first_game"];
  if (won) earned.push("first_win");
  if (position.tuzdyk[mySide] !== -1) earned.push("first_tuzdyk");
  if (won && mode === "bot" && (botLevel === "medium" || botLevel === "hard")) earned.push("beat_medium");
  if (won && mode === "bot" && botLevel === "hard") earned.push("beat_hard");
  if (won && position.qazans[mySide] >= 100) earned.push("big_win");
  if (won && mode === "online") earned.push("online_win");
  return earned;
}
