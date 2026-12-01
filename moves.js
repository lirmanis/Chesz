const squares = document.querySelectorAll("button");
let Turn = "white";

let isSelected = 0;
let selectedSquare = null;

for (const square of squares) {
    square.addEventListener("click", function() {
        Selector(square);
    });
}

function Selector(square) {

    if (isSelected == 0) {
        const elem = square.querySelector("p");

        if (elem === null) {
            return;
        }

        if (!elem.classList.contains(Turn + "-piece")) {
            return;
        }

        selectedSquare = square;
        PieceType(square);
        isSelected = 1;
    }

    else if (isSelected == 1) {

        if (square === selectedSquare) {
            square.style.backgroundColor = "";
            isSelected = 0;
            selectedSquare = null;
            return;
        }

        const piece = selectedSquare.querySelector("p");
        const targetPiece = square.querySelector("p");

        if (targetPiece !== null && targetPiece.classList.contains(Turn + "-piece")) {
            return;
        }

        if (targetPiece !== null) {
            targetPiece.remove();
        }

        square.appendChild(piece);

        selectedSquare.style.backgroundColor = "";
        selectedSquare = null;
        isSelected = 0;

        if (Turn == "white") {
            Turn = "black";
        }
        else {
            Turn = "white";
        }

    }
}

function PieceType(square) {

    if (isSelected == 0) {
        square.style.backgroundColor = '#739EBF';
    }
}