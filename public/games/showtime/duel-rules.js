const duelRules = (() => {
  const combos = {
    triple: { name: 'トリプル', splash: 'TRIPLE' },
    stairs: { name: '連番', splash: 'STAIRS' },
    pair: { name: 'ペア', splash: 'PAIR' },
    none: { name: '役なし', splash: 'NO COMBO' }
  };

  function hasShowBonus(p) { return p.showIndex !== null && !p.rerolled; }

  function handScore(p) {
    const [a, b, c] = [...p.hand].sort((x, y) => x - y);
    const isTriple = a === c;
    const shown = p.showIndex !== null;
    let combo = combos.none;
    const bonuses = [];
    if (isTriple) {
      combo = combos.triple;
    } else if (a === b || b === c) {
      combo = combos.pair;
      bonuses.push({ label: combo.name, points: 2 });
    } else if (a + 1 === b && b + 1 === c) {
      combo = combos.stairs;
      bonuses.push({ label: combo.name, points: 4 });
    }
    if (hasShowBonus(p)) bonuses.push({ label: 'SHOW', points: 2 });
    const value = bonuses.reduce((total, bonus) => total + bonus.points, a + b + c);
    const rank = shown && p.claim && isTriple ? 7 - a : 0;
    return { value, bonuses, isTriple, combo, rank, failed: Boolean(p.claim && !isTriple) };
  }

  function compare(a, b) {
    if (a.failed !== b.failed) return a.failed ? -1 : 1;
    if (a.rank || b.rank) return a.rank - b.rank;
    return a.value - b.value;
  }

  function rankName(face) { return face === 1 ? 'ピンゾロ' : face + 'のトリプル'; }

  function possibleOpponents({ faces, opponentClaim, rerolled, lastClaim, automatic = false, anticipate = false }) {
    const outcomes = [];
    const trial = [...faces];
    function count() {
      if (trial.length < 3) {
        for (let face = 1; face <= 6; face++) {
          trial.push(face);
          count();
          trial.pop();
        }
        return;
      }
      const triple = trial.every(face => face === trial[0]);
      const claim = opponentClaim || triple && (automatic || anticipate && faces.length === 2);
      const opponent = handScore({ hand: trial, showIndex: automatic || faces.length === 2 ? 1 : null, claim, rerolled });
      // A previously exposed bluff weakens the signal from a triple declaration.
      const weight = opponentClaim && opponent.isTriple ? (lastClaim === 'bluff' ? 2 : 6) : 1;
      outcomes.push({ hand: opponent, weight });
    }
    count();
    return outcomes;
  }

  // Two points for a win and one for a draw, weighted by the public declaration.
  function showdownPoints(hand, outcomes) {
    let total = 0;
    for (const opponent of outcomes) {
      const difference = compare(hand, opponent.hand);
      if (difference > 0) total += 2 * opponent.weight;
      else if (difference === 0) total += opponent.weight;
    }
    return total;
  }

  function bestReroll({ hand, publicIndex, ...table }) {
    const outcomes = possibleOpponents(table);
    function points(dice, rerolled) {
      // Compare a kept SHOW bonus with each legal reroll and its public outcome.
      const scored = handScore({ hand: dice, showIndex: (publicIndex + 1) % 3, rerolled, claim: dice.every(face => face === dice[0]) });
      return showdownPoints(scored, outcomes);
    }
    let best = 6 * points(hand, false);
    let choice = null;
    for (const index of hand.keys()) {
      if (index === publicIndex) continue;
      const trial = [...hand];
      let sum = 0;
      for (let face = 1; face <= 6; face++) {
        trial[index] = face;
        sum += points(trial, true);
      }
      if (sum > best) {
        best = sum;
        choice = index;
      }
    }
    return choice;
  }

  return { combos, hasShowBonus, handScore, compare, rankName, possibleOpponents, showdownPoints, bestReroll };
})();
