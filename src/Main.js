import * as MaskMap from '../src/MaskMap.js';
import * as Worms from './Worms.js';

import { GameCanvas } from '../src/common/GameCanvas.js';
import * as Collisions from '../src/common/Collisions.js';
import { KeyInput } from '../src/common/KeyInput.js';
import { vec2 } from '../lib/gl-matrix.js';


const world = {
  entities: [],
  map: MaskMap.create( 320, 240, Worms.Terrain.Dirt ),
}

MaskMap.setTerrainCircle( world.map, 30, 30, 30, 0 );
MaskMap.setTerrainCircle( world.map, 80, 40, 60, 0 );
MaskMap.setTerrainCircle( world.map, 120, 60, 30, 0 );

MaskMap.setTerrainCircle( world.map, 150, 70, 70, 0 );

// MaskMap.setTerrainCircle( world.map, 40, 40, 10, 1 );
// MaskMap.setTerrainCircle( world.map, 74, 50, 30, 1 );
// MaskMap.setTerrainCircle( world.map, 100, 45, 20, 1 );

let player = Worms.createPlayer(
  {
    id: 'player1',
    pos: [ 180, 50 ],
    // rope: {
    //   pos: [ 150, 0 ],
    //   length: 70,
    // },
    color: 'green',
  }
);
let player2 = Worms.createPlayer(
  {
    id: 'player2',
    pos: [ 35, 50 ],
    rope: {
      pos: [ 50, 0 ],
      length: 40,
    },
    color: 'teal',
  }
);
let player3 = Worms.createPlayer(
  {
    id: 'player2',
    pos: [ 75, 60 ],
    rope: {
      pos: [ 100, 0 ],
      length: 50,
    },
    color: '#739',
  }
);
let player4 = Worms.createPlayer(
  {
    id: 'player2',
    pos: [ 135, 50 ],
    rope: {
      pos: [ 150, 0 ],
      length: 40,
    },
    color: '#a32',
  }
);

world.entities.push( player, player2, player3, player4 );


const backgroundImage = new OffscreenCanvas( world.map.cols, world.map.rows );
const backgroundCtx = backgroundImage.getContext( '2d' );
backgroundCtx.fillStyle = Worms.BackgroundColor;
backgroundCtx.fillRect( 0, 0, world.map.cols, world.map.rows );

const foregroundImage = new OffscreenCanvas( world.map.cols, world.map.rows );
const foregroundCtx = foregroundImage.getContext( '2d', { willReadFrequently: true } );
foregroundCtx.fillStyle = Worms.DirtColor
foregroundCtx.fillRect( 0, 0, world.map.cols, world.map.rows );

// const shadowLayerImage = new OffscreenCanvas( world.map.cols, world.map.rows );
// const shadowLayerCtx = shadowLayerImage.getContext( '2d' );

const gameCanvas = new GameCanvas();
gameCanvas.setBounds( 0, 0, world.map.cols, world.map.rows );

gameCanvas.update = ( dt ) => {
  Worms.update( world, dt );
}

gameCanvas.draw = ( ctx ) => {
  ctx.shadowColor = 'transparent';
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage( backgroundImage, 0, 0 );

  // shadowLayerCtx.clearRect( 0, 0, map.cols, map.rows );

  MaskMap.makeMaskTransparent( foregroundCtx, world.map, Worms.Terrain.Empty );
  // shadowLayerCtx.drawImage( foregroundImage, 0, 0 );
  ctx.drawImage( foregroundImage, 0, 0 );

  Worms.drawEntities( ctx, world.entities );
  // drawEntities( shadowLayerCtx, entities );

  // ctx.shadowColor = '#0009';
  // ctx.shadowOffsetX = -9;
  // ctx.shadowOffsetY = 9;
  // ctx.shadowBlur = 0;

  // ctx.drawImage( shadowLayerImage, 0, 0 );

  // drawBar( ctx, [ 2, 2, 100, 5 ], player2.health / Worms.PlayerMaxHealth, '#0f08' );

  // const weaponValue = player.weapon.isReloading ?
  //   1 - ( player.weapon.delay / Worms.RifleReloadDelay ) : player.weapon.shotsLeft / Worms.RifleShots;

  // drawBar( ctx, [ 104, 2, 100, 5 ], weaponValue, '#0af8' );

  ctx.font = '6px Arial';
  ctx.fillStyle = 'white';
  ctx.shadowColor = 'black';
  ctx.shadowOffsetX = 2;
  ctx.shadowOffsetY = 2;

  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';

  ctx.fillText( `Entities: ${ world.entities.length }`, 0, 1 );
  ctx.fillText( `  - Trails: ${ world.entities.filter( e => e.type === 'trail' ).length }`, 0, 7 );
}

function drawBar( ctx, bounds, value, fillStyle ) {

  value = Math.max( 0, Math.min( 1, value ) );

  ctx.fillStyle = fillStyle;
  ctx.fillRect( bounds[ 0 ], bounds[ 1 ], bounds[ 2 ] * value, bounds[ 3 ] );
  ctx.lineWidth = 0.5;
  ctx.strokeStyle = 'white';
  ctx.strokeRect( ...bounds );
}



// const keyInput = new KeyInput( /*() => { gameCanvas.update( 10 ); gameCanvas.redraw() }*/ );

// keyInput.Keys = {
const Keys = {
  PlayerUp: 'w',
  PlayerLeft: 'a',
  PlayerDown: 's',
  PlayerRight: 'd',
  PlayerJump: ' ',
  PlayerReload: 'r',
  ToggleUpdates: 'p',
  StepFrame: 'o',
};

document.addEventListener( 'keydown', e => {
  if ( e.key === Keys.PlayerJump )  player.isJumping = true;

  else if ( e.key === Keys.PlayerUp )    player.isMovingUp   = true;
  else if ( e.key === Keys.PlayerDown )  player.isMovingDown = true;

  else if ( e.key === Keys.PlayerLeft ) {
    if ( player.isMovingRight ) {
      player.isDigging = true;
    }
    else {
      player.isMovingLeft = true;
    }
  }

  else if ( e.key === Keys.PlayerRight ) {
    if ( player.isMovingLeft ) {
      player.isDigging = true;
    }
    else {
      player.isMovingRight = true;
    }
  }

  else if ( e.key === Keys.PlayerReload )   player.isReloading = true;

  else if ( e.key === Keys.ToggleUpdates )  gameCanvas.toggle();
  else if ( e.key === Keys.StepFrame ) {
    gameCanvas.update( 10 );
    gameCanvas.redraw();
  }

} );

document.addEventListener( 'keyup', e => {
  if ( e.key === Keys.PlayerJump )  player.isJumping = false;

  else if ( e.key === Keys.PlayerUp )    player.isMovingUp   = false;
  else if ( e.key === Keys.PlayerDown )  player.isMovingDown = false;

  else if ( e.key === Keys.PlayerLeft ) {
    player.isMovingLeft = false;

    if ( player.isDigging ) {
      player.isDigging = false;
      player.isMovingRight = true;
    }
  }
  else if ( e.key === Keys.PlayerRight ) {
    player.isMovingRight = false;

    if ( player.isDigging ) {
      player.isDigging = false;
      player.isMovingLeft = true;
    }
  }

  else if ( e.key === Keys.PlayerReload )   player.isReloading = false;
} );

// keyInput.Actions = {
//   PlayerUp:     x => player.isMovingUp = x,
//   PlayerLeft:   x => player.isMovingLeft = x,
//   PlayerDown:   x => player.isMovingDown = x,
//   PlayerRight:  x => player.isMovingRight = x,
//   PlayerJump:   x => player.isJumping = x,

//   ToggleUpdates: x => { if ( x ) gameCanvas.toggle() },
// };


document.addEventListener( 'pointerdown', e => {
  player.isShooting = e.buttons & 1;
  player.isShootingRope = e.buttons & 2;

  // if ( e.buttons === 2 ) {
  //   vec2.set( player.pos, gameCanvas.getX( e.x ), gameCanvas.getY( e.y ) );
  //   vec2.set( player.vel, 0, 0 );
  // }
} );

document.addEventListener( 'pointerup', e => {
  player.isShooting = e.buttons & 1;
  // isShootingRope should be cleared once rope is shot
} );

document.addEventListener( 'pointermove', e => {
  player.aimPos ??= [];
  vec2.set( player.aimPos, gameCanvas.getX( e.x ), gameCanvas.getY( e.y ) );
} );

gameCanvas.start();
