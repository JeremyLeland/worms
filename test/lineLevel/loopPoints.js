// Gonna play with levels of lines instead

import { GameCanvas } from '../../src/common/GameCanvas.js';
import * as Util from '../../src/common/Util.js';
import { vec2 } from '../../lib/gl-matrix.js';

const width = 8;
const height = 6;

const points = [
  // [ 2,2 ],
  // [ 6,2 ],
  // [ 6,5 ],
  // [ 2,5 ],
  [ 4, 4 ],
  [ 6, 4 ],
  [ 2, 5 ],
];

const mousePos = [ 0, 0 ];
const mouseSize = 0.5;

function getCursorPoints() {
  return [
    [ mousePos[ 0 ], mousePos[ 1 ] - mouseSize ],
    [ mousePos[ 0 ] - mouseSize, mousePos[ 1 ] + mouseSize ],
    // [ mousePos[ 0 ] + mouseSize, mousePos[ 1 ] + mouseSize ],
    // [ mousePos[ 0 ] + mouseSize, mousePos[ 1 ] - mouseSize ],
    [ mousePos[ 0 ] + mouseSize, mousePos[ 1 ] + mouseSize ],
  ];
}

let newPoints = [];

const gameCanvas = new GameCanvas();
gameCanvas.setBounds( 0, 0, width, height );

gameCanvas.draw = ( ctx ) => {

  ctx.beginPath();
  points.forEach( p => ctx.lineTo( ...p ) );
  ctx.closePath();

  ctx.fillStyle = '#c71';
  ctx.fill();

  ctx.strokeStyle = 'white';
  ctx.fillStyle = 'white';
  ctx.lineWidth = 0.02;
  drawLines( ctx, points );
  drawLines( ctx, getCursorPoints() );

  ctx.strokeStyle = 'yellow';
  ctx.fillStyle = 'red';
  drawLines( ctx, newPoints );
}

function drawLines( ctx, points ) {
  getLinesFromPoints( points ).forEach( line =>
    Util.drawLine2( ctx, line, true )
  );

  points.forEach( point =>
    Util.drawPoint( ctx, point, 0.05 )
  );
}

function getNewLoops( loop, removePoints ) {
  const info = [
    {
      points: loop,
      index: 0,
      visited: new Set(),
    },
    {
      points: removePoints,
      index: 0,
      visited: new Set(),
    },
  ];

  let thisWhich = 0;
  let otherWhich = ( thisWhich + 1 ) % 2;

  const newPoints = [];

  for ( let times = 0; times < 2; times ++ ) {


    let thisInfo = info[ thisWhich ], otherInfo = info[ otherWhich ];

    // Find first intersection
    for ( let j = 0; j < thisInfo.points.length; j ++ ) {
      const thisNextIndex = ( thisInfo.index + 1 ) % thisInfo.points.length;
      const thisLine = [ ...thisInfo.points[ thisInfo.index ], ...thisInfo.points[ thisNextIndex ] ];

      let bestIndex, bestTime = Infinity;

      for ( let i = 0; i < otherInfo.points.length; i ++ ) {
        const otherNextIndex = ( otherInfo.index + 1 ) % otherInfo.points.length;
        const otherLine = [ ...otherInfo.points[ otherInfo.index ], ...otherInfo.points[ otherNextIndex ] ];

        console.log( ` testing ${ thisLine } against ${ otherLine }` );

        const time = getLineIntersectionTime( ...thisLine, ...otherLine );

        if ( time ) {
          console.log( `  ${ time }` );

          if ( time < bestTime ) {
            bestTime = time;
            bestIndex = otherInfo.index;
          }
        }

        otherInfo.index = otherNextIndex;
      }

      console.log( bestIndex, bestTime );

      if ( bestTime < Infinity ) {
        newPoints.push(
          [
            thisLine[ 0 ] + ( thisLine[ 2 ] - thisLine[ 0 ] ) * bestTime,
            thisLine[ 1 ] + ( thisLine[ 3 ] - thisLine[ 1 ] ) * bestTime,
          ]
        );

        otherInfo.index = bestIndex;

        break;
      }
      else {
        newPoints.push( points[ thisNextIndex ] );
      }


      thisInfo.index = thisNextIndex;
    }

    const nextOtherWhich = thisWhich;
    thisWhich = otherWhich;
    otherWhich = nextOtherWhich;
  }

  return newPoints;
}

function getLinesFromPoints( points ) {
  const lines = [];

  for ( let i = 0; i < points.length; i ++ ) {
    const curr = points[ i ];
    const next = points[ ( i + 1 ) % points.length ];

    lines.push( [ ...curr, ...next ] );
  }

  return lines;
}

function getLinkedLoop( points ) {
  const lines = getLinesFromPoints( points ).map( e => ( { line: e } ) );

  for ( let i = 0; i < lines.length; i ++ ) {
    lines[ i ].next = lines[ ( i + 1 ) % lines.length ];
  }

  return lines;
}

function getConnectedSplitLines( currentPoints, removePoints ) {
  const currentLines = getLinkedLoop( currentPoints );
  const removeLines = getLinkedLoop( removePoints );

  console.log( 'Before' );
  console.log( currentLines );
  console.log( removeLines );

  for ( let i = 0; i < currentLines.length; i ++ ) {
    const currentLine = currentLines[ i ].line;

    let bestHitIndex, bestHitTime = Infinity;

    for ( let j = 0; j < removeLines.length; j ++ ) {
      const removeLine = removeLines[ j ].line;

      const hitTime = getLineIntersectionTime( ...currentLine, ...removeLine );

      if ( hitTime && hitTime < bestHitTime ) {
        bestHitIndex = j;
        bestHitTime = hitTime;
      }
    }

    if ( bestHitTime < Infinity ) {
      const intersection = [
        currentLine[ 0 ] + ( currentLine[ 2 ] - currentLine[ 0 ] ) * bestHitTime,
        currentLine[ 1 ] + ( currentLine[ 3 ] - currentLine[ 1 ] ) * bestHitTime,
      ];

      // console.log( hitPoint );

      const removeLineInfo = removeLines[ bestHitIndex ];
      const removeLine = removeLineInfo.line;

      // after split
      const currentAfterSplit = {
        line: [
          intersection[ 0 ],
          intersection[ 1 ],
          currentLine[ 2 ],
          currentLine[ 3 ],
        ],
        next: currentLines[ i ].next,
      };

      currentLines.push( currentAfterSplit );

      const removeAfterSplit = {
        line: [
          intersection[ 0 ],
          intersection[ 1 ],
          removeLine[ 2 ],
          removeLine[ 3 ],
        ],
        next: removeLineInfo.next,
      };

      removeLines.push( removeAfterSplit );

      // before split
      currentLine[ 2 ] = intersection[ 0 ];
      currentLine[ 3 ] = intersection[ 1 ];
      currentLines[ i ].next = removeAfterSplit;

      removeLine[ 2 ] = intersection[ 0 ];
      removeLine[ 3 ] = intersection[ 1 ];
      removeLineInfo.next = currentAfterSplit;
    }
  }

  console.log( 'After' );
  console.log( currentLines );
  console.log( removeLines );

  // Build resulting points
  const newPoints = [];

  const visited = new Set();

  let current = currentLines[ 0 ];

  for ( let i = 0; i < 100; i ++ ) {
    newPoints.push( [ current.line[ 0 ], current.line[ 1 ] ] );

    visited.add( current );
    current = current.next;

    if ( visited.has( current ) ) {
      break;
    }
  }

  return newPoints;
}

function pointerInput( e ) {
  mousePos[ 0 ] = gameCanvas.getX( e.x );
  mousePos[ 1 ] = gameCanvas.getY( e.y );

  if ( e.buttons === 1 ) {
    newPoints = getConnectedSplitLines( points, getCursorPoints() );
  }

  gameCanvas.redraw();
}

document.addEventListener( 'pointerdown', pointerInput );
document.addEventListener( 'pointermove', pointerInput );

function getLineIntersectionTime( x1, y1, x2, y2, x3, y3, x4, y4 ) {
  const D = ( y4 - y3 ) * ( x2 - x1 ) - ( x4 - x3 ) * ( y2 - y1 );

  if ( D != 0 ) {
    const uA = ( ( x4 - x3 ) * ( y1 - y3 ) - ( y4 - y3 ) * ( x1 - x3 ) ) / D;
    const uB = ( ( x2 - x1 ) * ( y1 - y3 ) - ( y2 - y1 ) * ( x1 - x3 ) ) / D;

    if ( 0 <= uA && uA <= 1 && 0 <= uB && uB <= 1 ) {
      return uA;
      // return [
      //   x1 + ( x2 - x1 ) * uA,
      //   y1 + ( y2 - y1 ) * uA,
      // ];
    }
  }
}