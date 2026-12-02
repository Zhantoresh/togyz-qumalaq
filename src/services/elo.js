// Elo rating: the expected score depends on the rating difference; K = how fast ratings move.
export const START_RATING = 1200;
const K = 32;

export function expectedScore(rating, opponentRating) {
  return 1 / (1 + 10 ** ((opponentRating - rating) / 400));
}

// score: 1 = win, 0.5 = draw, 0 = loss
export function nextRating(rating, opponentRating, score) {
  return Math.round(rating + K * (score - expectedScore(rating, opponentRating)));
}
