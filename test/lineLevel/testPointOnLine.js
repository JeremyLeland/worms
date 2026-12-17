import { GameCanvas } from '../../src/common/GameCanvas.js';
import * as Util from '../../src/common/Util.js';
import { vec2 } from '../../lib/gl-matrix.js';

import * as LoopMap from '../../src/LoopMap.js';

const width = 8;
const height = 6;

const lines = LoopMap.getLinesFromPoints( getCirclePoints( [ width / 2, height / 2 ], 2, 10 ) );

const mousePos = [ 4, 1 ];


const gameCanvas = new GameCanvas();
gameCanvas.setBounds( 0, 0, width, height );

gameCanvas.draw = ( ctx ) => {
  ctx.strokeStyle = 'white';
  ctx.lineWidth = 0.02;
  
  lines.forEach( line => Util.drawLine2( ctx, line, true ) );

  const onLine = lines.find( line => LoopMap.isPointOnLine( ...mousePos, ...line ) );

  if ( onLine ) {
    ctx.strokeStyle = 'yellow';
    Util.drawLine2( ctx, onLine, true );
  }

  ctx.fillStyle = onLine ? 'lime' : 'red';
  Util.drawPoint( ctx, mousePos, 0.03 );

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
