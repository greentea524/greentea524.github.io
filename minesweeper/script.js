// Display/UI

import {
  TILE_STATUSES,
  createBoard,
  markTile,
  revealTile,
  checkWin,
  checkLose,
  positionMatch,
  markedTilesCount,
} from "./minesweeper.js"

const BOARD_SIZE = 10
const NUMBER_OF_MINES = 3
const boardElement = document.querySelector(".board")
const gameStatus = document.querySelector(".gamestatus")
const messageText = document.querySelector(".subtext")
const newGameButton = document.querySelector(".newgame")
const scoreBoard = document.querySelector(".scoreboard")
const level = document.querySelector(".level")
const scoreText = document.querySelector("[data-score]")

let board = null;
let difficulty = 0;
let score = 0;
let scoreAdded = false;
let focusPosition = { x: 0, y: 0 };

newGameButton.addEventListener("click", e => {
    newGame()
})

function newGame() {

    board = null;
    scoreAdded = false;

    var boardSizeChoice = BOARD_SIZE;
    var numberOfMines = NUMBER_OF_MINES + difficulty;

    displayMinesLeft();
    refreshScore();
    refreshLevel();

    board = createBoard(
      boardSizeChoice,
      getMinePositions(boardSizeChoice, numberOfMines)
    )

    render();
}

function render() {
  // Tiles are rebuilt on every render, so put keyboard focus back afterwards
  const boardHadFocus = boardElement.contains(document.activeElement)
  boardElement.innerHTML = ""

  if(board){
      checkGameEnd()

      getTileElements().forEach(element => {
        boardElement.append(element)
      })

      listMinesLeft()
      if (boardHadFocus) focusTile(focusPosition)
  }

}

function refreshScore() {
    scoreBoard.innerHTML = score;
    scoreText.textContent = score;
}

function refreshLevel() {
    level.innerHTML = difficulty;
    newGameButton.setAttribute("aria-label", `Level ${difficulty}, start new game`);
}

function displayMinesLeft() {
    messageText.innerHTML = "Mines Left: <span data-mine-count></span>"
}

function getTileElements() {
  return board.flatMap(row => {
    return row.map(tileToElement)
  })
}

function tileToElement(tile) {
  const element = document.createElement("button")
  element.type = "button"
  element.tabIndex = positionMatch(tile, focusPosition) ? 0 : -1
  element.setAttribute("aria-label", tileLabel(tile))
  element.dataset.status = tile.status
  element.dataset.x = tile.x
  element.dataset.y = tile.y
  element.textContent = tile.adjacentMinesCount || ""
  return element
}

function tileLabel(tile) {
  const place = `Row ${tile.x + 1}, column ${tile.y + 1}`
  switch (tile.status) {
    case TILE_STATUSES.MARKED:
      return `${place}, flagged`
    case TILE_STATUSES.MINE:
      return `${place}, mine`
    case TILE_STATUSES.NUMBER:
      return `${place}, ${tile.adjacentMinesCount || "no"} adjacent ${tile.adjacentMinesCount === 1 ? "mine" : "mines"}`
    default:
      return `${place}, hidden`
  }
}

function getTile({ x, y }) {
  return boardElement.querySelector(`[data-x="${x}"][data-y="${y}"]`)
}

// Only one tile is in the tab order at a time; arrow keys move between tiles
function focusTile(position) {
  getTile(focusPosition).tabIndex = -1
  focusPosition = position
  const tile = getTile(position)
  tile.tabIndex = 0
  tile.focus()
}

boardElement.addEventListener("focusin", e => {
  if (!e.target.matches("[data-status]")) return

  getTile(focusPosition).tabIndex = -1
  e.target.tabIndex = 0
  focusPosition = {
    x: parseInt(e.target.dataset.x),
    y: parseInt(e.target.dataset.y),
  }
})

boardElement.addEventListener("keydown", e => {
  if (!e.target.matches("[data-status]")) return
  if (e.ctrlKey || e.altKey || e.metaKey) return

  const { x, y } = focusPosition
  const last = BOARD_SIZE - 1
  switch (e.key) {
    case "ArrowUp":
      focusTile({ x: Math.max(0, x - 1), y })
      break
    case "ArrowDown":
      focusTile({ x: Math.min(last, x + 1), y })
      break
    case "ArrowLeft":
      focusTile({ x, y: Math.max(0, y - 1) })
      break
    case "ArrowRight":
      focusTile({ x, y: Math.min(last, y + 1) })
      break
    case "f":
    case "F":
      board = markTile(board, { x, y })
      render()
      break
    default:
      return
  }
  e.preventDefault()
})

boardElement.addEventListener("click", e => {
  if (!e.target.matches("[data-status]")) return

  board = revealTile(board, {
    x: parseInt(e.target.dataset.x),
    y: parseInt(e.target.dataset.y),
  })
  render()
})

boardElement.addEventListener("contextmenu", e => {
  if (!e.target.matches("[data-status]")) return

  e.preventDefault()
  board = markTile(board, {
    x: parseInt(e.target.dataset.x),
    y: parseInt(e.target.dataset.y),
  })
  render()
})

boardElement.style.setProperty("--size", BOARD_SIZE)
newGame()

function listMinesLeft() {
    let minesLeftText = document.querySelector("[data-mine-count]")
    if(minesLeftText !== null){
        const minesLeft = String(NUMBER_OF_MINES + difficulty - markedTilesCount(board))
        // Skip unchanged values so screen readers do not repeat them every move
        if(minesLeftText.textContent !== minesLeft) minesLeftText.textContent = minesLeft
    }
}

function checkGameEnd() {
  const win = checkWin(board)
  const lose = checkLose(board)

  // if (win || lose) {
  //   boardElement.addEventListener("click", stopProp, { capture: true })
  //   boardElement.addEventListener("contextmenu", stopProp, { capture: true })
  // }

  if (win) {

    if(!scoreAdded){
        difficulty++;
        let thisRoundScore = (difficulty * 1.5) * 1000;
        score = score + Math.round(thisRoundScore);
        scoreAdded = true;
        refreshScore();
        refreshLevel();
        messageText.textContent = "You Win" + " +" + thisRoundScore;
        setTimeout(function(){ newGameButton.click(); }, 2000);

    }

  }
  if (lose) {
    messageText.textContent = "You Lose"
    if(difficulty > 0) difficulty--;
    board.forEach(row => {
      row.forEach(tile => {
        if (tile.status === TILE_STATUSES.MARKED) board = markTile(board, tile)
        if (tile.mine) board = revealTile(board, tile)
      })
    })
    setTimeout(function(){ newGameButton.click(); }, 2000);
  }
}

function stopProp(e) {
  e.stopImmediatePropagation()
}

function getMinePositions(boardSize, numberOfMines) {
  const positions = []

  while (positions.length < numberOfMines) {
    const position = {
      x: randomNumber(boardSize),
      y: randomNumber(boardSize),
    }

    if (!positions.some(positionMatch.bind(null, position))) {
      positions.push(position)
    }
  }

  return positions
}

function randomNumber(size) {
  return Math.floor(Math.random() * size)
}
