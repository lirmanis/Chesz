const squares = document.querySelectorAll("button");
const board = Array.from(squares);
const BoardSize = 8;
let winnerDisplay = document.getElementById("WinnerText");
let winnerBackground = document.querySelector(".winner");

let Turn = "white";
let isSelected = 0;
let selectedSquare = null;
let legalSquares = [];
let enPassant = null;
let checkedSquare = null;
let gameOver = false;

const PawnP = 1;
const KnightP = 2;
const BishopP = 2;
const RookP = 3;
const QueenP = 4;
const KingP = 5;
const GunP = 3;
const GunRange = 2;

const PieceValue = {
    pawn: PawnP,
    knight: KnightP,
    bishop: BishopP,
    rook: RookP,
    queen: QueenP,
    king: KingP,
    gun: GunP
};

const SelectedColor = "#739EBF";
const MoveColor = "#A9C98B";
const CheckColor = "#D9534F";

const Tracks = {
    knight: {
        slide: false,
        steps: [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]
    },
    bishop: {
        slide: true,
        steps: [[1, 1], [1, -1], [-1, 1], [-1, -1]]
    },
    rook: {
        slide: true,
        steps: [[1, 0], [-1, 0], [0, 1], [0, -1]]
    },
    queen: {
        slide: true,
        steps: [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]
    },
    king: {
        slide: false,
        steps: [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]
    }
};

const PawnTrack = {
    direction: { white: -1, black: 1 },
    startRow: { white: 6, black: 1 },
    forward: 1,
    doubleForward: 2,
    captureColumns: [-1, 1]
};

const CastleTrack = {
    white: {
        row: 7,
        kingCol: 4,
        sides: [
            { rookCol: 7, kingTo: 6, rookTo: 5 },
            { rookCol: 0, kingTo: 2, rookTo: 3 }
        ]
    },
    black: {
        row: 0,
        kingCol: 4,
        sides: [
            { rookCol: 7, kingTo: 6, rookTo: 5 },
            { rookCol: 0, kingTo: 2, rookTo: 3 }
        ]
    }
};

for (const square of squares) {
    square.addEventListener("click", function() {
        Selector(square);
    });
}

UpdateGameState();

function PieceOn(square) {
    return square.querySelector("p");
}

function ColorOf(piece) {
    return piece.classList.contains("white-piece") ? "white" : "black";
}

function Opponent(color) {
    return color === "white" ? "black" : "white";
}

function Position(square) {
    const index = board.indexOf(square);
    return [Math.floor(index / BoardSize), index % BoardSize];
}

function SquareAt(row, col) {
    if (row < 0 || row >= BoardSize || col < 0 || col >= BoardSize) {
        return null;
    }
    return board[row * BoardSize + col];
}

function IsEmpty(square) {
    return square !== null && PieceOn(square) === null;
}

function IsEnemy(square, color) {
    if (square === null) {
        return false;
    }
    const occupant = PieceOn(square);
    return occupant !== null && ColorOf(occupant) !== color;
}

function IsPawnLike(piece) {
    return piece.id === "pawn" || piece.id === "gun";
}

function GunReach(row, col, color) {
    const reach = [];
    const direction = PawnTrack.direction[color];

    for (let d = 1; d <= GunRange; d++) {
        const target = SquareAt(row + d * direction, col);
        if (target !== null) {
            reach.push(target);
        }
    }

    return reach;
}

function GunMoves(row, col, color) {
    return GunReach(row, col, color).filter(function(target) {
        return IsEmpty(target) || IsEnemy(target, color);
    });
}

function PawnMoves(row, col, color) {
    const moves = [];
    const direction = PawnTrack.direction[color];

    const one = SquareAt(row + PawnTrack.forward * direction, col);
    if (IsEmpty(one)) {
        moves.push(one);

        if (row === PawnTrack.startRow[color]) {
            const two = SquareAt(row + PawnTrack.doubleForward * direction, col);
            if (IsEmpty(two)) {
                moves.push(two);
            }
        }
    }

    for (const offset of PawnTrack.captureColumns) {
        const target = SquareAt(row + PawnTrack.forward * direction, col + offset);
        if (IsEnemy(target, color)) {
            moves.push(target);
        }
        else if (IsEmpty(target) && enPassant !== null && target === enPassant.square) {
            moves.push(target);
        }
    }

    return moves;
}

function TrackMoves(row, col, color, track) {
    const moves = [];

    for (const [rowStep, colStep] of track.steps) {
        let r = row + rowStep;
        let c = col + colStep;

        while (SquareAt(r, c) !== null) {
            const target = SquareAt(r, c);

            if (IsEmpty(target)) {
                moves.push(target);
            }
            else {
                if (IsEnemy(target, color)) {
                    moves.push(target);
                }
                break;
            }

            if (!track.slide) {
                break;
            }

            r += rowStep;
            c += colStep;
        }
    }

    return moves;
}

function IsAttacked(square, byColor) {
    for (const origin of board) {
        const piece = PieceOn(origin);

        if (piece === null || ColorOf(piece) !== byColor) {
            continue;
        }

        const [row, col] = Position(origin);

        if (IsPawnLike(piece)) {
            const direction = PawnTrack.direction[byColor];
            for (const offset of PawnTrack.captureColumns) {
                if (SquareAt(row + PawnTrack.forward * direction, col + offset) === square) {
                    return true;
                }
            }
            if (piece.id === "gun" && GunReach(row, col, byColor).includes(square)) {
                return true;
            }
        }
        else if (TrackMoves(row, col, byColor, Tracks[piece.id]).includes(square)) {
            return true;
        }
    }

    return false;
}

function KingSquare(color) {
    for (const square of board) {
        const piece = PieceOn(square);
        if (piece !== null && piece.id === "king" && ColorOf(piece) === color) {
            return square;
        }
    }
    return null;
}

function InCheck(color) {
    const kingSquare = KingSquare(color);
    return kingSquare !== null && IsAttacked(kingSquare, Opponent(color));
}

function CastleMoves(row, col, color, king) {
    const moves = [];
    const track = CastleTrack[color];

    if (king.dataset.moved || row !== track.row || col !== track.kingCol) {
        return moves;
    }

    const enemy = Opponent(color);

    for (const side of track.sides) {
        const rook = PieceOn(SquareAt(row, side.rookCol));

        if (rook === null || rook.id !== "rook" || ColorOf(rook) !== color || rook.dataset.moved) {
            continue;
        }

        let clear = true;
        for (let c = Math.min(col, side.rookCol) + 1; c < Math.max(col, side.rookCol); c++) {
            if (!IsEmpty(SquareAt(row, c))) {
                clear = false;
            }
        }

        const step = Math.sign(side.kingTo - col);
        let safe = true;
        for (let c = col; c !== side.kingTo + step; c += step) {
            if (IsAttacked(SquareAt(row, c), enemy)) {
                safe = false;
            }
        }

        if (clear && safe) {
            moves.push(SquareAt(row, side.kingTo));
        }
    }

    return moves;
}

function GetMoves(square) {
    const piece = PieceOn(square);
    const color = ColorOf(piece);
    const [row, col] = Position(square);

    if (IsPawnLike(piece)) {
        const moves = PawnMoves(row, col, color);
        return piece.id === "gun" ? Array.from(new Set(moves.concat(GunMoves(row, col, color)))) : moves;
    }

    const moves = TrackMoves(row, col, color, Tracks[piece.id]);

    if (piece.id === "king") {
        return moves.concat(CastleMoves(row, col, color, piece));
    }

    return moves;
}

function LeavesKingInCheck(from, to) {
    const piece = PieceOn(from);
    const color = ColorOf(piece);
    const targetPiece = PieceOn(to);

    let victim = null;
    let victimSquare = null;
    if (IsPawnLike(piece) && targetPiece === null && enPassant !== null && to === enPassant.square) {
        victimSquare = enPassant.pawnSquare;
        victim = PieceOn(victimSquare);
    }

    if (targetPiece !== null) {
        targetPiece.remove();
    }
    if (victim !== null) {
        victim.remove();
    }
    to.appendChild(piece);

    const exposed = InCheck(color);

    from.appendChild(piece);
    if (targetPiece !== null) {
        to.appendChild(targetPiece);
    }
    if (victim !== null) {
        victimSquare.appendChild(victim);
    }

    return exposed;
}

function LegalMoves(square) {
    return GetMoves(square).filter(function(target) {
        return !LeavesKingInCheck(square, target);
    });
}

function HasLegalMoves(color) {
    for (const square of board) {
        const piece = PieceOn(square);
        if (piece !== null && ColorOf(piece) === color && LegalMoves(square).length > 0) {
            return true;
        }
    }
    return false;
}

function Select(square) {
    selectedSquare = square;
    legalSquares = LegalMoves(square);
    isSelected = 1;

    square.style.backgroundColor = SelectedColor;
    for (const target of legalSquares) {
        target.style.backgroundColor = MoveColor;
    }
}

function ClearSelection() {
    for (const square of squares) {
        square.style.backgroundColor = "";
    }
    if (checkedSquare !== null) {
        checkedSquare.style.backgroundColor = CheckColor;
    }
    selectedSquare = null;
    legalSquares = [];
    isSelected = 0;
}

function UpdateGameState() {
    const check = InCheck(Turn);
    const canMove = HasLegalMoves(Turn);

    checkedSquare = check ? KingSquare(Turn) : null;

    if (!canMove) {
        gameOver = true;

        let title;
        let subtitle;

        if (check) {
            const winner = Opponent(Turn);
            title = winner.charAt(0).toUpperCase() + winner.slice(1) + " wins";
            subtitle = "Checkmate";
        } else {
            title = "Draw";
            subtitle = "Stalemate";
        }

        winnerDisplay.innerHTML = `<span class="winner-title">${title}</span><span class="winner-subtitle">${subtitle}</span>`;

        if (winnerBackground) {
            const again = document.createElement("div");
            again.className = "play-again";
            again.textContent = "Play again";
            again.addEventListener("click", function() {
                location.reload();
            });
            winnerBackground.appendChild(again);

            winnerBackground.classList.add("show");
        }
    }

    ClearSelection();
}

function PawnTakesHigher(pawn, target, square) {
    pawn.id = "gun";
    pawn.classList.add("gun");
    pawn.textContent = "🔫";
}

function MoveCastleRook(row, kingFromCol, kingToCol, color) {
    const track = CastleTrack[color];

    if (kingFromCol !== track.kingCol) {
        return;
    }

    const side = track.sides.find(function(s) {
        return s.kingTo === kingToCol;
    });

    if (side === undefined) {
        return;
    }

    const rook = PieceOn(SquareAt(row, side.rookCol));
    SquareAt(row, side.rookTo).appendChild(rook);
    rook.dataset.moved = "true";
}

function MovePiece(from, to) {
    const piece = PieceOn(from);
    const color = ColorOf(piece);
    const targetPiece = PieceOn(to);
    const [fromRow, fromCol] = Position(from);
    const [toRow, toCol] = Position(to);

    const capturedEnPassant = IsPawnLike(piece) && targetPiece === null && enPassant !== null && to === enPassant.square;
    const passedPawnSquare = enPassant !== null ? enPassant.pawnSquare : null;
    enPassant = null;

    if (targetPiece !== null) {
        if (piece.id === "pawn" && PieceValue[targetPiece.id] > PawnP) {
            PawnTakesHigher(piece, targetPiece, to);
        }
        targetPiece.remove();
    }

    if (capturedEnPassant) {
        PieceOn(passedPawnSquare).remove();
    }

    if (piece.id === "king" && Math.abs(toCol - fromCol) === 2) {
        MoveCastleRook(toRow, fromCol, toCol, color);
    }

    to.appendChild(piece);
    piece.dataset.moved = "true";

    if (piece.id === "pawn" && Math.abs(toRow - fromRow) === PawnTrack.doubleForward) {
        enPassant = {
            square: SquareAt((fromRow + toRow) / 2, fromCol),
            pawnSquare: to
        };
    }

    Turn = Opponent(Turn);
    UpdateGameState();
}

function Selector(square) {
    if (gameOver) {
        return;
    }

    const elem = PieceOn(square);

    if (isSelected == 0) {
        if (elem === null || ColorOf(elem) !== Turn) {
            return;
        }
        Select(square);
        return;
    }

    if (square === selectedSquare) {
        ClearSelection();
        return;
    }

    if (elem !== null && ColorOf(elem) === Turn) {
        ClearSelection();
        Select(square);
        return;
    }

    if (!legalSquares.includes(square)) {
        return;
    }

    MovePiece(selectedSquare, square);
}