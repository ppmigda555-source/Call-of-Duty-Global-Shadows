const TILESET = [
  "WWWWWWWWWWWWWWWW",
  "W....I....~....W",
  "W.WWWW.WWW~.WW.W",
  "W....W....~..I.W",
  "W.~~.W.WWWW.WW.W",
  "W.~~...G..W....W",
  "W.WWWWWW.WW.WW.W",
  "W.....I..W.....W",
  "W.WWWWWW.W.WWW.W",
  "W....G...W....EW",
  "W..S.....W.....W",
  "WWWWWWWWWWWWWWWW"
];

const MISSION = {
  id: 2,
  name: "Mekong Shadows",
  location: "Vietnam",
  intelRequired: 3,
  map: TILESET
};

const MOVES = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  w: [0, -1],
  s: [0, 1],
  a: [-1, 0],
  d: [1, 0]
};

const board = document.querySelector("#board");
const intelCountEl = document.querySelector("#intel-count");
const alertLevelEl = document.querySelector("#alert-level");
const messageEl = document.querySelector("#message");
const restartBtn = document.querySelector("#restart");

let state;

function initState() {
  const grid = MISSION.map.map((row) => row.split(""));
  const guards = [];
  let start = { x: 1, y: 1 };

  grid.forEach((row, y) => {
    row.forEach((cell, x) => {
      if (cell === "S") {
        start = { x, y };
        grid[y][x] = ".";
      }
      if (cell === "G") {
        guards.push({
          x,
          y,
          dir: Math.random() > 0.5 ? 1 : -1,
          axis: y % 2 === 0 ? "x" : "y"
        });
        grid[y][x] = ".";
      }
    });
  });

  state = {
    grid,
    player: { ...start },
    guards,
    intelCollected: 0,
    alertLevel: 0,
    gameOver: false,
    victory: false
  };

  updateHud("Use arrow keys or WASD to move.");
  render();
}

function updateHud(message) {
  intelCountEl.textContent = String(state.intelCollected);
  alertLevelEl.textContent = String(state.alertLevel);
  messageEl.textContent = message;
}

function inBounds(x, y) {
  return y >= 0 && y < state.grid.length && x >= 0 && x < state.grid[0].length;
}

function isBlocked(x, y) {
  if (!inBounds(x, y)) return true;
  const cell = state.grid[y][x];
  return cell === "W" || cell === "~";
}

function movePlayer(dx, dy) {
  if (state.gameOver) return;

  const nx = state.player.x + dx;
  const ny = state.player.y + dy;

  if (isBlocked(nx, ny)) {
    updateHud("Path blocked. Find another route through the jungle.");
    return;
  }

  state.player.x = nx;
  state.player.y = ny;

  const cell = state.grid[ny][nx];

  if (cell === "I") {
    state.grid[ny][nx] = ".";
    state.intelCollected += 1;
    updateHud("Intel secured. Keep moving.");
  }

  if (cell === "E") {
    if (state.intelCollected >= MISSION.intelRequired) {
      state.gameOver = true;
      state.victory = true;
      updateHud("Mission complete. Exfil successful.");
    } else {
      updateHud("Extraction locked. Collect all intel first.");
    }
  }

  moveGuards();
  checkDetection();
  render();
}

function moveGuards() {
  state.guards.forEach((guard) => {
    let dx = 0;
    let dy = 0;

    if (guard.axis === "x") {
      dx = guard.dir;
    } else {
      dy = guard.dir;
    }

    const nx = guard.x + dx;
    const ny = guard.y + dy;

    if (isBlocked(nx, ny) || state.grid[ny][nx] === "E") {
      guard.dir *= -1;
      return;
    }

    guard.x = nx;
    guard.y = ny;
  });
}

function checkDetection() {
  const spotted = state.guards.some((guard) => {
    const dist = Math.abs(guard.x - state.player.x) + Math.abs(guard.y - state.player.y);
    return dist <= 1;
  });

  if (!spotted) return;

  state.alertLevel += 1;

  if (state.alertLevel >= 3) {
    state.gameOver = true;
    state.victory = false;
    updateHud("Mission failed. You were overwhelmed after repeated detection.");
  } else {
    updateHud(`Detected! Alert level increased to ${state.alertLevel}.`);
  }
}

function render() {
  board.innerHTML = "";
  board.style.setProperty("--rows", String(state.grid.length));
  board.style.setProperty("--cols", String(state.grid[0].length));

  for (let y = 0; y < state.grid.length; y += 1) {
    for (let x = 0; x < state.grid[y].length; x += 1) {
      const tile = document.createElement("div");
      tile.className = "tile";
      const cell = state.grid[y][x];

      if (cell === "W") tile.classList.add("wall");
      if (cell === "~") tile.classList.add("water");
      if (cell === "I") tile.classList.add("intel");
      if (cell === "E") tile.classList.add("exit");

      const hasGuard = state.guards.some((guard) => guard.x === x && guard.y === y);
      if (hasGuard) tile.classList.add("guard");

      if (state.player.x === x && state.player.y === y) {
        tile.classList.add("player");
      }

      board.appendChild(tile);
    }
  }
}

window.addEventListener("keydown", (event) => {
  const move = MOVES[event.key];
  if (!move) return;
  event.preventDefault();
  movePlayer(move[0], move[1]);
});

restartBtn.addEventListener("click", initState);

initState();
