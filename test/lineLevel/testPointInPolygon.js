// Playing with Modified-Polygon Method for Point-in-Polygon Problem
// https://www.researchgate.net/publication/335796456_Modified-Polygon_Method_for_Point-in-Polygon_Problem

import { GameCanvas } from '../../src/common/GameCanvas.js';
import * as Util from '../../src/common/Util.js';
import { vec2 } from '../../lib/gl-matrix.js';

import * as LoopMap from '../../src/LoopMap.js';

const width = 8;
const height = 6;

const points = getCirclePoints( [ width / 2, height / 2 ], 2, 4 );

console.log( getArea( points ) );

const mousePos = [ 4, 1 ];


const gameCanvas = new GameCanvas();
gameCanvas.setBounds( 0, 0, width, height );

gameCanvas.draw = ( ctx ) => {
  ctx.strokeStyle = 'white';
  ctx.lineWidth = 0.02;
  
  LoopMap.drawLoops( ctx, [ points ] );

  // let closestIndex, closestDist = Infinity;

  // TODO: Would it be better to test for closest edge here? Seems that's what we really want
  //        Is it just slow?

  // points.forEach( ( point, index ) => {
  //   const dist = vec2.squaredDistance( mousePos, point );
  //   if ( dist < closestDist ) {
  //     closestIndex = index;
  //     closestDist = dist;
  //   }
  // } );

  // const A = points[ closestIndex ];
  // const B = points.at( closestIndex - 1 );
  // const C = points[ ( closestIndex + 1 ) % points.length ];

  // ctx.fillStyle = 'yellow';
  // Util.drawPoint( ctx, A, 0.03 );

  // ctx.strokeStyle = 'orange';
  // Util.drawLine( ctx, A, B );
  // ctx.strokeStyle = 'lime';
  // Util.drawLine( ctx, A, C );

  // ctx.strokeStyle = 'yellow';
  // Util.drawLine( ctx, mousePos, B );

  // const hitTime = getLineIntersectionTime( ...mousePos, ...B, ...A, ...C );
  // if ( hitTime ) {
  //   const hitPos = [
  //     mousePos[ 0 ] + ( B[ 0 ] - mousePos[ 0 ] ) * hitTime,
  //     mousePos[ 1 ] + ( B[ 1 ] - mousePos[ 1 ] ) * hitTime,
  //   ];

  //   ctx.fillStyle = 'blue';
  //   Util.drawPoint( ctx, hitPos, 0.03 );
  // }


  // ctx.fillStyle = 'white';
  ctx.fillStyle = LoopMap.isPointInPolygon( ...mousePos, points ) ? 'lime' : 'darkred';
  Util.drawPoint( ctx, mousePos, 0.03 );

}

// https://en.wikipedia.org/wiki/Shoelace_formula#Triangle_formula
function getArea( points ) {
  let area = 0;

  for ( let i = 0; i < points.length; i ++ ) {
    const curr = points[ i ];
    const next = points[ ( i + 1 ) % points.length ];

    area += curr[ 0 ] * next[ 1 ] - next[ 0 ] * curr[ 1 ];
  }

  return area / 2;
}


function pointerInput( e ) {
  mousePos[ 0 ] = gameCanvas.getX( e.x );
  mousePos[ 1 ] = gameCanvas.getY( e.y );

  gameCanvas.redraw();
}

document.addEventListener( 'pointerdown', pointerInput );
document.addEventListener( 'pointermove', pointerInput );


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