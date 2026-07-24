// Client-side rendering and interaction for the Flask-backed Sudoku
const SIZE = 9;
const SCOREBOARD_STORAGE_KEY = 'sudoku-top10-scores';
let puzzle = [];
let solution = [];
let hintsUsed = 0;
let gameStartedAt = null;
let currentDifficulty = 'medium';
let timerInterval = null;
let isDarkMode = false;

function getStoredScores() {
  try {
    const raw = localStorage.getItem(SCOREBOARD_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (error) {
    return [];
  }
}

function saveScoreEntry(entry) {
  const scores = getStoredScores();
  scores.push(entry);
  scores.sort((a, b) => {
    if (a.timeTaken !== b.timeTaken) return a.timeTaken - b.timeTaken;
    if (a.hintsUsed !== b.hintsUsed) return a.hintsUsed - b.hintsUsed;
    return a.createdAt - b.createdAt;
  });
  const topScores = scores.slice(0, 10);
  localStorage.setItem(SCOREBOARD_STORAGE_KEY, JSON.stringify(topScores));
  renderScoreboard();
}

function formatTime(seconds) {
  const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
  const secs = String(seconds % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

function updateTimer() {
  const timer = document.getElementById('game-timer');
  if (!timer || !gameStartedAt) return;
  const elapsed = Math.max(0, Math.floor((Date.now() - gameStartedAt) / 1000));
  timer.textContent = formatTime(elapsed);
}

function startTimer() {
  if (timerInterval) clearInterval(timerInterval);
  gameStartedAt = Date.now();
  updateTimer();
  timerInterval = window.setInterval(updateTimer, 1000);
}

function stopTimer() {
  if (timerInterval) clearInterval(timerInterval);
  timerInterval = null;
}

function renderScoreboard() {
  const scoreboardList = document.getElementById('scoreboard-list');
  const scores = getStoredScores();
  if (!scoreboardList) return;

  if (!scores.length) {
    scoreboardList.innerHTML = '<tr><td colspan="5" class="scoreboard-empty">No scores yet.</td></tr>';
    return;
  }

  scoreboardList.innerHTML = scores.map((entry, index) => {
    return `
      <tr>
        <td>#${index + 1}</td>
        <td>${entry.playerName}</td>
        <td>${entry.timeTaken}s</td>
        <td>${entry.difficulty}</td>
        <td>${entry.hintsUsed}</td>
      </tr>
    `;
  }).join('');
}

function updateCellClasses() {
  const boardDiv = document.getElementById('sudoku-board');
  if (!boardDiv) return;
  const inputs = Array.from(boardDiv.getElementsByTagName('input'));
  inputs.forEach((inp, idx) => {
    const row = Math.floor(idx / SIZE);
    const col = idx % SIZE;
    inp.className = 'sudoku-cell';
    if ((Math.floor(row / 3) + Math.floor(col / 3)) % 2 === 1) {
      inp.classList.add('block-dark');
    }
    if (inp.dataset.prefilled === 'true') {
      inp.classList.add('prefilled');
    }
    if (inp.dataset.invalid === 'true') {
      inp.classList.add('incorrect');
    }
  });
}

function applyConflictHighlight() {
  const boardDiv = document.getElementById('sudoku-board');
  if (!boardDiv) return;
  const inputs = Array.from(boardDiv.getElementsByTagName('input'));
  const values = Array.from({length: SIZE}, () => Array(SIZE).fill(0));
  inputs.forEach((inp, idx) => {
    const row = Math.floor(idx / SIZE);
    const col = idx % SIZE;
    const value = inp.value ? parseInt(inp.value, 10) : 0;
    values[row][col] = value;
    inp.dataset.invalid = 'false';
  });

  const conflictCells = new Set();
  for (let row = 0; row < SIZE; row++) {
    for (let col = 0; col < SIZE; col++) {
      const value = values[row][col];
      if (!value) continue;
      const rowConflict = values[row].filter((cell) => cell === value).length > 1;
      const colConflict = Array.from({length: SIZE}, (_, r) => values[r][col]).filter((cell) => cell === value).length > 1;
      const startRow = Math.floor(row / 3) * 3;
      const startCol = Math.floor(col / 3) * 3;
      let boxConflict = 0;
      for (let r = startRow; r < startRow + 3; r++) {
        for (let c = startCol; c < startCol + 3; c++) {
          if (values[r][c] === value) boxConflict += 1;
        }
      }
      if (rowConflict || colConflict || boxConflict > 1) {
        conflictCells.add(row * SIZE + col);
      }
    }
  }

  inputs.forEach((inp, idx) => {
    if (conflictCells.has(idx)) {
      inp.dataset.invalid = 'true';
    }
  });

  updateCellClasses();
}

function createBoardElement() {
  const boardDiv = document.getElementById('sudoku-board');
  boardDiv.innerHTML = '';
  for (let i = 0; i < SIZE; i++) {
    const rowDiv = document.createElement('div');
    rowDiv.className = 'sudoku-row';
    for (let j = 0; j < SIZE; j++) {
      const input = document.createElement('input');
      input.type = 'text';
      input.maxLength = 1;
      input.className = 'sudoku-cell';
      if ((Math.floor(i / 3) + Math.floor(j / 3)) % 2 === 1) {
        input.classList.add('block-dark');
      }
      input.dataset.row = i;
      input.dataset.col = j;
      input.dataset.prefilled = 'false';
      input.dataset.invalid = 'false';
      input.addEventListener('input', (e) => {
        const val = e.target.value.replace(/[^1-9]/g, '');
        e.target.value = val;
        if (!e.target.disabled) {
          const row = Number(e.target.dataset.row);
          const col = Number(e.target.dataset.col);
          puzzle[row][col] = val ? parseInt(val, 10) : 0;
        }
        applyConflictHighlight();
      });
      rowDiv.appendChild(input);
    }
    boardDiv.appendChild(rowDiv);
  }
}

function renderPuzzle(puz, sol = null) {
  puzzle = puz;
  solution = sol || [];
  hintsUsed = 0;
  createBoardElement();
  const boardDiv = document.getElementById('sudoku-board');
  const inputs = boardDiv.getElementsByTagName('input');
  for (let i = 0; i < SIZE; i++) {
    for (let j = 0; j < SIZE; j++) {
      const idx = i * SIZE + j;
      const val = puzzle[i][j];
      const inp = inputs[idx];
      if (val !== 0) {
        inp.value = val;
        inp.disabled = true;
        inp.dataset.prefilled = 'true';
      } else {
        inp.value = '';
        inp.disabled = false;
        inp.dataset.prefilled = 'false';
      }
    }
  }
  updateCellClasses();
  startTimer();
}

async function newGame() {
  const difficulty = document.getElementById('difficulty-selector').value;
  currentDifficulty = difficulty;
  const res = await fetch(`/new?difficulty=${difficulty}&clues=${difficulty === 'easy' ? 38 : difficulty === 'hard' ? 28 : 32}`);
  const data = await res.json();
  renderPuzzle(data.puzzle, data.solution);
  const msg = document.getElementById('message');
  msg.textContent = '';
  msg.style.color = '';
}

function toggleScoreboard() {
  renderScoreboard();
}

function submitScore() {
  const playerName = (window.prompt('Enter your name for the scoreboard:', 'Player') || 'Player').trim() || 'Player';

  const elapsedSeconds = gameStartedAt ? Math.max(1, Math.round((Date.now() - gameStartedAt) / 1000)) : 0;
  const entry = {
    playerName,
    timeTaken: elapsedSeconds,
    difficulty: currentDifficulty,
    hintsUsed,
    createdAt: Date.now()
  };

  saveScoreEntry(entry);
  const msg = document.getElementById('message');
  msg.textContent = 'Score saved!';
  msg.style.color = 'var(--success)';
}

function applyTheme() {
  document.body.classList.toggle('dark', isDarkMode);
  const toggle = document.getElementById('theme-toggle');
  if (toggle) {
    toggle.textContent = isDarkMode ? '☀️ Light Mode' : '🌙 Dark Mode';
  }
}

function toggleTheme() {
  isDarkMode = !isDarkMode;
  applyTheme();
}

async function showHint() {
  if (!puzzle.length) return;
  const res = await fetch('/hint');
  const data = await res.json();
  if (data.error) {
    const msg = document.getElementById('message');
    msg.textContent = data.error;
    msg.style.color = 'var(--warning)';
    return;
  }

  const input = document.querySelector(`[data-row="${data.row}"][data-col="${data.col}"]`);
  if (input && !input.disabled) {
    input.value = data.value;
    input.dataset.prefilled = 'true';
    input.disabled = true;
    puzzle[data.row][data.col] = data.value;
    hintsUsed += 1;
    updateCellClasses();
    applyConflictHighlight();
  }
}

async function checkSolution() {
  const boardDiv = document.getElementById('sudoku-board');
  const inputs = boardDiv.getElementsByTagName('input');
  const board = [];
  for (let i = 0; i < SIZE; i++) {
    board[i] = [];
    for (let j = 0; j < SIZE; j++) {
      const idx = i * SIZE + j;
      const val = inputs[idx].value;
      board[i][j] = val ? parseInt(val, 10) : 0;
    }
  }
  const res = await fetch('/check', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({board})
  });
  const data = await res.json();
  const msg = document.getElementById('message');
  if (data.error) {
    msg.style.color = 'var(--danger)';
    msg.textContent = data.error;
    return;
  }
  const incorrect = new Set(data.incorrect.map(x => x[0] * SIZE + x[1]));
  for (let idx = 0; idx < inputs.length; idx++) {
    const inp = inputs[idx];
    if (inp.disabled) continue;
    inp.className = 'sudoku-cell';
    if ((Math.floor(Math.floor(idx / SIZE) / 3) + Math.floor((idx % SIZE) / 3)) % 2 === 1) {
      inp.classList.add('block-dark');
    }
    if (incorrect.has(idx)) {
      inp.className = 'sudoku-cell incorrect';
      if ((Math.floor(Math.floor(idx / SIZE) / 3) + Math.floor((idx % SIZE) / 3)) % 2 === 1) {
        inp.classList.add('block-dark');
      }
    }
  }
  if (incorrect.size === 0) {
    msg.style.color = 'var(--success)';
    msg.textContent = 'Congratulations! You solved it!';
    stopTimer();
    submitScore();
  } else {
    msg.style.color = 'var(--danger)';
    msg.textContent = 'Some cells are incorrect.';
  }
}

// Wire buttons
window.addEventListener('load', () => {
  document.getElementById('new-game').addEventListener('click', newGame);
  document.getElementById('check-button').addEventListener('click', checkSolution);
  document.getElementById('show-scoreboard').addEventListener('click', toggleScoreboard);
  document.getElementById('hint-button').addEventListener('click', showHint);
  document.getElementById('theme-toggle').addEventListener('click', toggleTheme);
  document.getElementById('difficulty-selector').addEventListener('change', newGame);
  renderScoreboard();
  applyTheme();
  newGame();
});