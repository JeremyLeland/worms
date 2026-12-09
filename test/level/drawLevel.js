import { GameCanvas } from '../../src/common/GameCanvas.js';
import { vec2 } from '../../lib/gl-matrix.js';

import { Level } from '../../src/Level.js';

const world = {
  entities: [],
  level: new Level( 320, 240 ),
}

world.level.drawToCanvas( ctx => {
  ctx.font = '100px Times New Roman';
  ctx.fillStyle = 'blue';
  ctx.fillText( 'Moo', 40, 100 );
} );


const gameCanvas = new GameCanvas();
gameCanvas.setBounds( 0, 0, world.level.getCols(), world.level.getRows() );

gameCanvas.update = ( dt ) => {
}

gameCanvas.draw = ( ctx ) => {
  world.level.draw( ctx );

  world.entities.forEach( entity => {
    ctx.save(); {
      ctx.translate( ...entity.pos );

      ctx.beginPath();
      ctx.arc( 0, 0, 1, 0, Math.PI * 2 );

      ctx.fillStyle = entity.color;
      ctx.fill();
    }
    ctx.restore();
  } );
}

document.addEventListener( 'pointerdown', e => {
  const pos = vec2.set( [], gameCanvas.getX( e.x ), gameCanvas.getY( e.y ) );

  const newParticles = [];

  world.level.clearCircle( pos[ 0 ], pos[ 1 ], 10, newParticles, 0.1 );

  console.log( newParticles );

  world.entities.push( ...newParticles );

  gameCanvas.redraw();

} );

// gameCanvas.start();
