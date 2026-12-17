import { GameCanvas } from '../../src/common/GameCanvas.js';
import * as Util from '../../src/common/Util.js';
import { vec2 } from '../../lib/gl-matrix.js';

import * as LoopMap from '../../src/LoopMap.js';

const width = 8;
const height = 6;

const map = {
  width: width,
  height: height,
  loops: [
    // [ [ 0, 0 ], [ width, 0 ], [ width, height ], [ 0, height ] ],

    // [ [ 3, 2 ], [ 3, 4 ], [ 5, 3 ] ],

    [ [ 2, 4 ], [ 2, 2 ], [ 3, 3 ] ],
    [ [ 4, 4 ], [ 4, 2 ], [ 5, 3 ] ],
  ],
};

const mousePos = [ width / 2, height / 2 ];
let mouseSize = 1;
let shiftDown = false;

function getBrushPoints() {
  return getCirclePoints( mousePos, mouseSize, 3, shiftDown );
}

const gameCanvas = new GameCanvas();
gameCanvas.setBounds( 0, 0, width, height );

gameCanvas.draw = ( ctx ) => {
  ctx.lineWidth = 0.02;
  
  // map.loops = LoopMap.getLoopsAfterBrush( map.loops, [ [ 2.5, 4 ], [ 2.5, 2 ], [ 4.5, 3 ] ] /*, ctx*/ );

  LoopMap.drawLoops( ctx, map.loops );

  // Brush
  ctx.strokeStyle = 'white';
  ctx.fillStyle = 'white';
  LoopMap.drawLines( ctx, getBrushPoints() );
}


function pointerInput( e ) {
  mousePos[ 0 ] = gameCanvas.getX( e.x );
  mousePos[ 1 ] = gameCanvas.getY( e.y );

  if ( e.deltaY ) {
    mouseSize += e.deltaY * -0.001;
  }

  if ( e.buttons === 1 ) {
    map.loops = LoopMap.getLoopsAfterBrush( map.loops, getBrushPoints() );

    console.log( map.loops );
  }

  gameCanvas.redraw();
}

document.addEventListener( 'pointerdown', pointerInput );
document.addEventListener( 'pointermove', pointerInput );
document.addEventListener( 'wheel', pointerInput );

function keyInput( e ) {
  shiftDown = e.shiftKey;

  gameCanvas.redraw();
}

document.addEventListener( 'keydown', keyInput );
document.addEventListener( 'keyup', keyInput );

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
