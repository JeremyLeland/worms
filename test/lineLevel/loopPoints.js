// Gonna play with levels of lines instead

import { GameCanvas } from '../../src/common/GameCanvas.js';
import * as Util from '../../src/common/Util.js';
import { vec2 } from '../../lib/gl-matrix.js';

const width = 8;
const height = 6;

// const points = [
  // [ 4, 4 ],
  // [ 6, 4 ],
  // [ 2, 5 ],
// ];

const points = getCirclePoints( [ width / 2, height / 2 ], 2 );

const mousePos = [ 0, 0 ];
const mouseSize = 0.5;

function getCursorPoints() {
  // return [
  //   [ mousePos[ 0 ], mousePos[ 1 ] - mouseSize ],
  //   [ mousePos[ 0 ] - mouseSize, mousePos[ 1 ] + mouseSize ],
  //   // [ mousePos[ 0 ] + mouseSize, mousePos[ 1 ] + mouseSize ],
  //   // [ mousePos[ 0 ] + mouseSize, mousePos[ 1 ] - mouseSize ],
  //   [ mousePos[ 0 ] + mouseSize, mousePos[ 1 ] + mouseSize ],
  // ];

  return getCirclePoints( mousePos, mouseSize, 10, false );
}

function getCirclePoints( center, radius, numPoints = 10, clockwise = true ) {
  const points = [];

  for ( let i = 0; i < numPoints; i ++ ) {
    const angle = ( clockwise ? 1 : -1 ) * ( i / numPoints ) * Math.PI * 2;

    points.push( [
      center[ 0 ] + Math.cos( angle ) * radius,
      center[ 1 ] + Math.sin( angle ) * radius,
    ] );
  }

  return points;
}

let newLines = [];

const gameCanvas = new GameCanvas();
gameCanvas.setBounds( 0, 0, width, height );

gameCanvas.draw = ( ctx ) => {

  // ctx.beginPath();
  // points.forEach( p => ctx.lineTo( ...p ) );
  // ctx.closePath();

  // ctx.fillStyle = '#c71';
  // ctx.fill();

  ctx.strokeStyle = 'white';
  ctx.fillStyle = 'white';
  ctx.lineWidth = 0.02;
  drawLines( ctx, points );


  const colors = [ 'yellow', 'lime', 'cyan', 'purple' ];

  newLines.forEach( ( loop, index ) => {

    ctx.beginPath();
    loop.forEach( p => ctx.lineTo( ...p ) );
    ctx.closePath();

    ctx.fillStyle = '#c71';
    ctx.fill();

    ctx.strokeStyle = colors[ index % colors.length ];
    ctx.fillStyle = 'red';

    drawLines( ctx, loop );
  } );

  ctx.strokeStyle = 'white';
  ctx.fillStyle = 'white';
  drawLines( ctx, getCursorPoints() );
}

function drawLines( ctx, points ) {
  getLinesFromPoints( points ).forEach( line =>
    Util.drawLine2( ctx, line, true )
  );

  points.forEach( point =>
    Util.drawPoint( ctx, point, 0.05 )
  );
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
  const newLines = [];

  const unvisited = new Set( currentLines );

  for ( let j = 0; j < 100; j ++ ) {
    const newPoints = [];

    const visited = new Set();
    let [ current ] = unvisited;

    for ( let i = 0; i < 100; i ++ ) {
      newPoints.push( [ current.line[ 0 ], current.line[ 1 ] ] );

      unvisited.delete( current );
      visited.add( current );
      current = current.next;

      if ( visited.has( current ) ) {
        break;
      }
    }

    // Only save clockwise polygons
    if ( isLoopClockwise( newPoints ) ) {
      newLines.push( newPoints );
    }

    if ( unvisited.size === 0 ) {
      break;
    }
  }

  return newLines;
}

function isLoopClockwise( loop ) {
  // https://en.wikipedia.org/wiki/Curve_orientation
  let hullPointIndex = 0;

  loop.forEach( ( point, index ) => {
    const hullPoint = loop[ hullPointIndex ];
    if ( point[ 0 ] < hullPoint[ 0 ] || ( point[ 0 ] === hullPoint[ 0 ] && point[ 1 ] < hullPoint[ 1 ] ) ) {
      hullPointIndex = index;
    }
  } );

  const a = loop.at( hullPointIndex - 1 );
  const b = loop[ hullPointIndex ];
  const c = loop[ ( hullPointIndex + 1 ) % loop.length ];

  const det = ( b[ 0 ] - a[ 0 ] ) * ( c[ 1 ] - a[ 1 ] ) - ( c[ 0 ] - a[ 0 ] ) * ( b[ 1 ] - a[ 1 ] );

  // Supposedly this should be clockwise if det is negative, but I seem to be getting opposite result...
  // return det < 0;
  return det > 0;
}

function pointerInput( e ) {
  mousePos[ 0 ] = gameCanvas.getX( e.x );
  mousePos[ 1 ] = gameCanvas.getY( e.y );

  if ( e.buttons === 1 ) {
    newLines = getConnectedSplitLines( points, getCursorPoints() );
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