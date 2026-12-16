// Step-by-step drawing of checking brush against current loop
// Let me see whether lines are coming in/going out, and what I'm setting nexts to
// I think I can orphan segments by setting their nexts null and then remove these segments

// Make it against set geometry for ease of debugging (not mouse controlled yet)

import { GameCanvas } from '../../src/common/GameCanvas.js';
import * as Util from '../../src/common/Util.js';
import { vec2 } from '../../lib/gl-matrix.js';

const width = 8;
const height = 6;

const loopPoints = getCirclePoints( [ width / 2, height / 2 ], 2, 3 );

const mousePos = [ 3, 3 ];
let mouseSize = 1;

function getBrushPoints() {
  return getCirclePoints( mousePos, mouseSize, 3 /*, false */ );
}

const gameCanvas = new GameCanvas();
gameCanvas.setBounds( 0, 0, width, height );

gameCanvas.draw = ( ctx ) => {
  ctx.lineWidth = 0.02;

  const colors = [ 'yellow', 'lime', 'cyan', 'purple' ];

  // ctx.beginPath();
  // loop.forEach( p => ctx.lineTo( ...p ) );
  // ctx.closePath();

  // ctx.fillStyle = '#c71';
  // ctx.fill();

  const brushPoints = getBrushPoints();

  ctx.strokeStyle = 'yellow';//colors[ index % colors.length ];
  ctx.setLineDash( [ 0.1, 0.1 ] );
  ctx.fillStyle = 'yellow';

  drawLines( ctx, loopPoints );

  ctx.strokeStyle = 'white';
  ctx.fillStyle = 'white';
  drawLines( ctx, brushPoints );

  //
  // Step through intersections
  //

  ctx.lineWidth = 0.03;
  ctx.setLineDash( [] );

  const loopLines = getLinkedLoop( loopPoints );
  const brushLines = getLinkedLoop( brushPoints );

  // Otherwise, find the intersections and create mix of current and remove loops
  const isLoopClockwise = isClockwise( loopPoints );
  const isBrushClockwise = isClockwise( brushPoints );
  const isAdd = isLoopClockwise === isBrushClockwise;

  for ( let i = 0; i < loopLines.length; i ++ ) {
    const loopLine = loopLines[ i ].line;

    let bestHitIndex, bestHitTime = Infinity;

    for ( let j = 0; j < brushLines.length; j ++ ) {
      const brushLine = brushLines[ j ].line;

      const hitTime = getLineIntersectionTime( ...loopLine, ...brushLine );

      if ( hitTime && hitTime < bestHitTime ) {
        bestHitIndex = j;
        bestHitTime = hitTime;
      }
    }

    if ( bestHitTime < Infinity ) {
      const intersection = [
        loopLine[ 0 ] + ( loopLine[ 2 ] - loopLine[ 0 ] ) * bestHitTime,
        loopLine[ 1 ] + ( loopLine[ 3 ] - loopLine[ 1 ] ) * bestHitTime,
      ];

      const brushLineInfo = brushLines[ bestHitIndex ];
      const brushLine = brushLineInfo.line;

      // TODO: Set or clear next's based on whether we are heading into or out of the shape
      //       Also dependent on isAdd or subtract
      const isBrushEnteringLoop = !isPointInsideLine( brushLine[ 0 ], brushLine[ 1 ], ...loopLine );

      ctx.fillStyle = isBrushEnteringLoop ? 'lime' : 'red';
      Util.drawPoint( ctx, intersection, 0.05 );

      // TODO: Don't clear the next for after split, they may get split again later and still be valid

      // after split
      const loopAfterSplit = {
        line: [
          intersection[ 0 ],
          intersection[ 1 ],
          loopLine[ 2 ],
          loopLine[ 3 ],
        ],
        next: loopLines[ i ].next,
        color: 'darkred',
      };

      loopLines.push( loopAfterSplit );

      const brushAfterSplit = {
        line: [
          intersection[ 0 ],
          intersection[ 1 ],
          brushLine[ 2 ],
          brushLine[ 3 ],
        ],
        next: brushLineInfo.next,
        color: 'darkred',
      };

      brushLines.push( brushAfterSplit );

      // before split
      loopLine[ 2 ] = intersection[ 0 ];
      loopLine[ 3 ] = intersection[ 1 ];
      loopLines[ i ].next = isBrushEnteringLoop ? null : brushAfterSplit;
      loopLines[ i ].color = 'green';

      brushLine[ 2 ] = intersection[ 0 ];
      brushLine[ 3 ] = intersection[ 1 ];
      brushLineInfo.next = isBrushEnteringLoop ? loopAfterSplit : null;
      brushLineInfo.color = 'green';
    }
  }

  drawLinkedLines( ctx, loopLines );
  drawLinkedLines( ctx, brushLines );

  const newLoops = [];

  // Build resulting points
  const unvisited = new Set( loopLines );

  for ( let j = 0; j < 100; j ++ ) {
    const newPoints = [];
    let validLoop = true;

    const visited = new Set();
    let [ current ] = unvisited;

    for ( let i = 0; i < 100; i ++ ) {

      unvisited.delete( current );
      visited.add( current );

      if ( current.next === null ) {
        console.log( 'invalid loop, abandonning' );
        validLoop = false;
        break;
      }

      newPoints.push( [ current.line[ 0 ], current.line[ 1 ] ] );

      current = current.next;

      if ( visited.has( current ) ) {
        break;
      }
    }

    // if ( currentLoopClockwise === isClockwise( newPoints ) ) {
    if ( validLoop ) {
      newLoops.push( newPoints );
    }
    // }

    if ( unvisited.size === 0 ) {
      break;
    }
  }

  console.log( newLoops );

  newLoops.forEach( ( loop, index ) => {

    // ctx.beginPath();
    // loop.forEach( p => ctx.lineTo( ...p ) );
    // ctx.closePath();

    // ctx.fillStyle = '#c71';
    // ctx.fill();

    ctx.strokeStyle = colors[ index % colors.length ];
    ctx.fillStyle = 'red';

    drawLines( ctx, loop );
  } );
}

function drawLines( ctx, points ) {
  getLinesFromPoints( points ).forEach( line =>
    Util.drawLine2( ctx, line, true )
  );

  points.forEach( point =>
    Util.drawPoint( ctx, point, 0.05 )
  );
}

function drawLinkedLines( ctx, linkedLines ) {
  linkedLines.forEach( lineInfo => {
    ctx.lineWidth = 0.03;
    ctx.strokeStyle = lineInfo.color ?? 'yellow';
    Util.drawLine2( ctx, lineInfo.line, true )

    if ( lineInfo.next ) {
      const curr = lineInfo.line;
      const next = lineInfo.next.line;

      ctx.lineWidth = 0.04;
      ctx.strokeStyle = 'teal';
      ctx.beginPath();
      ctx.moveTo(
        curr[ 0 ] + 0.7 * ( curr[ 2 ] - curr[ 0 ] ),
        curr[ 1 ] + 0.7 * ( curr[ 3 ] - curr[ 1 ] ),
      );
      ctx.quadraticCurveTo(
        curr[ 2 ],
        curr[ 3 ],
        next[ 0 ] + 0.3 * ( next[ 2 ] - next[ 0 ] ),
        next[ 1 ] + 0.3 * ( next[ 3 ] - next[ 1 ] ),
      );
      ctx.stroke();
    }
  } );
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

function getConnectedSplitLines( currentLoops, removePoints ) {
  const newLoops = [];

  currentLoops.forEach( currentPoints => {
    const currentLines = getLinkedLoop( currentPoints );
    const removeLines = getLinkedLoop( removePoints );

    // Remove current loop if it is completely surrounded by remove loop
    // (remove loop has lines facing inward, so we use opposite of "is point inside line")
    const currentSurrounded = currentPoints.every( currentPoint =>
      removeLines.every( removeLine =>
        isPointInsideLine( ...currentPoint, ...removeLine.line ) === false
      )
    );

    if ( currentSurrounded ) {
      console.log( 'current is completely surrounded, removing' );
      return;
    }

    // Add removeLoop in its entirety if it is completely surrounded by currentLoop
    const removeSurrounded = removePoints.every( removePoint =>
      currentLines.every( currentLine =>
        isPointInsideLine( ...removePoint, ...currentLine.line ) === true
      )
    );

    if ( removeSurrounded ) {
      console.log( 'remove is completely surrounded!' );

      newLoops.push( currentPoints, removePoints );

      return;
    }

    // Otherwise, find the intersections and create mix of current and remove loops
    const currentLoopClockwise = isClockwise( currentPoints );
    const removeLoopClockwise = isClockwise( removePoints );
    const isAdd = currentLoopClockwise === removeLoopClockwise;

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

        const removeLineInfo = removeLines[ bestHitIndex ];
        const removeLine = removeLineInfo.line;

        // TODO: Set or clear next's based on whether we are heading into or out of the shape
        //       Also dependent on isAdd or subtract
        const removeHeadingOut = isPointInsideLine( removeLine[ 0 ], removeLine[ 1 ], ...currentLine );

        // TODO: Don't clear the next for after split, they may get split again later and still be valid

        // after split
        const currentAfterSplit = {
          line: [
            intersection[ 0 ],
            intersection[ 1 ],
            currentLine[ 2 ],
            currentLine[ 3 ],
          ],
          next: removeHeadingOut ? null : currentLines[ i ].next,
        };

        currentLines.push( currentAfterSplit );

        const removeAfterSplit = {
          line: [
            intersection[ 0 ],
            intersection[ 1 ],
            removeLine[ 2 ],
            removeLine[ 3 ],
          ],
          next: removeHeadingOut ? removeLineInfo.next : null,
        };

        removeLines.push( removeAfterSplit );

        // before split
        currentLine[ 2 ] = intersection[ 0 ];
        currentLine[ 3 ] = intersection[ 1 ];
        currentLines[ i ].next = removeHeadingOut ? removeAfterSplit : null;

        removeLine[ 2 ] = intersection[ 0 ];
        removeLine[ 3 ] = intersection[ 1 ];
        removeLineInfo.next = removeHeadingOut ? null : currentAfterSplit;
      }
    }

    // TODO: Should we remove the lines with nulled out nexts?
    const activeLines = currentLines.filter( e => e.next !== null )

    console.log( 'currentLine' );
    console.log( currentLines );
    console.log( 'removeLines' );
    console.log( removeLines );

    console.log( 'activeLines' );
    console.log( activeLines );

    // Build resulting points
    const unvisited = new Set( activeLines );

    for ( let j = 0; j < 100; j ++ ) {
      const newPoints = [];

      const visited = new Set();
      let [ current ] = unvisited;

      for ( let i = 0; i < 100; i ++ ) {

        unvisited.delete( current );
        visited.add( current );

        // if ( current.next === null ) {
        //   break;
        // }

        newPoints.push( [ current.line[ 0 ], current.line[ 1 ] ] );

        current = current.next;

        if ( current === null ) {
          console.log( 'invalid next!');
        }

        if ( current === null || visited.has( current ) ) {
          break;
        }
      }

      // if ( currentLoopClockwise === isClockwise( newPoints ) ) {
        newLoops.push( newPoints );
      // }

      if ( unvisited.size === 0 ) {
        break;
      }
    }

  } );

  console.log( 'newLoops' );
  console.log( newLoops );

  return newLoops;
}

function isClockwise( loop ) {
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

  if ( e.deltaY ) {
    mouseSize += e.deltaY * -0.001;
  }

  if ( e.buttons === 1 ) {
    level = getConnectedSplitLines( level, getBrushPoints() );
  }

  gameCanvas.redraw();
}

document.addEventListener( 'pointerdown', pointerInput );
document.addEventListener( 'pointermove', pointerInput );
document.addEventListener( 'wheel', pointerInput );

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

function isPointInsideLine( x, y, x1, y1, x2, y2 ) {
  return ( x - x1 ) * ( y2 - y1 ) + ( y - y1 ) * ( x1 - x2 ) < 0;
}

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