// Match structure: six ends, four stones per team per end, hammer to
// the team that did not score in the previous end. A blank end (nobody
// scores) keeps the hammer where it is.

import { MATCH, TEAMS } from './config.js';
import { distanceToButton, isInHouse } from './stonePhysics.js';

export function otherTeam(teamId) {
  return teamId === 'dockers' ? 'harbour' : 'dockers';
}

// Proper curling scoring: only the team with the stone closest to the
// button scores, one point for each of its stones in the house that is
// closer than the opponent's best stone.
export function countScore(stones) {
  const inHouse = stones
    .filter((stone) => isInHouse(stone))
    .map((stone) => ({ stone, dist: distanceToButton(stone) }))
    .sort((a, b) => a.dist - b.dist);
  if (inHouse.length === 0) {
    return { scoringTeam: null, points: 0, counting: [], blankEnd: true };
  }
  const scoringTeam = inHouse[0].stone.team;
  const opponentBest = inHouse.find((entry) => entry.stone.team !== scoringTeam);
  const counting = inHouse.filter(
    (entry) =>
      entry.stone.team === scoringTeam &&
      (!opponentBest || entry.dist < opponentBest.dist),
  );
  return {
    scoringTeam,
    points: counting.length,
    counting: counting.map((entry) => entry.stone),
    blankEnd: false,
    closestDistance: inHouse[0].dist,
  };
}

// Who is currently counting, mid-end, for HUD and AI decisions.
export function currentCount(stones) {
  const result = countScore(stones);
  return { team: result.scoringTeam, points: result.points };
}

export class MatchState {
  constructor() {
    this.end = 1;
    this.endsTotal = MATCH.ends;
    this.stonesPerTeam = MATCH.stonesPerTeamPerEnd;
    this.hammer = MATCH.firstHammer;
    this.scores = { dockers: 0, harbour: 0 };
    // Per-end results for the scoreboard: [{dockers, harbour}, ...]
    this.endScores = [];
    this.thrown = { dockers: 0, harbour: 0 };
    this.matchOver = false;
    this.winner = null;
    this.lastEndSummary = '';
  }

  // The hammer team throws last, so the other team leads off the end.
  firstThrower() {
    return otherTeam(this.hammer);
  }

  stonesRemaining(teamId) {
    return this.stonesPerTeam - this.thrown[teamId];
  }

  totalThrown() {
    return this.thrown.dockers + this.thrown.harbour;
  }

  // Whose delivery is next, given alternating throws.
  teamToThrow() {
    if (this.totalThrown() >= this.stonesPerTeam * 2) return null;
    const first = this.firstThrower();
    return this.totalThrown() % 2 === 0 ? first : otherTeam(first);
  }

  isLastStoneOfEnd() {
    return this.totalThrown() === this.stonesPerTeam * 2 - 1;
  }

  recordThrow(teamId) {
    this.thrown[teamId] += 1;
  }

  hammerLabel() {
    return `HAMMER: ${TEAMS[this.hammer].name}`;
  }

  scoreLabel() {
    return `${TEAMS.dockers.name} ${this.scores.dockers} — ${this.scores.harbour} ${TEAMS.harbour.name}`;
  }

  // Score the finished end, update the hammer, and report what happened.
  scoreEnd(stones) {
    const result = countScore(stones);
    const endScore = { dockers: 0, harbour: 0 };
    if (result.blankEnd) {
      // Blank end: nobody scores, hammer stays where it is.
      this.lastEndSummary = `End ${this.end}: blank end. ${TEAMS[this.hammer].name} keep the hammer.`;
    } else {
      endScore[result.scoringTeam] = result.points;
      this.scores[result.scoringTeam] += result.points;
      const nextHammer = otherTeam(result.scoringTeam);
      this.lastEndSummary =
        `End ${this.end}: ${TEAMS[result.scoringTeam].name} score ${result.points}. ` +
        `Hammer passes to ${TEAMS[nextHammer].name}.`;
      this.hammer = nextHammer;
    }
    this.endScores.push(endScore);
    return { ...result, endScore, summary: this.lastEndSummary };
  }

  // Move to the next end, or finish the match.
  advanceEnd() {
    if (this.end >= this.endsTotal) {
      this.matchOver = true;
      if (this.scores.dockers > this.scores.harbour) this.winner = 'dockers';
      else if (this.scores.harbour > this.scores.dockers) this.winner = 'harbour';
      else this.winner = null; // a draw on the ferry sheet
      return false;
    }
    this.end += 1;
    this.thrown = { dockers: 0, harbour: 0 };
    return true;
  }

  winnerLabel() {
    if (!this.matchOver) return '';
    if (!this.winner) return 'A drawn match — honours even on the ferry sheet.';
    return `${TEAMS[this.winner].name} win the night ${this.scores.dockers}–${this.scores.harbour}.`;
  }

  // Staged-scene helper: set a believable mid-match state directly.
  stageState({ end, hammer, scores, endScores, thrown }) {
    this.end = end;
    this.hammer = hammer;
    this.scores = { ...scores };
    this.endScores = endScores.map((entry) => ({ ...entry }));
    this.thrown = { ...thrown };
    this.matchOver = false;
    this.winner = null;
  }
}
