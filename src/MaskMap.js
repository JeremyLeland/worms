export function create( cols, rows, defaultValue = 0 ) {
  return {
    cols: cols,
    rows: rows,
    data: Array( cols * rows ).fill( defaultValue ),
  }
}

export function getTerrain( map, x, y, debugCtx ) {
  const col = Math.floor( x );
  const row = Math.floor( y );

  if ( 0 <= col && col < map.cols && 0 <= row && row < map.rows ) {
    const mapIndex = col + row * map.cols;
    const val = map.data[ mapIndex ];

    if ( debugCtx ) {
      debugCtx.fillStyle = val ? '#f004' : '#0f04';
      debugCtx.fillRect( col, row, 1, 1 );
      debugCtx.strokeRect( col, row, 1, 1 );
    }

    return val;
  }
  else {
    return Infinity;
  }
}

export function setTerrain( map, x, y, value, newParticles, particleRatio = 1 ) {
  const col = Math.floor( x );
  const row = Math.floor( y );

  if ( 0 <= col && col < map.cols && 0 <= row && row < map.rows ) {
    const mapIndex = col + row * map.cols;

    if ( map.data[ mapIndex ] !== value && newParticles && Math.random() < particleRatio ) {
      newParticles.push( {
        pos: [ x, y ],
      } );
    }

    map.data[ mapIndex ] = value;
  }
}

export function setTerrainCircle( map, cx, cy, radius, value, newParticles, particleRatio ) {
  for ( let y = cy - radius; y < cy + radius; y ++ ) {
    for ( let x = cx - radius; x < cx + radius; x ++ ) {
      if ( Math.hypot( x - cx, y - cy ) < radius ) {
        setTerrain( map, x, y, value, newParticles, particleRatio );
      }
    }
  }
}

export function setTerrainRect( map, left, top, width, height, value, newParticles, particleRatio ) {
  for ( let y = top; y < top + height; y ++ ) {
    for ( let x = left; x < left + width; x ++ ) {
      setTerrain( map, x, y, value, newParticles, particleRatio );
    }
  }
}

export function makeMaskTransparent( ctx, map, maskValue ) {
  const imageData = ctx.getImageData( 0, 0, map.cols, map.rows );
  const data = imageData.data;

  // Leave image alone, just toggle transparency
  map.data.forEach( ( value, index ) => {
    data[ 4 * index + 3 ] = value === maskValue ? 0 : 255;
  } );

  ctx.putImageData( imageData, 0, 0 );
}