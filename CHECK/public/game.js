const board=document.getElementById('board');
const message=document.getElementById('message');
const redScoreEl=document.getElementById('redScore');
const blackScoreEl=document.getElementById('blackScore');
const redLabel=document.getElementById('redLabel');
const blackLabel=document.getElementById('blackLabel');
const redNameInput=document.getElementById('redName');
const blackNameInput=document.getElementById('blackName');
const historyList=document.getElementById('historyList');
const timerEl=document.getElementById('timer');
const turnTimerEl=document.getElementById('turnTimer');
const playAgainBtn=document.getElementById('playAgainBtn');
const dashboardModal=document.getElementById('dashboardModal');
const dashboardText=document.getElementById('dashboardText');

let turn='red', dragPiece=null, validMoves=[], redScore=0, blackScore=0;
let timerInterval, secondsElapsed=0, turnSeconds=30, turnInterval;

function startTimer(){ clearInterval(timerInterval); secondsElapsed=0; timerEl.textContent="00:00"; timerInterval=setInterval(()=>{ secondsElapsed++; const m=String(Math.floor(secondsElapsed/60)).padStart(2,'0'); const s=String(secondsElapsed%60).padStart(2,'0'); timerEl.textContent=`${m}:${s}`; },1000); }
function stopTimer(){ clearInterval(timerInterval); clearInterval(turnInterval);}
function startTurnTimer(){ clearInterval(turnInterval); turnSeconds=30; turnTimerEl.textContent=turnSeconds; turnInterval=setInterval(()=>{ turnSeconds--; turnTimerEl.textContent=turnSeconds; if(turnSeconds<=0){ clearInterval(turnInterval); message.textContent=`${turn.toUpperCase()} ran out of time! Turn skipped.`; switchTurn(); } },1000);}
function resetTurnTimer(){ startTurnTimer(); }

function startGame(){ 
  redLabel.textContent=redNameInput.value||"Red"; 
  blackLabel.textContent=blackNameInput.value||"Black"; 
  createBoard(); 
  startTimer(); 
  startTurnTimer(); 
}
function playAgain(){ 
  if(historyList.children.length>0){ 
    let result=message.textContent||"Game reset"; 
    const li=document.createElement("li"); 
    li.textContent=result+` (Score: ${redLabel.textContent} ${redScore} - ${blackLabel.textContent} ${blackScore}, Time: ${timerEl.textContent})`; 
    historyList.prepend(li); 
  } 
  createBoard(); 
  startTimer(); 
  startTurnTimer(); 
}

function showDashboard() {
  let redWins = 0, blackWins = 0;
  for(let li of historyList.children){
    if(li.textContent.includes(`${redLabel.textContent} WINS`)) redWins++;
    if(li.textContent.includes(`${blackLabel.textContent} WINS`)) blackWins++;
  }
  let likelyWinner;
  if(redWins > blackWins) likelyWinner = redLabel.textContent;
  else if(blackWins > redWins) likelyWinner = blackLabel.textContent;
  else likelyWinner = "Tie";

  let dashboardHTML = `
    <strong>Players:</strong><br>
    🔴 Red: ${redLabel.textContent}<br>
    ⚫ Black: ${blackLabel.textContent}<br><br>
    <strong>Wins:</strong><br>
    🔴 ${redLabel.textContent}: ${redWins}<br>
    ⚫ ${blackLabel.textContent}: ${blackWins}<br><br>
    <strong>Current Game Score:</strong><br>
    🔴 ${redLabel.textContent}: ${redScore}<br>
    ⚫ ${blackLabel.textContent}: ${blackScore}<br><br>
    <strong>Likely Winner:</strong> ${likelyWinner}
  `;
  dashboardText.innerHTML = dashboardHTML;
  dashboardModal.style.display = 'flex';
}
function closeDashboard(){ dashboardModal.style.display = 'none'; }

function createBoard(){
  board.innerHTML=''; redScore=0; blackScore=0; updateScore(); turn='red';
  message.textContent=`Turn: ${turn.toUpperCase()}`;
  playAgainBtn.disabled=historyList.children.length===0;

  for(let row=0; row<8; row++){
    for(let col=0; col<8; col++){
      const cell=document.createElement('div');
      cell.classList.add('cell',(row+col)%2===0?'white':'black');
      cell.dataset.row=row; cell.dataset.col=col;
      if((row+col)%2!==0 && (row<3 || row>4)){
        const piece=document.createElement('div');
        piece.classList.add('piece'); piece.setAttribute('draggable','true');
        if(row<3) piece.classList.add('black-piece'); else piece.classList.add('red');
        piece.addEventListener('dragstart',()=>startDrag(piece));
        piece.addEventListener('dragend',()=>endDrag());
        cell.appendChild(piece);
      }
      cell.addEventListener('dragover', e=>e.preventDefault());
      cell.addEventListener('drop', ()=>dropPiece(cell));
      board.appendChild(cell);
    }
  }
  resetTurnTimer();
}

// Drag & drop functions
function startDrag(piece){ 
  if((turn==='red' && piece.classList.contains('red'))||(turn==='black' && piece.classList.contains('black-piece'))){ 
    dragPiece=piece; 
    validMoves=getValidMoves(piece); 
    highlightMoves(validMoves);
  } else dragPiece=null;
}
function endDrag(){ clearHighlights(); dragPiece=null; }
function dropPiece(cell){ 
  if(!dragPiece) return; 
  const move=validMoves.find(m=>m.to.row==cell.dataset.row && m.to.col==cell.dataset.col); 
  if(move) performMove(dragPiece,move); 
  endDrag();
}
function boardCell(row,col){ return board.querySelector(`.cell[data-row='${row}'][data-col='${col}']`); }

function performMove(piece,move){
  const {to,capture}=move;
  if(capture){
    const cp=boardCell(capture.row,capture.col).querySelector('.piece');
    boardCell(capture.row,capture.col).removeChild(cp);
    if(cp.classList.contains('red')) blackScore++; else redScore++;
    updateScore();
  }
  boardCell(to.row,to.col).appendChild(piece);
  if((piece.classList.contains('red') && to.row==0)||(piece.classList.contains('black-piece') && to.row==7)) piece.classList.add('king');

  if(capture){
    const nextCaptures=getValidMoves(piece).filter(m=>m.capture);
    if(nextCaptures.length>0){ validMoves=nextCaptures; highlightMoves(validMoves); message.textContent=`Turn: ${turn.toUpperCase()} (Continue Capture!)`; resetTurnTimer(); return; }
  }

  checkWin();
  switchTurn();
  resetTurnTimer();
}

function switchTurn(){ 
  turn=turn==='red'?'black':'red'; 
  message.textContent=`Turn: ${turn.toUpperCase()}`; 
  resetTurnTimer(); 
}

function getValidMoves(piece){
  const row=parseInt(piece.parentElement.dataset.row);
  const col=parseInt(piece.parentElement.dataset.col);
  const moves=[]; const isKing=piece.classList.contains('king');
  const directions=[[-1,-1],[-1,1],[1,-1],[1,1]];
  for(let [dx,dy] of directions){
    if(!isKing){ if(piece.classList.contains('red') && dx!=-1) continue; if(piece.classList.contains('black-piece') && dx!=1) continue; 
      const newRow=row+dx; const newCol=col+dy;
      if(validCell(newRow,newCol) && !boardCell(newRow,newCol).querySelector('.piece')) moves.push({to:{row:newRow,col:newCol},capture:null});
      const jumpRow=row+2*dx; const jumpCol=col+2*dy;
      if(validCell(jumpRow,jumpCol) && !boardCell(jumpRow,jumpCol).querySelector('.piece')){
        const midPiece=boardCell(row+dx,col+dy).querySelector('.piece');
        if(midPiece && ((turn==='red' && midPiece.classList.contains('black-piece'))||(turn==='black' && midPiece.classList.contains('red'))))
          moves.push({to:{row:jumpRow,col:jumpCol}, capture:{row:row+dx,col:col+dy}});
      }
    } else {
      let step=1, enemyFound=null;
      while(true){
        const newRow=row+dx*step, newCol=col+dy*step;
        if(!validCell(newRow,newCol)) break;
        const targetCell=boardCell(newRow,newCol), targetPiece=targetCell.querySelector('.piece');
        if(!targetPiece){ if(!enemyFound) moves.push({to:{row:newRow,col:newCol},capture:null}); else moves.push({to:{row:newRow,col:newCol},capture:enemyFound}); }
        else{ if(!enemyFound && ((turn==='red' && targetPiece.classList.contains('black-piece'))||(turn==='black' && targetPiece.classList.contains('red')))) enemyFound={row:newRow,col:newCol}; else break; }
        step++;
      }
    }
  }
  const captureMoves = moves.filter(m => m.capture);
  if(captureMoves.length>0) return captureMoves;
  return moves;
}

function validCell(row,col){ return row>=0 && row<8 && col>=0 && col<8; }
function highlightMoves(moves){ moves.forEach(m=>boardCell(m.to.row,m.to.col).style.border='3px solid #f1c40f'); }
function clearHighlights(){ board.querySelectorAll('.cell').forEach(c=>c.style.border=''); }

function checkWin(){
  const redPieces = board.querySelectorAll('.piece.red').length;
  const blackPieces = board.querySelectorAll('.piece.black-piece').length;

  if(redPieces === 0){
    message.textContent = `${blackLabel.textContent} WINS! (Red out of pieces)`; stopTimer(); return;
  } 
  if(blackPieces === 0){
    message.textContent = `${redLabel.textContent} WINS! (Black out of pieces)`; stopTimer(); return;
  }

  const redMovesExist = Array.from(board.querySelectorAll('.piece.red')).some(p=>getValidMoves(p).length>0);
  const blackMovesExist = Array.from(board.querySelectorAll('.piece.black-piece')).some(p=>getValidMoves(p).length>0);
  if(!redMovesExist && !blackMovesExist){
    if(redScore > blackScore) message.textContent = `${redLabel.textContent} WINS by higher score!`;
    else if(blackScore > redScore) message.textContent = `${blackLabel.textContent} WINS by higher score!`;
    else message.textContent = `It's a Tie!`;
    stopTimer();
  }
}

function updateScore(){ redScoreEl.textContent=redScore; blackScoreEl.textContent=blackScore; }
