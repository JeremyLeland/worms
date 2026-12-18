import * as MaskMap from '../src/MaskMap.js';
import * as Collisions from '../src/common/Collisions.js';
import * as Util from '../src/common/Util.js';

import { vec2 } from '../lib/gl-matrix.js';

export const Gravity = 0.0005;
export const PlayerMoveSpeed = 0.03;
export const PlayerJumpSpeed = 0.12;
export const PlayerRopeNudgeSpeed = 0.001;
export const PlayerRopeLengthSpeed = 0.075;
export const PlayerDigDistance = 2;
export const PlayerMaxHealth = 100;

export const UIPlayerBarHeight = 2;

export const MoveMaxSlope = 1;
export const GroundSnapDist = 1;

export const GunLength = 12;
export const GunHeight = 2;

export const GibSpeed = 0.15;
export const GibLifetime = 5000;

export const BloodLifetime = 5000;

export const BackgroundColor = '#321';

export const DirtColor = 'rgb(200, 100, 20)';
export const DirtLifetime = 5000;

const TrailLife = {
  'blood': 50,
  'bullet': 150,
  'dirt': 50,
  'grenade': 100,
};

export const DigDelay = 50;

export const RifleShots = 10;
export const RifleShootDelay = 150;
export const RifleReloadDelay = 2000;

export const CasingSpeed = 0.1;
export const CasingRotSpeed = 0.02;
export const CasingLifetime = 5000;

export const RopeSpeed = 0.4;
export const RopeSpringConstant = 0.0001;
export const RopeSpringDamping = 0.01;     // Critical Damping: 2 * sqrt( k * m ), trying 0.5 * critical damping
export const RopeSwingDamping = 0.001;

const Info = {
  'bullet': {
    speed: 0.5,
    recoil: 0.01,
    impactForce: 0.05,
    damage: 10,

    dieOnPlayerHit: true,
    dieOnWallHit: true,

    create: () => {
      return {
        type: 'bullet',
        pos: [ 0, 0 ],
        vel: [ 0, 0 ],
        radius: 1,
        health: 1,
        trailId: createUniqueID( 'bulletTrail' ),
        color: '#fff9',
        trailColor: '#fff5',
      };
    }
  },
  'grenade': {
    speed: 0.4,
    recoil: 0.01,

    dieOnPlayerHit: false,
    dieOnWallHit: false,

    explodeInfo: {
      radius: 20,
      time: 300,
      damage: 100,
    },
    create: () => {
      return {
        type: 'grenade',
        pos: [ 0, 0 ],
        vel: [ 0, 0 ],
        radius: 2,
        // health: 1,
        trailId: createUniqueID( 'grenadeTrail' ),
        color: 'olive',
        trailColor: 'yellow',
        trailRadius: 1,
        timeLeft: 1000,
      };
    }
  }
}

let entityIDCounter = 0;

function createUniqueID( str ) {
  return `str${ ++entityIDCounter }`;
}

export const Terrain = {
  Empty: 0,
  Dirt: 1,
  Rock: 2,
};


export function createPlayer( vals ) {
  const player = {
    type: 'player',
    // id: 'player1',
    pos: [ 0, 0 ],
    vel: [ 0, 0 ],
    // rope: {
    //   pos: [ 100, 0 ],
    //   length: 50,
    // },
    health: PlayerMaxHealth,
    radius: 8,
    color: 'gray',

    digDelay: 0,

    weapon: {
      type: 'rifle',
      shotsLeft: 10,
      delay: 0,
      isReloading: false,
    },

    lookAngle: 0,

    isDigging: false,
    isJumping: false,
    isMovingUp: false,
    isMovingLeft: false,
    isMovingDown: false,
    isMovingRight: false,
    isReloading: false,
    isShooting: false,
    isShootingRope: false,
  }

  Object.assign( player, vals );

  return player;
};

export function createBlood() {
  return {
    type: 'blood',
    pos: [ 0, 0 ],
    vel: [ 0, 0 ],
    radius: 0.2 + Math.random() * 0.55,
    color: `rgb(${ 150 + Math.random() * 100 }, 0, 0 )`,
    timeLeft: BloodLifetime,
    trailId: createUniqueID( 'bloodTrail' ),
  };
}

export function createDirt() {
  return {
    type: 'dirt',
    pos: [ 0, 0 ],
    vel: [ 0, 0 ],
    radius: 0.2 + Math.random() * 0.55,
    color: DirtColor,
    timeLeft: DirtLifetime,
    trailId: createUniqueID( 'dirtTrail' ),
  }
}

export function createExplosion() {
  return {
    type: 'explosion',
    pos: [ 0, 0 ],
    radius: 0,
    maxRadius: 50,
    timeLeft: 300,
  }
}

export function createGib( entity ) {
  return {
    type: 'gib',
    pos: [ 0, 0 ],
    vel: [ 0, 0 ],
    radius: 1 + Math.random() * entity.radius / 3,
    delay: 0,
    bloodLeft: 20,
    color: entity.color,
    timeLeft: GibLifetime,
  };
}


//
// Update
//

export function update( world, dt ) {
  const newEntities = [];

  world.entities.forEach( entity => {

    if ( entity.timeLeft > 0 ) {
      entity.timeLeft -= dt;
    }

    if ( entity.type === 'trail' ) {
      entity.parts.forEach( part => part.life -= dt );

      // Trim old particles (leave one negative life behind to figure out the tail)
      const firstNegative = entity.parts.findIndex( e => e.life < 0 );

      // ...unless it's the only one left, then the trail is done
      if ( firstNegative === 0 ) {
        // delete entity.parts;    // TODO: Delete entire entity if we move from array to map
        entity.health = 0;
      }
      else if ( firstNegative > 0 ) {
        entity.parts.splice( firstNegative + 1 );
      }

      return;
    }

    if ( entity.type === 'explosion' ) {
      const radiusLeft = entity.maxRadius - entity.radius;
      const dRadius = radiusLeft / entity.timeLeft;

      // Check against players to do damage (just check once)
      if ( entity.radius === 0 ) {
        world.entities.forEach( other => {
          // TODO: Move other items, not just players -- only damage players?
          if ( other.type === 'player' && other.health > 0 ) {
            const diff = vec2.subtract( [], other.pos, entity.pos );
            const distance = vec2.length( diff );

            const moveVec = vec2.normalize( [], diff );

            if ( distance < entity.maxRadius ) {
              const power = ( entity.maxRadius - distance ) / entity.maxRadius;
              const damage = 100 * power;

              vec2.scaleAndAdd( other.vel, other.vel, moveVec, power );

              other.health -= damage;

              const hitPos = vec2.scaleAndAdd( [], entity.pos, moveVec, distance - other.radius );
              const hitAngle = Math.atan2( hitPos[ 1 ] - other.pos[ 1 ], hitPos[ 0 ] - other.pos[ 0 ] );
              const hitSpeed = dRadius;

              // console.log( hitPos, hitAngle, hitSpeed );

              newEntities.push( ...getParticlesFromHit( other, hitPos, hitAngle, hitSpeed, damage ) );
            }
          }
        } );

        // TODO: Can't decide if I like this better all in one frame or with the shockwave below...
        const dirtParticles = [];
        MaskMap.setTerrainCircle( world.map, entity.pos[ 0 ], entity.pos[ 1 ], entity.maxRadius, Terrain.Empty, dirtParticles, 0.1 );

        dirtParticles.forEach( part => {
          const dirt = Object.assign( createDirt(), part );

          const diff = vec2.subtract( [], part.pos, entity.pos );
          vec2.normalize( diff, diff );

          dirt.vel = vec2.scale( [], diff, 0.3 );
          newEntities.push( dirt );
        } );
      }

      /*
      const dirtParticles = [];
      MaskMap.setTerrainCircle( world.map, entity.pos[ 0 ], entity.pos[ 1 ], entity.radius, Terrain.Empty, dirtParticles, 0.1 );

      dirtParticles.forEach( part => {
        const dirt = Object.assign( createDirt(), part );

        const diff = vec2.subtract( [], part.pos, entity.pos );
        vec2.normalize( diff, diff );

        dirt.vel = vec2.scale( [], diff, 0.3 );
        newEntities.push( dirt );
      } );
      */

      entity.radius += dRadius * dt;
      entity.timeLeft -= dt;

      return;
    }

    //
    // Forces
    //
    const forces = vec2.fromValues( 0, Gravity );


    // Rope forces
    if ( entity.rope ) {

      //
      // Swing left or right
      //

      if ( entity.isMovingLeft ) {
        entity.vel[ 0 ] -= PlayerRopeNudgeSpeed;
      }
      else if ( entity.isMovingRight ) {
        entity.vel[ 0 ] += PlayerRopeNudgeSpeed;
      }

      //
      // Change rope length
      //
      let ropeSpeed = 0;

      // TODO: Use tanh here to deal with cases where we are close to min/max length?
      if ( entity.isMovingUp && entity.rope.length > 10 ) {
        ropeSpeed = -PlayerRopeLengthSpeed;
      }
      else if ( entity.isMovingDown && entity.rope.length < 200 ) {
        ropeSpeed = PlayerRopeLengthSpeed;
      }

      entity.rope.length += ropeSpeed * dt;

      //
      // Apply rope forces
      //

      const ropeVec = vec2.subtract( [], entity.pos, entity.rope.pos );
      const ropeDist = vec2.length( ropeVec );

      if ( ropeDist > 0 ) {
        const ropeDir = vec2.scale( [], ropeVec, 1 / ropeDist );  // cheaper than normalize?

        const velocityAlongRope = vec2.dot( entity.vel, ropeDir );
        const radialError = velocityAlongRope - ropeSpeed;

        if ( ropeDist > entity.rope.length ) {
          // Damped spring: F = -kx - cv
          const displacement = Math.max( 0, ropeDist - entity.rope.length );
          const springForce = -RopeSpringConstant * displacement - RopeSpringDamping * radialError;

          vec2.scaleAndAdd( forces, forces, ropeDir, springForce );
        }

        const radialVelocity = vec2.scale( [], ropeDir, velocityAlongRope );    // TODO: or radialError?
        const tangentialVelocity = vec2.subtract( [], entity.vel, radialVelocity );

        vec2.scaleAndAdd( forces, forces, tangentialVelocity, -RopeSwingDamping );
      }
    }

    // TODO: Need to figure out how to stop moving in the air without messing up other movement
    // if ( entity.type === 'player' && entity.rope === undefined ) {
    //   if ( entity.isMovingLeft ) {
    //     entity.vel[ 0 ] = -PlayerMoveSpeed;
    //   }
    //   else if ( entity.isMovingRight ) {
    //     entity.vel[ 0 ] = PlayerMoveSpeed;
    //   }
    //   else {
    //     entity.vel[ 0 ] = 0;
    //   }
    // }


    vec2.scaleAndAdd( entity.vel, entity.vel, forces, dt );


    //
    // Movement
    //
    const info = Info[ entity.type ];

    let timeLeft = dt;

    for ( let step = 0; step < 2; step ++ ) {

      let mapHit = getMapHit( world.map, entity, timeLeft );

      // TODO: Differentiate between damaging player and dying on player hit?
      // (e.g. projectile that pierces player to hit others)
      if ( info?.dieOnPlayerHit ) {
        let entityHit = getEntityHit( world.entities, entity, timeLeft );

        if ( entityHit.time < timeLeft && entityHit.time < mapHit.time ) {

          const other = entityHit.entity;

          vec2.scaleAndAdd( entity.pos, entity.pos, entity.vel, entityHit.time );
          vec2.scaleAndAdd( other.vel, other.vel, entity.vel, info.impactForce );

          entity.health = 0;

          other.health -= info.damage;

          const hitAngle = Math.atan2( entity.pos[ 1 ] - other.pos[ 1 ], entity.pos[ 0 ] - other.pos[ 0 ] );
          const hitSpeed = vec2.length( entity.vel );

          newEntities.push( ...getParticlesFromHit( other, entity.pos, hitAngle, hitSpeed, info.damage ) );

          break;
        }
      }

      if ( mapHit.time < timeLeft ) {
        vec2.scaleAndAdd( entity.pos, entity.pos, entity.vel, mapHit.time );
        timeLeft -= mapHit.time;

        if ( Info[ entity.type ]?.dieOnWallHit ) {
          entity.health = 0;

          const dirtParticles = [];
          MaskMap.setTerrainCircle( world.map, entity.pos[ 0 ], entity.pos[ 1 ], entity.radius * 4, Terrain.Empty, dirtParticles, 0.2 );

          dirtParticles.forEach( part => {
            const dirt = Object.assign( createDirt(), part );
            dirt.vel = vec2.scaleAndAdd( [], [ 0.1 * ( Math.random() - 0.5 ), 0.1 * ( Math.random() - 0.5 ) ], entity.vel, -0.2 );
            newEntities.push( dirt );
          } );

          break;
        }

        const groundNormal = vec2.sub( [], entity.pos, mapHit.pos );
        vec2.normalize( groundNormal, groundNormal );

        const normalVelocity = vec2.dot( entity.vel, groundNormal );

        if ( normalVelocity < 0 ) {
          vec2.scaleAndAdd( entity.pos, mapHit.pos, groundNormal, entity.radius );
          vec2.scaleAndAdd( entity.vel, entity.vel, groundNormal, -normalVelocity );
        }

        //
        // Players can walk on ground instead of roll
        //
        if ( entity.type === 'player' ) {
          const slope = Math.atan2( groundNormal[ 0 ], -groundNormal[ 1 ] );

          if ( Math.abs( slope ) < MoveMaxSlope ) {
            const moveDir = entity.isMovingLeft ? -1 : entity.isMovingRight ? 1 : 0;

            const moveVec = [ -moveDir * groundNormal[ 1 ], moveDir * groundNormal[ 0 ] ];
            vec2.scale( entity.vel, moveVec, PlayerMoveSpeed );

            // Just go ahead and walk, then back us out of the ground
            // Feels inelegant, but seems to work for now
            vec2.scaleAndAdd( entity.pos, entity.pos, entity.vel, timeLeft );
            timeLeft = 0;

            const touch = getTouch( world.map, entity, GroundSnapDist );

            if ( touch.pos ) {
              // Snap to ground
              const groundNormal = vec2.sub( [], entity.pos, touch.pos );
              vec2.normalize( groundNormal, groundNormal );

              const normalVelocity = vec2.dot( entity.vel, groundNormal );

              if ( normalVelocity < 0 ) {
                vec2.scaleAndAdd( entity.pos, touch.pos, groundNormal, entity.radius );
                vec2.scaleAndAdd( entity.vel, entity.vel, groundNormal, -normalVelocity );
              }
            }


            if ( entity.isJumping ) {
              entity.vel[ 1 ] = -PlayerJumpSpeed;
            }
          }
        }

        //
        // Collision response for other entities
        //
        if ( entity.type === 'casing' ) {
          entity.rotVel = 0;
        }
        else if ( entity.type === 'rope' ) {
          entity.health = 0;

          const parent = world.entities.find( e => e.id === entity.parentId );
          if ( parent ) {
            parent.rope = {
              pos: entity.pos,
              length: vec2.distance( parent.pos, entity.pos ),
            };
          }
        }
      }
      else {
        vec2.scaleAndAdd( entity.pos, entity.pos, entity.vel, timeLeft );

        break;  // did it all in one go, don't need another step
      }
    }

    if ( entity.rotVel ) {
      entity.rot += entity.rotVel * dt;
    }

    if ( entity.trailId ) {
      let trail = world.entities.find( e => e.id === entity.trailId );

      if ( !trail ) {
        trail = {
          type: 'trail',
          id: entity.trailId,
          parts: [],
          color: entity.trailColor ?? entity.color,
          radius: entity.trailRadius ?? entity.radius,
          life: TrailLife[ entity.type ],
          health: 1,
        };

        newEntities.push( trail );
      }

      // TODO: Only add to trail if actively moving (or just remove us if we stop moving? maybe that's better)
      // Need friction to actually slow things down before I check this
      // if ( vec2.length( entity.vel ) > 0.01 ) {
      trail.parts.unshift(
        {
          pos: vec2.clone( entity.pos ),
          vel: vec2.clone( entity.vel ),  // TODO: should this be angle instead of vel? do we actually need the vel?
          life: trail.life,
        }
      );
      // }
    }

    if ( entity.delay > 0 ) {
      entity.delay -= dt;
    }

    if ( entity.type === 'gib' ) {
      if ( entity.delay <= 0 && entity.bloodLeft > 0 ) {
        newEntities.push(
          Object.assign(
            createBlood(),
            {
              pos: [ ...entity.pos ],
              vel: vec2.scaleAndAdd( [], [ 0.05 * ( Math.random() - 0.5 ), 0.05 * (Math.random() - 0.5 ) ], entity.vel, 0.5 ),//[ 0, 0 ],
            }
          ),
        );

        entity.delay += 50;
        entity.bloodLeft --;
      }
    }

    if ( entity.weapon ) {
      if ( !entity.weapon.isReloading ) {
        const weaponNeedsReload = entity.weapon.shotsLeft <= 0;
        const playerRequestsReload = entity.isReloading && entity.weapon.shotsLeft < RifleShots;

        if ( weaponNeedsReload || playerRequestsReload ) {
          entity.weapon.delay += RifleReloadDelay;
          entity.weapon.isReloading = true;
        }
      }

      if ( entity.weapon.delay > 0 ) {
        entity.weapon.delay -= dt;

        if ( entity.weapon.delay <= 0 && entity.weapon.isReloading ) {
          entity.weapon.shotsLeft = RifleShots;
          entity.weapon.isReloading = false;
        }
      }
    }

    if ( entity.aimPos ) {
      entity.lookAngle = Math.atan2( entity.aimPos[ 1 ] - entity.pos[ 1 ], entity.aimPos[ 0 ] - entity.pos[ 0 ] );
    }

    if ( entity.type === 'rope' ) {
      const parent = world.entities.find( e => e.id === entity.parentId );
      if ( parent ) {
        vec2.copy( entity.parentPos, parent.pos );
      }
    }

    //
    // Other actions
    //
    const lookVec = [ Math.cos( entity.lookAngle ), Math.sin( entity.lookAngle ) ];

    if ( entity.isShooting && entity.weapon.delay <= 0 ) {
      // Bullet first...
      const projectileInfo = Info[ 'grenade' ];

      const projectile = Object.assign(
        projectileInfo.create(),
        {
          pos: vec2.scaleAndAdd( [], entity.pos, lookVec, entity.radius ),
          vel: vec2.scaleAndAdd( [], entity.vel, lookVec, projectileInfo.speed ),
        }
      );

      newEntities.push( projectile );

      // ...then recoil...
      vec2.scaleAndAdd( entity.vel, entity.vel, lookVec, -projectileInfo.recoil );

      // ...then casing (so it includes recoil)
      const isFacingLeft = entity.lookAngle < -Math.PI / 2 || Math.PI / 2 < entity.lookAngle;

      const casingAngle = entity.lookAngle + 2 * ( isFacingLeft ? 1 : -1 );
      const casingVec = [ Math.cos( casingAngle ), Math.sin( casingAngle ) ];

      newEntities.push( {
        type: 'casing',
        pos: vec2.clone( entity.pos ),
        vel: vec2.scaleAndAdd( [], entity.vel, casingVec, ( 0.75 + 0.5 * Math.random() ) * CasingSpeed ),
        rot: entity.lookAngle + ( -0.5 + Math.random() ) * 1,
        rotVel: ( isFacingLeft ? 1 : -1 ) * ( 0.75 + 0.5 * Math.random() ) * CasingRotSpeed,
        radius: 1,
        timeLeft: CasingLifetime,
      } );

      entity.weapon.shotsLeft --;
      if ( entity.weapon.shotsLeft > 0 ) {
        entity.weapon.delay += RifleShootDelay;
      }
      // Try handling this above
      // else {
      //   entity.weapon.delay += RifleReloadDelay;
      //   entity.weapon.isReloading = true;
      // }
    }

    if ( entity.isShootingRope ) {
      delete entity.rope;

      newEntities.push( {
        type: 'rope',
        pos: vec2.scaleAndAdd( [], entity.pos, lookVec, entity.radius ),
        vel: vec2.scale( [], lookVec, RopeSpeed ),
        rot: 0,
        rotVel: 0.001,
        radius: 1,
        health: 1,
        parentId: entity.id,
        parentPos: vec2.clone( entity.pos ),
      } );

      entity.isShootingRope = false;  // one rope per right-click
    }

    // Jumping cancels rope
    if ( entity.isJumping && entity.rope ) {
      delete entity.rope;
    }

    //
    // Digging
    //
    if ( entity.digDelay > 0 ) {
      entity.digDelay -= dt;
    }

    if ( entity.isDigging && entity.digDelay <= 0 ) {
      const digPos = vec2.scaleAndAdd( [], entity.pos, lookVec, PlayerDigDistance );

      const dirtParticles = [];
      MaskMap.setTerrainCircle( world.map, digPos[ 0 ], digPos[ 1 ], entity.radius * 1.1, Terrain.Empty, dirtParticles, 0.1 );

      dirtParticles.forEach( part => {
        const dirt = Object.assign( createDirt(), part );
        newEntities.push( dirt );
      } );

      entity.digDelay += DigDelay;
    }
  } );

  // Remove dead entities (adding other entities as needed)
  world.entities.forEach( entity => {
    if ( entity.health <= 0 || entity.timeLeft <= 0 ) {

      // Explode bullets
      const explodeInfo = Info[ entity.type ]?.explodeInfo;

      if ( explodeInfo ) {
        newEntities.push(
          Object.assign(
            createExplosion(),
            {
              pos: vec2.clone( entity.pos ),
              maxRadius: explodeInfo.radius,
              timeLeft: explodeInfo.time,
            }
          )
        );

        // TODO: Shrapnel?
      }

      // Destroy dead players (spread gibs)
      if ( entity.type === 'player' ) {
        for ( let i = 0; i < 50; i ++ ) {
          const angle = Math.random() * Math.PI * 2;
          const offset = 0.5 + 0.5 * Math.random();

          const vec = [ Math.cos( angle ), Math.sin( angle ) ];

          newEntities.push(
            Object.assign(
              createBlood(),
              {
                vel: vec2.scaleAndAdd( [], entity.vel, vec, offset * GibSpeed ),
                pos: vec2.scaleAndAdd( [], entity.pos, vec, offset * entity.radius ),
              }
            )
          );
        }

        for ( let i = 0; i < 6; i ++ ) {
          const angle = Math.random() * Math.PI * 2;
          const offset = 0.5 + 0.5 * Math.random();

          const vec = [ Math.cos( angle ), Math.sin( angle ) ];

          newEntities.push(
            Object.assign(
              createGib( entity ),
              {
                vel: vec2.scaleAndAdd( [], entity.vel, vec, offset * GibSpeed ),
                pos: vec2.scaleAndAdd( [], entity.pos, vec, offset * entity.radius ),
              }
            )
          );
        }
      }
    }
  } );

  // Remove expired entities
  world.entities = world.entities.filter( e => e.health > 0 || e.timeLeft > 0 );

  // Add new entities
  world.entities.push( ...newEntities );
}

export function getTouch( map, entity, touchDist, debugCtx ) {
  const closest = {
    dist: touchDist,
  };

  const minX = entity.pos[ 0 ] - entity.radius;
  const minY = entity.pos[ 1 ] - entity.radius;
  const maxX = entity.pos[ 0 ] + entity.radius;
  const maxY = entity.pos[ 1 ] + entity.radius;

  const testLeft = Math.floor( minX - touchDist );
  const testTop  = Math.floor( minY - touchDist );
  const testRight = Math.floor( maxX + touchDist );
  const testBottom = Math.floor( maxY + touchDist );

  for ( let testRow = testTop; testRow <= testBottom; testRow ++ ) {
    for ( let testCol = testLeft; testCol <= testRight; testCol ++ ) {

      if ( MaskMap.getTerrain( map, testCol, testRow ) ) {

        // TODO: Make this a constant array of lines with offsets, and add testCol/testRow in below?
        const lines = [
          [ testCol, testRow + 1, testCol, testRow ],         // left
          [ testCol, testRow, testCol + 1, testRow ],         // top
          [ testCol + 1, testRow, testCol + 1, testRow + 1 ], // right
          [ testCol + 1, testRow + 1, testCol, testRow + 1 ], // bottom
        ];

        lines.forEach( line => {

          const [ x, y ] = entity.pos;
          const [ x1, y1, x2, y2 ] = line;

          const px = x2 - x1;
          const py = y2 - y1;
          const D = ( px * px ) + ( py * py );

          const t = D === 0 ? 0 : Math.max( 0, Math.min( 1, ( ( x - x1 ) * px + ( y - y1 ) * py ) / D ) );

          const closestX = x1 + t * px;
          const closestY = y1 + t * py;

          const dist = Math.hypot( x - closestX, y - closestY ) - entity.radius;

          if ( dist < closest.dist ) {
            closest.dist = dist;
            closest.pos = [ closestX, closestY ];
          }
        } );
      }
    }
  }

  return closest;
}

export function getMapHit( map, entity, dt, debugCtx ) {
  // console.log( ' getHit' );

  let bestHit = {
    time: Infinity,
  };

  const goalPos = vec2.scaleAndAdd( [], entity.pos, entity.vel, dt );

  // Show which grids we need to check
  const testLeft   = Math.floor( Math.min( entity.pos[ 0 ], goalPos[ 0 ] ) - entity.radius );
  const testTop    = Math.floor( Math.min( entity.pos[ 1 ], goalPos[ 1 ] ) - entity.radius );
  const testRight  = Math.floor( Math.max( entity.pos[ 0 ], goalPos[ 0 ] ) + entity.radius );
  const testBottom = Math.floor( Math.max( entity.pos[ 1 ], goalPos[ 1 ] ) + entity.radius );

  // TODO: Would it ever make sense to throw out values that are outside of blue move line?
  //       Most moves are probably small enough that it wouldn't matter much
  //       Could potentially make a difference if bullets are moving fast
  //       Either way, curious if there's a quick way to throw these out based on distance from line
  //        - and how that compares to cost of checking

  // TODO: Would it make sense to test these in movement order so we bail early if we hit something?
  //        - Is it more expensive than testing all of them?

  for ( let testRow = testTop; testRow <= testBottom; testRow ++ ) {
    for ( let testCol = testLeft; testCol <= testRight; testCol ++ ) {

      if ( MaskMap.getTerrain( map, testCol, testRow ) === 0 ) {
        if ( debugCtx ) {
          debugCtx.fillStyle = '#0f04';
          debugCtx.fillRect( testCol, testRow, 1, 1 );
        }
      }
      else {
        if ( debugCtx ) {
          debugCtx.fillStyle = '#f004';
          debugCtx.fillRect( testCol, testRow, 1, 1 );
        }

        // Test walls
        const [ x, y ] = entity.pos;
        const [ dx, dy ] = entity.vel;
        const r = entity.radius;

        // TODO: Make this a constant array of lines with offsets, and add testCol/testRow in below?
        const lines = [
          [ testCol, testRow + 1, testCol, testRow ],         // left
          [ testCol, testRow, testCol + 1, testRow ],         // top
          [ testCol + 1, testRow, testCol + 1, testRow + 1 ], // right
          [ testCol + 1, testRow + 1, testCol, testRow + 1 ], // bottom
        ];

        lines.forEach( line => {
          const hit = Collisions.timeToCircleHitLine( x, y, dx, dy, r, ...line );

          // if ( hitTime < Infinity ) {
          //   console.log( '  hitTime for ', line, ' is ', hitTime );
          // }

          // Make sure hitTime is within our update window, helps avoid other weirdness
          if ( hit.time < bestHit.time && hit.time < dt ) {
            bestHit = hit;
            bestHit.line = line;
          }

          if ( debugCtx ) {
            if ( hit.time < Infinity ) {
              const val = ( 1 - hit.time ) * 255;

              debugCtx.strokeStyle = `rgb( 128, ${ val }, 255 )`;
              debugCtx.lineWidth = 0.1;
              Util.drawLine2( debugCtx, line, true );
            }
          }
        } );
      }
    }
  }

  // console.log( ' bestHit = ', bestHit.line );

  return bestHit;
}

function getEntityHit( entities, entity ) {
  let bestHit = {
    time: Infinity,
    entity: null,
  }

  // TODO: Generalize which types of entities can hit which other entities?

  if ( entity.type === 'bullet' ) {
    entities.forEach( other => {
      if ( other.type === 'player' && other.health > 0 ) {
        const hitTime = Collisions.timeToCircleHitCircle(
          ...entity.pos, ...entity.vel, entity.radius,
          ...other.pos, ...other.vel, other.radius,
        );

        if ( 0 < hitTime && hitTime < bestHit.time ) {
          bestHit.time = hitTime;
          bestHit.entity = other;
        }
      }
    } );
  }

  return bestHit;
}

// TODO: Something less hacky than passing in "dirt" as entity

function getParticlesFromHit( entity, hitPos, hitAngle, hitSpeed, damage ) {
  const newEntities = [];

  // Destroy bullet (spray blood)
  // const hitAngle = Math.atan2( entity.pos[ 1 ] - other.pos[ 1 ], entity.pos[ 0 ] - other.pos[ 0 ] );
  // const hitSpeed = vec2.length( entity.vel );

  for ( let i = 0; i < damage; i ++ ) {
    const angle = hitAngle + ( Math.random() - 0.5 ) * ( 1 + damage / 50 ); // more spread with more damage
    const speed = hitSpeed * ( 0.7 + Math.random() * 0.3 ) * 0.2;

    const vec = [ Math.cos( angle ), Math.sin( angle ) ];

    newEntities.push(
      Object.assign(
        entity === 'dirt' ? createDirt() : createBlood(),
        {
          pos: [ ...hitPos ],
          vel: vec2.scale( [], vec, ( 0.7 + 0.3 * Math.random() ) * speed ),
        }
      )
    );
  }

  return newEntities;
}

//
// Draw
//

export function drawEntities( ctx, entities ) {
  entities.forEach( entity => {
    drawEntity( ctx, entity );
  } );
}

export function drawEntity( ctx, entity ) {
  if ( entity.type === 'player' ) {
    if ( entity.rope ) {
      drawRope( ctx, entity.pos, entity.rope.pos );
    }

    ctx.save(); {
      ctx.translate( ...entity.pos );

      const healthBar = [ -entity.radius, -1 - entity.radius - UIPlayerBarHeight * 2, entity.radius * 2, UIPlayerBarHeight ];
      const weaponBar = [ -entity.radius, -1 - entity.radius - UIPlayerBarHeight, entity.radius * 2, UIPlayerBarHeight ];

      const healthValue = entity.health / PlayerMaxHealth;

      const hue = Math.max( 0, healthValue * 140 - 20 );
      const healthColor = `hsl( ${ hue }, 100%, 50% )`;

      drawBar( ctx, healthBar, healthValue, healthColor );

      const weaponValue = entity.weapon.isReloading ?
        1 - ( entity.weapon.delay / RifleReloadDelay ) : entity.weapon.shotsLeft / RifleShots;

      drawBar( ctx, weaponBar, weaponValue, 'teal' );

      ctx.fillStyle = entity.color;
      ctx.beginPath();
      ctx.arc( 0, 0, entity.radius, 0, Math.PI * 2 );
      ctx.fill();

      // ctx.save(); {
        // ctx.rotate( entity.lookAngle );

        const isFacingLeft = Math.PI / 2 < Math.abs( entity.lookAngle );

        if ( isFacingLeft ) {
          ctx.scale( -1, 1 );
          ctx.rotate( Math.PI - entity.lookAngle );
        }
        else {
          ctx.rotate( entity.lookAngle );
        }

        ctx.fillStyle = 'lightgray';
        ctx.fillRect( 0, -GunHeight / 2, GunLength, GunHeight );

        ctx.fillStyle = 'white';
        ctx.beginPath();
        ctx.arc( 3, -4, 2, 0, Math.PI * 2 );
        ctx.fill();

        ctx.fillStyle = 'black';
        ctx.beginPath();
        ctx.arc( 3.6, -3.9, 1.3, 0, Math.PI * 2 );
        ctx.fill();

      // }
      // ctx.restore();
    }
    ctx.restore();
  }
  else if ( entity.type === 'casing' ) {
    ctx.save(); {
      ctx.translate( ...entity.pos );
      ctx.rotate( entity.rot );
      ctx.scale( entity.radius, entity.radius );

      ctx.fillStyle = 'tan';
      ctx.fillRect( -1, -0.5, 2, 1 );
    }
    ctx.restore();
  }
  else if ( entity.type === 'blood' ) {
    ctx.save(); {
      ctx.translate( ...entity.pos );
      ctx.rotate( entity.rot );
      ctx.scale( entity.radius, entity.radius );

      ctx.fillStyle = entity.color;
      ctx.beginPath();
      ctx.arc( 0, 0, 1, 0, Math.PI * 2 );
      ctx.fill();
    }
    ctx.restore();
  }
  else if ( entity.type === 'dirt' ) {
    ctx.save(); {
      ctx.translate( ...entity.pos );
      ctx.rotate( entity.rot );
      ctx.scale( entity.radius, entity.radius );

      ctx.fillStyle = entity.color;
      ctx.beginPath();
      ctx.arc( 0, 0, 1, 0, Math.PI * 2 );
      ctx.fill();
    }
    ctx.restore();
  }
  else if ( entity.type === 'gib' ) {
    ctx.save(); {
      ctx.translate( ...entity.pos );
      ctx.rotate( entity.rot );
      ctx.scale( entity.radius, entity.radius );

      ctx.fillStyle = entity.color;
      ctx.beginPath();
      ctx.arc( 0, 0, 1, 0, Math.PI * 2 );
      ctx.fill();
    }
    ctx.restore();
  }
  else if ( entity.type === 'explosion' ) {
    ctx.save(); {
      ctx.translate( ...entity.pos );
      ctx.rotate( entity.rot );
      ctx.scale( entity.radius, entity.radius );

      const grad = ctx.createRadialGradient( 0, 0, 0, 0, 0, 1 );
      grad.addColorStop( 0, '#0000' );
      grad.addColorStop( 0.8, '#0000' );
      grad.addColorStop( 1, '#fa05' );

      ctx.fillStyle = grad;   // TODO: gradient? or don't draw at all and just use this for debugging?
      ctx.beginPath();
      ctx.arc( 0, 0, 1, 0, Math.PI * 2 );
      ctx.fill();
    }
    ctx.restore();
  }
  else if ( entity.type === 'rope' ) {
    drawRope( ctx, entity.parentPos, entity.pos );
  }
  else if ( entity.type === 'trail' ) {
    ctx.fillStyle = entity.color;
    drawTrail( ctx, entity.parts, entity.radius, entity.life );
  }

  // Placeholder: draw circles for now
  else {
    ctx.fillStyle = entity.color;
    Util.drawPoint( ctx, entity.pos, entity.radius );
  }
}

function drawBar( ctx, bounds, value, fillStyle ) {
  value = Math.max( 0, Math.min( 1, value ) );

  ctx.fillStyle = fillStyle;
  ctx.fillRect( bounds[ 0 ], bounds[ 1 ], bounds[ 2 ] * value, bounds[ 3 ] );
  ctx.lineWidth = 0.25;
  ctx.strokeStyle = 'white';
  ctx.strokeRect( ...bounds );
}

function drawRope( ctx, from, to ) {
  ctx.fillStyle = ctx.strokeStyle = 'yellow';
  Util.drawPoint( ctx, to, 1 );

  ctx.lineWidth = 0.4;
  Util.drawLine( ctx, from, to );
  // Util.drawLinePixel( ctx, from, to );
}

function drawTrail( ctx, parts, startRadius, startLife ) {
  // NOTE: store rightPoints in reverse (so we can draw them in order when completing second half of path)
    const leftPoints = [];
    const rightPoints = [];

    for ( let i = 0; i < parts.length; i ++ ) {
      const part = parts[ i ];

      const normal = [ -part.vel[ 1 ], part.vel[ 0 ] ];
      vec2.normalize( normal, normal );

      const radius = startRadius * part.life / startLife;

      const left  = vec2.scaleAndAdd( [], part.pos, normal, -radius );
      const right = vec2.scaleAndAdd( [], part.pos, normal, radius );

      if ( part.life < 0 ) {
        if ( parts.length > 1 ) {

          // NOTE: Right points are stored in reverse, so use first instead of last
          const end = Collisions.getLineIntersection( ...left, ...leftPoints.at( -1 ), ...rightPoints.at( 0 ), ...right );

          if ( end ) {
            leftPoints.push( end );
          }
        }
      }
      else {
        leftPoints.push( left );
        rightPoints.unshift( right );
      }
    }

    ctx.beginPath();
    leftPoints.forEach( p => ctx.lineTo( ...p ) );
    rightPoints.forEach( p => ctx.lineTo( ...p ) );
    ctx.fill();
}
