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

  for ( let i = 0; i < 50; i ++ ) {
    const blood = {
      type: 'blood',
      pos: [ ...pos ],
      vel: [ 0, 0 ],
      radius: 0.4 + Math.random() * 0.25,
      health: 1,
      color: `rgb(${ 200 + Math.random() * 50 }, 0, 0 )`,
    };

    launch( blood );

    world.entities.push( blood );
  }

  for ( let i = 0; i < 5; i ++ ) {
    const gib = {
      type: 'gib',
      pos: [ ...pos ],
      vel: [ 0, 0 ],
      radius: 2,
      health: 1,
      color: 'green',
      delay: 0,
      bloodLeft: 10,
    };

    launch( gib );

    world.entities.push( gib );
  }
} );

const PosOffset = 2;
const SpeedOffset = 0.1;

function launch( entity ) {
  const angle = Math.random() * Math.PI * 2;
  const dir = [ Math.cos( angle ), Math.sin( angle ) ];
  const dist = 0.2 + Math.random();

  vec2.scaleAndAdd( entity.pos, entity.pos, dir, dist * PosOffset );
  vec2.scaleAndAdd( entity.vel, entity.vel, dir, dist * SpeedOffset );
}

gameCanvas.start();
