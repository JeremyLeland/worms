// Gonna play with levels of lines instead

import { GameCanvas } from '../../src/common/GameCanvas.js';
import * as Util from '../../src/common/Util.js';
import { vec2 } from '../../lib/gl-matrix.js';

const width = 8;
const height = 6;

const lines = [
  [ 2,2 , 6,2 ],
  [ 6,2 , 6,5 ],
  [ 6,5 , 2,5 ],
  [ 2,5 , 2,2 ],
];

const mousePos = [ 0, 0 ];
const mouseSize = 0.5;

function getCursorLines() {
  return [
    [ mousePos[ 0 ] - mouseSize, mousePos[ 1 ] - mouseSize, mousePos[ 0 ] - mouseSize, mousePos[ 1 ] + mouseSize ],
    [ mousePos[ 0 ] - mouseSize, mousePos[ 1 ] + mouseSize, mousePos[ 0 ] + mouseSize, mousePos[ 1 ] + mouseSize ],
    [ mousePos[ 0 ] + mouseSize, mousePos[ 1 ] + mouseSize, mousePos[ 0 ] + mouseSize, mousePos[ 1 ] - mouseSize ],
    [ mousePos[ 0 ] + mouseSize, mousePos[ 1 ] - mouseSize, mousePos[ 0 ] - mouseSize, mousePos[ 1 ] - mouseSize ],
  ];
}

const gameCanvas = new GameCanvas();
gameCanvas.setBounds( 0, 0, width, height );

gameCanvas.draw = ( ctx ) => {

  ctx.beginPath();
  lines.forEach( line => ctx.lineTo( line[ 0 ], line[ 1 ] ) );

  ctx.fillStyle = '#c71';
  ctx.fill();

  ctx.strokeStyle = 'white';
  ctx.lineWidth = 0.02;
  lines.forEach( line => Util.drawLine2( ctx, line, true ) );

  getCursorLines().forEach( line => Util.drawLine2( ctx, line, true ) );
}

function getNewLines( currentLines, removeLines ) {

  removeLines.forEach( removeLine => {
    currentLines.forEach( currentLine => {
      const intersection = getLineIntersection( ...removeLine, ...currentLine );

      if ( intersection ) {
        console.log( intersection );

        currentLine[ 2 ] = intersection[ 0 ];
        currentLine[ 3 ] = intersection[ 1 ];
      }
    } );
  } );
}

function pointerInput( e ) {
  mousePos[ 0 ] = gameCanvas.getX( e.x );
  mousePos[ 1 ] = gameCanvas.getY( e.y );

  if ( e.buttons === 1 ) {
    getNewLines( lines, getCursorLines() );
  }

  gameCanvas.redraw();
}

document.addEventListener( 'pointerdown', pointerInput );
document.addEventListener( 'pointermove', pointerInput );

function getLineIntersection( x1, y1, x2, y2, x3, y3, x4, y4 ) {
  const D = ( y4 - y3 ) * ( x2 - x1 ) - ( x4 - x3 ) * ( y2 - y1 );

  if ( D != 0 ) {
    const uA = ( ( x4 - x3 ) * ( y1 - y3 ) - ( y4 - y3 ) * ( x1 - x3 ) ) / D;
    const uB = ( ( x2 - x1 ) * ( y1 - y3 ) - ( y2 - y1 ) * ( x1 - x3 ) ) / D;

    if ( 0 <= uA && uA <= 1 && 0 <= uB && uB <= 1 ) {
      return [
        x1 + ( x2 - x1 ) * uA,
        y1 + ( y2 - y1 ) * uA,
      ];
    }
  }
}