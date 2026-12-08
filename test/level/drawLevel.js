import { GameCanvas } from '../../src/common/GameCanvas.js';
import { vec2 } from '../../lib/gl-matrix.js';

import { Level } from '../../src/Level.js';

const level = new Level( 320, 240 );

const gameCanvas = new GameCanvas();
gameCanvas.setBounds( 0, 0, level.getCols(), level.getRows() );

gameCanvas.update = ( dt ) => {
}

gameCanvas.draw = ( ctx ) => {
  ctx.imageSmoothingEnabled = false;

  level.draw( ctx );
}

document.addEventListener( 'pointerdown', e => {
  const pos = vec2.set( [], gameCanvas.getX( e.x ), gameCanvas.getY( e.y ) );

  const newParticles = [];

  level.clearCircle( pos[ 0 ], pos[ 1 ], 10, newParticles, 0.1 );

  console.log( newParticles );

  gameCanvas.redraw();

} );

// gameCanvas.start();
