import * as Util from './common/Util.js';

export function getLoopsAfterBrush( loops, brushPoints, debugCtx ) {
  // let foundAnyBrushIntersection = false;
  // let foundAnyBrushInside = false;

  const brushLines = getLinkedLinesFromPoints( brushPoints );
  const isBrushClockwise = isClockwise( brushPoints );

  const loopLines = [];
  loops.forEach( loopPoints => loopLines.push( ...getLinkedLinesFromPoints( loopPoints ) ) );

    // const loopLines = getLinkedLinesFromPoints( loopPoints );
    // const isLoopClockwise = isClockwise( loopPoints );

    // const isAdd = isLoopClockwise === isBrushClockwise;

    let foundIntersection = false;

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
        // foundAnyBrushIntersection = true;
        foundIntersection = true;

        const intersection = [
          loopLine[ 0 ] + ( loopLine[ 2 ] - loopLine[ 0 ] ) * bestHitTime,
          loopLine[ 1 ] + ( loopLine[ 3 ] - loopLine[ 1 ] ) * bestHitTime,
        ];

        const brushLineInfo = brushLines[ bestHitIndex ];
        const brushLine = brushLineInfo.line;

        // TODO: Set or clear next's based on whether we are heading into or out of the shape
        //       Also dependent on isAdd or subtract
        // const isBrushEnteringLoop = isPointInsideLine( brushLine[ 0 ], brushLine[ 1 ], ...loopLine ) !== isLoopClockwise;

        // if ( debugCtx ) {
        //   debugCtx.fillStyle = isBrushEnteringLoop ? 'lime' : 'red';
        //   Util.drawPoint( debugCtx, intersection, 0.05 );
        // }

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
          next: /*isAdd || isBrushEnteringLoop ?*/ brushLineInfo.next /*: null*/,
          color: 'darkred',
        };

        brushLines.push( brushAfterSplit );

        // before split
        loopLine[ 2 ] = intersection[ 0 ];
        loopLine[ 3 ] = intersection[ 1 ];
        loopLines[ i ].next = /*isBrushEnteringLoop === isAdd ? null :*/ brushAfterSplit;
        loopLines[ i ].color = 'green';

        brushLine[ 2 ] = intersection[ 0 ];
        brushLine[ 3 ] = intersection[ 1 ];
        brushLineInfo.next = /*isBrushEnteringLoop === isAdd ?*/ loopAfterSplit /*: null*/;
        brushLineInfo.color = 'green';
      }

      if ( debugCtx ) {
        drawLinkedLines( debugCtx, loopLines );
        drawLinkedLines( debugCtx, brushLines );
      }

      // ctx.fillStyle = 'black';
      // ctx.fillRect( 0, 0, width, height );
    }

    // drawLinkedLines( ctx, loopLines );
    // drawLinkedLines( ctx, brushLines );

    //
    // Special cases if no intersection
    //
    if ( !foundIntersection ) {
    //   // Loop completely inside brush
    //   const loopInsideBrush = loopPoints.every( loopPoint =>
    //     brushLines.every( brushLine =>
    //       isPointInsideLine( ...loopPoint, ...brushLine.line ) === isBrushClockwise
    //     )
    //   );

    //   if ( loopInsideBrush ) {
    //     foundAnyBrushIntersection = true;

    //     // do not add loop

    //     if ( isAdd ) {
    //       console.log( 'Adding brush points because loop is inside add brush' );
    //       newLoops.push( brushPoints );
    //     }
    //   }
    //   else {
    //     newLoops.push( loopPoints );
    //   }

    //   // Brush completely inside loop
    //   const brushInsideLoop = brushPoints.every( brushPoint =>
    //     loopLines.every( loopLine =>
    //       isPointInsideLine( ...brushPoint, ...loopLine.line ) === isLoopClockwise
    //     )
    //   );

    //   if ( brushInsideLoop ) {
    //     foundAnyBrushInside = true;

    //     // if ( !isAdd ) {
    //     //   console.log( 'Adding brush points because subtract brush is inside loop' );
    //     //   newLoops.push( brushPoints );
    //     // }
    //   }
    //   else {
    //     // if ( isAdd ) {
    //     //   newLoops.push( brushPoints );
    //     // }
    //   }

      return loops.concat( brushPoints );

    }
    else {

      // TODO: Get all the loops, then only include ones that have a point outside brush
      const newLoops = getPointsFromLinkedLines( loopLines );

      return newLoops.filter( loopPoints => {

        const outsideBrush = loopPoints.find( loopPoint => {
          const onEdge = brushLines.find( brushLine =>
            // isPointInsideLine( ...loopPoint, ...brushLine.line ) === false
            isPointOnLine( ...loopPoint, ...brushLine.line )
          );

          const inside = isPointInPolygon( ...loopPoint, brushPoints );

          console.log( onEdge, inside );

          return !onEdge && !inside;
        } );

        console.log( 'outside brush: ', outsideBrush );

        return outsideBrush !== undefined;
      } );
    }
  

  // if ( !foundAnyBrushIntersection ) {
  //   if ( isBrushClockwise ) {
  //     console.log( 'Adding brush point because brush is clockwise and no overlap found' );
  //     newLoops.push( brushPoints );
  //   }
  //   else if ( foundAnyBrushInside ) {
  //     console.log( 'Adding brush points because subtract brush is inside loop' );
  //     newLoops.push( brushPoints );
  //   }
  // }

}

export function drawLoops( ctx, loops ) {
  const colors = [ 'red', 'orange', 'yellow', 'lime', 'cyan', 'purple' ];

  // Combined fill
  const path = new Path2D();
  loops.forEach( loop => {
    const subpath = new Path2D();
    loop.forEach( p => subpath.lineTo( ...p ) );
    subpath.closePath();
    
    path.addPath( subpath );
  } );

  ctx.fillStyle = '#c718';
  ctx.fill( path );

  // Outlines and points
  loops.forEach( ( loop, index ) => {
    ctx.strokeStyle = colors[ index % colors.length ];
    ctx.fillStyle = 'red';

    drawLines( ctx, loop );
  } );
}

export function drawLines( ctx, points ) {
  getLinesFromPoints( points ).forEach( line =>
    Util.drawLine2( ctx, line, true )
  );

  points.forEach( point =>
    Util.drawPoint( ctx, point, 0.05 )
  );
}

//
// Linked lines (references to next)
//

export function getLinesFromPoints( points ) {
  const lines = [];

  for ( let i = 0; i < points.length; i ++ ) {
    const curr = points[ i ];
    const next = points[ ( i + 1 ) % points.length ];

    lines.push( [ ...curr, ...next ] );
  }

  return lines;
}

function getLinkedLinesFromPoints( points ) {
  const lines = getLinesFromPoints( points ).map( e => ( { line: e } ) );

  for ( let i = 0; i < lines.length; i ++ ) {
    lines[ i ].next = lines[ ( i + 1 ) % lines.length ];
  }

  return lines;
}

function getPointsFromLinkedLines( linkedLines ) {
  const loops = [];

  const unvisited = new Set( linkedLines );

  for ( let j = 0; j < 100; j ++ ) {
    const points = [];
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

      points.push( [ current.line[ 0 ], current.line[ 1 ] ] );

      current = current.next;

      if ( visited.has( current ) ) {
        break;
      }
    }

    // if ( currentLoopClockwise === isClockwise( newPoints ) ) {
    if ( validLoop ) {
      loops.push( points );
    }
    // }

    if ( unvisited.size === 0 ) {
      break;
    }
  }

  return loops;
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

export function isPointOnLine( x, y, x1, y1, x2, y2 ) {
  // const dist1 = Math.hypot( x1 - x, y1 - y );
  // const dist2 = Math.hypot( x2 - x, y2 - y );
  // const dist3 = Math.hypot( x2 - x1, y2 - y1 );

  // return dist1 + dist2 - dist3 < 1e-4;

  const dx = x2 - x1;
  const dy = y2 - y1;

  const cross = ( x - x1 ) * dy - ( y - y1 ) * dx;

  if ( Math.abs( cross ) > 0.01 ) {
    return false;
  }

  const dot = ( x - x1 ) * dx + ( y - y1 ) * dy;
  const lenSq = dx * dx + dy * dy;

  return dot >= 0 && dot <= lenSq;
}

export function isPointInPolygon( x, y, points ) {
  let inside = false;

  for ( let i = 0, j = points.length - 1; i < points.length; j = i ++ ) {
    const xi = points[ i ][ 0 ];
    const yi = points[ i ][ 1 ];
    const xj = points[ j ][ 0 ];
    const yj = points[ j ][ 1 ];

    const intersects =
      ( yi > y ) !== ( yj > y ) &&
      x < ( xj - xi ) * ( y - yi ) / ( yj - yi ) + xi;

    if ( intersects ) {
      inside = !inside;
    }
  }

  return inside;
}

function isPointInsideLine( x, y, x1, y1, x2, y2 ) {
  const val = ( x - x1 ) * ( y2 - y1 ) + ( y - y1 ) * ( x1 - x2 );

  // console.log( 'point', x, y, 'line', x1, y1, x2, y2 );
  // console.log( 'val', val, 'returning', val < 0 );

  return val <= 0;


  // return ( x - x1 ) * ( y2 - y1 ) + ( y - y1 ) * ( x1 - x2 ) < 0;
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