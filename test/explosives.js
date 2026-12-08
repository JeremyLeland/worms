import * as MaskMap from '../src/MaskMap.js';
import * as Worms from '../src/Worms.js';

import { GameCanvas } from '../src/common/GameCanvas.js';
import { vec2 } from '../lib/gl-matrix.js';


const world = {
  entities: [],
  map: MaskMap.create( 320, 240, Worms.Terrain.Dirt ),
}

MaskMap.setTerrainCircle( world.map, 30, 30, 30, 0 );
MaskMap.setTerrainCircle( world.map, 80, 40, 60, 0 );
MaskMap.setTerrainCircle( world.map, 120, 60, 30, 0 );

MaskMap.setTerrainCircle( world.map, 150, 70, 70, 0 );

world.entities.push(
  Object.assign(
    Worms.createPlayer(),
    {
      pos: [ 100, 50 ],
      rope: {
        pos: [ 100, 0 ],
        length: 70,
      },
      color: 'green',
    }
  )
);

world.entities.push(
  Object.assign(
    Worms.createPlayer(),
    {
      pos: [ 150, 50 ],
      rope: {
        pos: [ 150, 0 ],
        length: 70,
      },
      color: 'teal',
    }
  )
);

world.entities.push(
  Object.assign(
    Worms.createPlayer(),
    {
      pos: [ 180, 50 ],
      rope: {
        pos: [ 200, 0 ],
        length: 70,
      },
      color: 'gray',
    }
  )
);


const backgroundImage = new OffscreenCanvas( world.map.cols, world.map.rows );
const backgroundCtx = backgroundImage.getContext( '2d' );
backgroundCtx.fillStyle = '#321';
backgroundCtx.fillRect( 0, 0, world.map.cols, world.map.rows );

const foregroundImage = new OffscreenCanvas( world.map.cols, world.map.rows );
const foregroundCtx = foregroundImage.getContext( '2d', { willReadFrequently: true } );
foregroundCtx.fillStyle = 'rgb(200, 100, 20)';
foregroundCtx.fillRect( 0, 0, world.map.cols, world.map.rows );


const gameCanvas = new GameCanvas();
gameCanvas.setBounds( 0, 0, world.map.cols, world.map.rows );

gameCanvas.update = ( dt ) => {
  Worms.update( world, dt );
}

gameCanvas.draw = ( ctx ) => {
  ctx.shadowColor = 'transparent';
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage( backgroundImage, 0, 0 );

  MaskMap.makeMaskTransparent( foregroundCtx, world.map, Worms.Terrain.Empty );
  ctx.drawImage( foregroundImage, 0, 0 );

  Worms.drawEntities( ctx, world.entities );
}


const Keys = {
  ToggleUpdates: 'p',
  StepFrame: 'o',
};

document.addEventListener( 'keydown', e => {

  if ( e.key === Keys.ToggleUpdates )  gameCanvas.toggle();
  else if ( e.key === Keys.StepFrame ) {
    gameCanvas.update( 10 );
    gameCanvas.redraw();
  }

} );


document.addEventListener( 'pointerdown', e => {
  const pos = vec2.set( [], gameCanvas.getX( e.x ), gameCanvas.getY( e.y ) );

  world.entities.push(
    {
      type: 'explosion',
      pos: pos,
      radius: 0,
      maxRadius: 50,
      timeLeft: 300,
    }
  );

} );

gameCanvas.start();
