const TOURNAMENT_CFG = {
  MAX_TEAMS: 20,
  MATCHES_PER_DAY: 2,
  DAILY_START_HOUR: 13,              // 13:00 WIB
  DAILY_END_HOUR: 21,                // Batas akhir 21:00 WIB
  MATCH_DURATION_MINUTES: 90,
  SECOND_MATCH_OFFSET_MINUTES: 150,  // Match ke-2 mulai 15:30 WIB
  PUBG_TEAMS_PER_ROUND: 5,
  PUBG_ROUNDS_COUNT: 4
};

const DIVISIONS = ["MLBB", "VALORANT", "PUBG"];
const ENGINE_STORAGE_PREFIX = "ratu_arena_t2_";

function getEngineKey(div) {
  return `${ENGINE_STORAGE_PREFIX}${div.toUpperCase()}`;
}

function todayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatWIB(minutesFromMidnight) {
  const h = Math.floor(minutesFromMidnight / 60);
  const m = minutesFromMidnight % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")} WIB`;
}

function calcSlot(matchIndex, startDateStr) {
  const perDay = TOURNAMENT_CFG.MATCHES_PER_DAY;
  const dayOffset = Math.floor(matchIndex / perDay);
  const slotInDay = matchIndex % perDay;

  const [y, m, d] = (startDateStr || todayISO()).split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + dayOffset);

  const baseMin = TOURNAMENT_CFG.DAILY_START_HOUR * 60;
  let startMin = baseMin + (slotInDay === 0 ? 0 : TOURNAMENT_CFG.SECOND_MATCH_OFFSET_MINUTES);
  const maxEndMin = TOURNAMENT_CFG.DAILY_END_HOUR * 60;

  if (startMin + TOURNAMENT_CFG.MATCH_DURATION_MINUTES > maxEndMin) {
    dt.setDate(dt.getDate() + 1);
    startMin = baseMin;
  }

  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, "0");
  const dd = String(dt.getDate()).padStart(2, "0");

  return {
    date: `${yy}-${mm}-${dd}`,
    time: formatWIB(startMin),
    endTime: formatWIB(startMin + TOURNAMENT_CFG.MATCH_DURATION_MINUTES)
  };
}

function fetchRegisteredTeams(div) {
  const upper = div.toUpperCase();
  const keys = [
    `teams_${upper}`,
    `registeredTeams_${upper}`,
    `ratu_arena_teams_${upper}`,
    "ratu_arena_teams",
    "participants"
  ];

  for (const k of keys) {
    const raw = localStorage.getItem(k);
    if (!raw) continue;
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const list = parsed
          .filter((item) => {
            if (typeof item === "string") return true;
            const g = (item.game || item.division || item.category || "").toUpperCase();
            if (!g) return true;
            if (upper === "PUBG") return g.includes("PUBG");
            return g === upper;
          })
          .map((item, idx) =>
            typeof item === "string" ? item : (item.teamName || item.name || item.team || `Tim ${idx + 1}`)
          )
          .slice(0, TOURNAMENT_CFG.MAX_TEAMS);

        if (list.length > 0) return list;
      }
    } catch (_) {}
  }

  return Array.from({ length: TOURNAMENT_CFG.MAX_TEAMS }, (_, i) => `${upper} Team ${String(i + 1).padStart(2, "0")}`);
}

function makeMatch(state, { id, stage, stageLabel, roundNumber, teams, chainStep = null, winner = null, status = "Terjadwal" }) {
  const idx = state.matches.length;
  const slot = calcSlot(idx, state.startDate);
  // JavaScript Object
  return {
    id,
    division: state.division,
    stage,
    stageLabel,
    roundNumber,
    matchNumber: idx + 1,
    chainStep,
    teams,
    teamA: teams[0] || null,
    teamB: teams[1] || null,
    winner,
    status, // "Terjadwal" | "Selesai"
    date: slot.date,
    time: slot.time,
    endTime: slot.endTime,
    completedAt: null
  };
}

function buildInitialDivisionState(div, startDateStr = null) {
  const upper = div.toUpperCase();
  const startDate = startDateStr || todayISO();
  const allTeams = fetchRegisteredTeams(upper);

  const state = {
    division: upper,
    startDate,
    allTeams,
    matches: [],
    // Tim pemenang yang sedang berada di halaman pemenang menunggu jadwal berikutnya
    waitingWinners: [],
    // Riwayat pemenang per tahap/ronde untuk ditampilkan di halaman pemenang
    winnerHistory: [],
    // Khusus MLBB/VALORANT: fase beruntun 5 tim
    chainState: {
      active: false,
      step: 0,
      queue: [],      // Tim penantang tersisa (Tim 3, Tim 4, Tim 5)
      qualified: []   // Maksimal 4 tim lolos ke semifinal
    },
    champion: null
  };

  if (upper === "PUBG") {
    // 4 ronde, masing-masing 5 tim (total 20 tim)
    for (let r = 1; r <= TOURNAMENT_CFG.PUBG_ROUNDS_COUNT; r++) {
      const slice = allTeams.slice((r - 1) * 5, r * 5);
      state.matches.push(
        //JavaScript Object
        makeMatch(state, {
          id: `PUBG-R${r}`,
          stage: "PUBG_ROUND",
          stageLabel: `Ronde ${r} (5 Tim)`,
          roundNumber: r,
          teams: slice
        })
      );
    }
  } else {
    // MLBB / VALORANT: Ronde 1 -> 20 tim (10 match 1v1)
    //JavaScript Looping
    let mCount = 1;
    for (let i = 0; i < allTeams.length; i += 2) {
      if (!allTeams[i] || !allTeams[i + 1]) continue;
      state.matches.push(
        //JavaScript Object
        makeMatch(state, {
          id: `${upper}-R1-M${mCount++}`,
          stage: "R1",
          stageLabel: "Ronde 1 (20 Tim)",
          roundNumber: 1,
          teams: [allTeams[i], allTeams[i + 1]]
        })
      );
    }
  }

  localStorage.setItem(getEngineKey(upper), JSON.stringify(state));
  return state;
}

function loadTournamentState(div) {
  const upper = div.toUpperCase();
  const raw = localStorage.getItem(getEngineKey(upper));
  if (!raw) return buildInitialDivisionState(upper);
  try {
    return JSON.parse(raw);
  } catch (_) {
    return buildInitialDivisionState(upper);
  }
}

function saveTournamentState(state) {
  localStorage.setItem(getEngineKey(state.division), JSON.stringify(state));
}

function resetTournamentDivision(div, startDateStr = null) {
  const upper = div.toUpperCase();
  localStorage.removeItem(getEngineKey(upper));
  return buildInitialDivisionState(upper, startDateStr || todayISO());
}

/**
 * Memindahkan tim dari waitingWinners saat mereka ditarik kembali ke jadwal pertandingan.
 */
function consumeWaitingTeams(state, teamsToPull) {
  const pullSet = new Set(teamsToPull);
  state.waitingWinners = state.waitingWinners.filter((w) => !pullSet.has(w.team));
}

function addWaitingWinner(state, { team, stageLabel, roundNumber, nextActionNote }) {
  // Hindari duplikat tim yang sama sedang menunggu di tahap yang sama
  const exists = state.waitingWinners.some(
    (w) => w.team === team && w.roundNumber === roundNumber && w.stageLabel === stageLabel
  );
  if (!exists) {
    state.waitingWinners.push({
      team,
      stageLabel,
      roundNumber,
      statusText: "Menunggu Jadwal Lanjutan",
      note: nextActionNote,
      wonAt: new Date().toISOString()
    });
  }

  state.winnerHistory.push({
    team,
    stageLabel,
    roundNumber,
    note: nextActionNote,
    timestamp: new Date().toISOString()
  });
}

function scheduleTwoTeamPairs(state, stage, stageLabel, roundNumber, teamsList) {
  consumeWaitingTeams(state, teamsList);
  let idx = 1;
  for (let i = 0; i < teamsList.length; i += 2) {
    if (!teamsList[i] || !teamsList[i + 1]) break;
    state.matches.push(
      makeMatch(state, {
        id: `${state.division}-${stage}-M${idx++}`,
        stage,
        stageLabel,
        roundNumber,
        teams: [teamsList[i], teamsList[i + 1]]
      })
    );
  }
}

function beginChainFiveStage(state, fiveWinners) {
  consumeWaitingTeams(state, fiveWinners);
  const [t1, t2, ...rest] = fiveWinners;

  state.chainState = {
    active: true,
    step: 1,
    queue: [...rest], // [Tim 3, Tim 4, Tim 5]
    qualified: []
  };

  state.matches.push(
    makeMatch(state, {
      id: `${state.division}-CHAIN5-S1`,
      stage: "CHAIN_5",
      stageLabel: "Ronde Beruntun 5 Tim (Duel 1/4)",
      roundNumber: 3,
      chainStep: 1,
      teams: [t1, t2]
    })
  );
}

function progressChainFive(state, completedMatch, winner, loser) {
  if (!state.chainState.qualified.includes(winner) && state.chainState.qualified.length < 4) {
    state.chainState.qualified.push(winner);
  }

  // Tim yang menang di duel ini masuk halaman pemenang menunggu jadwal lanjutan
  addWaitingWinner(state, {
    team: winner,
    stageLabel: `Ronde Beruntun (Duel ${completedMatch.chainStep}/4)`,
    roundNumber: 3,
    nextActionNote:
      state.chainState.qualified.length < 4
        ? "Lolos ke 4 besar, menunggu ronde beruntun selesai untuk jadwal Semifinal"
        : "Slot 4 besar lengkap, siap masuk jadwal Semifinal"
  });

  // Jika masih ada tim penantang di antrean, tim kalah melawan penantang berikutnya
  if (state.chainState.queue.length > 0 && state.chainState.qualified.length < 4) {
    const nextChallenger = state.chainState.queue.shift();
    const nextStep = (completedMatch.chainStep || 1) + 1;
    state.chainState.step = nextStep;

    state.matches.push(
      makeMatch(state, {
        id: `${state.division}-CHAIN5-S${nextStep}`,
        stage: "CHAIN_5",
        stageLabel: `Ronde Beruntun 5 Tim (Duel ${nextStep}/4)`,
        roundNumber: 3,
        chainStep: nextStep,
        teams: [loser, nextChallenger]
      })
    );
    return;
  }

  while (state.chainState.qualified.length < 4 && state.chainState.queue.length > 0) {
    state.chainState.qualified.push(state.chainState.queue.shift());
  }

  if (state.chainState.qualified.length === 4) {
    state.chainState.active = false;
    // 4 tim pemenang masuk ke jadwal pertandingan (2 ronde / 2 match semifinal)
    scheduleTwoTeamPairs(state, "SEMI", "Semifinal (4 Tim)", 4, state.chainState.qualified);
  }
}

function progressPubgDivision(state, match, winner) {
  if (match.stage === "PUBG_ROUND") {
    const remainingRounds = TOURNAMENT_CFG.PUBG_ROUNDS_COUNT - state.winnerHistory.filter((h) => h.stage === "PUBG_ROUND").length;

    // Catat riwayat ronde PUBG
    state.winnerHistory.push({
      team: winner,
      stage: "PUBG_ROUND",
      stageLabel: `Ronde ${match.roundNumber} (5 Tim)`,
      roundNumber: match.roundNumber,
      note: "Menunggu jadwal lanjutan (target 4 pemenang ronde masuk Grand Final)",
      timestamp: new Date().toISOString()
    });

    const existsWaiting = state.waitingWinners.some((w) => w.team === winner && w.roundNumber === match.roundNumber);
    if (!existsWaiting) {
      state.waitingWinners.push({
        team: winner,
        stageLabel: `Ronde ${match.roundNumber} (5 Tim)`,
        roundNumber: match.roundNumber,
        statusText: "Menunggu Jadwal Lanjutan",
        note:
          remainingRounds > 0
            ? `Menunggu pemenang ronde berikutnya (${4 - state.waitingWinners.length}/4 pemenang terkumpul)`
            : "4 pemenang terkumpul, siap masuk Grand Final",
        wonAt: new Date().toISOString()
      });
    }

    const roundMatches = state.matches.filter((m) => m.stage === "PUBG_ROUND");
    const allRoundsDone = roundMatches.every((m) => m.status === "Selesai" && m.winner);
    const roundWinners = roundMatches.map((m) => m.winner).filter(Boolean);

    if (allRoundsDone && roundWinners.length === 4) {
      consumeWaitingTeams(state, roundWinners);
      state.matches.push(
        makeMatch(state, {
          id: "PUBG-FINAL",
          stage: "PUBG_FINAL",
          stageLabel: "Grand Final PUBG (4 Tim)",
          roundNumber: 5,
          teams: roundWinners
        })
      );
    }
  } else if (match.stage === "PUBG_FINAL") {
    state.champion = winner;
    state.waitingWinners = [];
    state.winnerHistory.push({
      team: winner,
      stage: "CHAMPION",
      stageLabel: "Juara Utama PUBG",
      roundNumber: 5,
      note: "Juara bertahan di halaman pemenang sampai tombol Reset ditekan panitia",
      timestamp: new Date().toISOString()
    });
  }
}

function progressBracketDivision(state, match, winner, loser) {
  if (match.stage === "CHAIN_5") {
    progressChainFive(state, match, winner, loser);
    return;
  }

  if (match.stage === "FINAL") {
    state.champion = winner;
    state.waitingWinners = [];
    state.winnerHistory.push({
      team: winner,
      stage: "CHAMPION",
      stageLabel: "Juara Utama",
      roundNumber: match.roundNumber,
      note: "Juara bertahan di halaman pemenang sampai tombol Reset ditekan panitia",
      timestamp: new Date().toISOString()
    });
    return;
  }

  const nextNoteMap = {
    R1: "Menunggu jadwal lanjutan Ronde 2 (10 pemenang terkumpul → 5 pertandingan)",
    R2: "Menunggu jadwal lanjutan Ronde Beruntun 5 Tim (5 pemenang terkumpul)",
    SEMI: "Menunggu jadwal lanjutan Grand Final (2 pemenang semifinal → pertandingan puncak)"
  };

  addWaitingWinner(state, {
    team: winner,
    stageLabel: match.stageLabel,
    roundNumber: match.roundNumber,
    nextActionNote: nextNoteMap[match.stage] || "Menunggu jadwal lanjutan"
  });

  const stageMatches = state.matches.filter((m) => m.stage === match.stage);
  const allDone = stageMatches.every((m) => m.status === "Selesai" && m.winner);
  if (!allDone) return;

  const winners = stageMatches.map((m) => m.winner);

  if (match.stage === "R1" && winners.length === 10) {
    // 10 tim masuk lagi ke jadwal pertandingan (5 match)
    scheduleTwoTeamPairs(state, "R2", "Ronde 2 (10 Tim)", 2, winners);
  } else if (match.stage === "R2" && winners.length === 5) {
    // 5 tim masuk ke jadwal pertandingan ronde beruntun
    beginChainFiveStage(state, winners);
  } else if (match.stage === "SEMI" && winners.length === 2) {
    // 2 tim pemenang tanding lagi di Grand Final
    scheduleTwoTeamPairs(state, "FINAL", "Grand Final", 5, winners);
  }
}

function setMatchWinner(div, matchId, chosenWinner) {
  const upper = div.toUpperCase();
  const state = loadTournamentState(upper);
  const match = state.matches.find((m) => m.id === matchId);

  if (!match) return { ok: false, error: "Pertandingan tidak ditemukan." };
  if (!match.teams.includes(chosenWinner)) {
    return { ok: false, error: "Tim pemenang tidak terdaftar pada pertandingan ini." };
  }
  if (match.status === "Selesai") {
    return { ok: false, error: "Pertandingan sudah selesai. Gunakan Reset jika ingin mengulang." };
  }

  const loser = match.teams.find((t) => t !== chosenWinner) || null;
  match.winner = chosenWinner;
  match.loser = loser;
  match.status = "Selesai";
  match.completedAt = new Date().toISOString();

  if (upper === "PUBG") {
    progressPubgDivision(state, match, chosenWinner);
  } else {
    progressBracketDivision(state, match, chosenWinner, loser);
  }

  saveTournamentState(state);
  return { ok: true, state };
}