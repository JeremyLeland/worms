import { GameCanvas } from '../../src/common/GameCanvas.js';
import * as Util from '../../src/common/Util.js';
import { vec2 } from '../../lib/gl-matrix.js';

import * as Collisions from '../../src/common/Collisions.js';

const width = 8;
const height = 6;

const circles = [
  { pos: [ 2, 2 ], radius: 1 },
  { pos: [ 4, 3 ], radius: 2 },
  { pos: [ 6, 3.5 ], radius: 1.5 },
  { pos: [ 1, 4 ], radius: 0.5 },
  { pos: [ 1.5, 4.5 ], radius: 0.6 },
];

const rayPos = [ 4, 3 ];
const rayDir = [ 2, -2 ];

const gameCanvas = new GameCanvas();
gameCanvas.setBounds( 0, 0, width, height );

gameCanvas.draw = ( ctx ) => {

  ctx.fillStyle = '#642';
  ctx.fillRect( 0, 0, width, height );


  // Circles
  ctx.fillStyle = 'black';
  circles.forEach( circle => Util.drawPoint( ctx, circle.pos, circle.radius ) );

  ctx.strokeStyle = 'gray';
  ctx.lineWidth = 0.03;
  circles.forEach( circle => {
    ctx.beginPath();
    ctx.arc( ...circle.pos, circle.radius, 0, Math.PI * 2 );
    ctx.stroke();
  } );

  // Ray
  ctx.strokeStyle = 'yellow';
  Util.drawLine( ctx, rayPos, vec2.add( [], rayPos, rayDir ) );
  ctx.fillStyle = 'white';
  Util.drawPoint( ctx, rayPos, 0.04 );

  let furthestTime = 0;

  circles.forEach( circle => {
    if ( vec2.sqrDist( rayPos, circle.pos ) < circle.radius ** 2 ) {
      const hitTime = timeToRayHitCircle( ...rayPos, ...rayDir, ...circle.pos, circle.radius );

      if ( furthestTime < hitTime ) {
        furthestTime = hitTime;
      }

      // console.log( hitTime );

      const hitPos = vec2.scaleAndAdd( [], rayPos, rayDir, hitTime );

      ctx.fillStyle = 'orange';
      Util.drawPoint( ctx, hitPos, 0.04 );
    }
  } );

  const furthestPos = vec2.scaleAndAdd( [], rayPos, rayDir, furthestTime );

  ctx.fillStyle = 'lime';
  Util.drawPoint( ctx, furthestPos, 0.04 );
}

function pointerInput( e ) {
  const mouseX = gameCanvas.getX( e.x );
  const mouseY = gameCanvas.getY( e.y );

  if ( e.buttons === 1 ) {
    vec2.set( rayPos, mouseX, mouseY );
  }

  vec2.subtract( rayDir, [ mouseX, mouseY ], rayPos );

  gameCanvas.redraw();
}

document.addEventListener( 'pointerdown', pointerInput );
document.addEventListener( 'pointermove', pointerInput );

function timeToRayHitCircle( x, y, dx, dy, cx, cy, r ) {
  const px = x - cx;
  const py = y - cy;
  const vx = dx;
  const vy = dy;

  const a = vx * vx + vy * vy;
  const b = 2 * ( px * vx + py * vy );
  const c = ( px * px + py * py ) - r * r;

  return solveQuadratic( a, b, c );
}



function solveQuadratic(A, B, C) {
  if (A === 0) {
    if (B === 0) {
      return C === 0 ? 0 : Infinity;
    }

    const t = -C / B;
    return t >= 0 ? t : Infinity;
  }

  const disc = B * B - 4 * A * C;

  if (disc < 0) {
    return Infinity;
  }

  const sqrtDisc = Math.sqrt(disc);

  // Numerically stable quadratic formula.
  const q = -0.5 * (B + Math.sign(B || 1) * sqrtDisc);

  const t0 = q / A;
  const t1 = q === 0 ? t0 : C / q;

  let closest = Infinity;

  if (t0 >= 0 && t0 < closest) closest = t0;
  if (t1 >= 0 && t1 < closest) closest = t1;

  return closest;
}
