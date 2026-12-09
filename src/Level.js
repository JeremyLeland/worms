const Alpha = {
  Empty: 0,
  Dirt: 254,
  Rock: 255,
}

export class Level {
  #cols;
  #rows;
  #image;
  #ctx;
  #imageData;

  constructor( cols, rows ) {
    this.#cols = cols;
    this.#rows = rows;

    this.#image = new OffscreenCanvas( cols, rows );
    this.#ctx = this.#image.getContext( '2d', { willReadFrequently: true } );

    this.#imageData = this.#ctx.getImageData( 0, 0, cols, rows );
    const data = this.#imageData.data;

    data.forEach( ( _, index ) => {
      const offset = Math.floor( Math.random() * 10 );
      data[ 4 * index     ] = 200 + offset;
      data[ 4 * index + 1 ] = 100 + offset;
      data[ 4 * index + 2 ] =  20 + offset;
      data[ 4 * index + 3 ] = Alpha.Dirt;
    } );
  }

  getCols() { return this.#cols; }
  getRows() { return this.#rows; }

  drawToCanvas( drawFunc ) {
    this.#ctx.putImageData( this.#imageData, 0, 0 );

    drawFunc( this.#ctx );

    this.#imageData = this.#ctx.getImageData( 0, 0, this.#cols, this.#rows );
  }

  #getIndex( x, y ) {
    const col = Math.floor( x );
    const row = Math.floor( y );

    if ( 0 <= col && col < this.#cols && 0 <= row && row < this.#rows ) {
      return col + row * this.#cols;
    }
  }

  #getR( index ) { return this.#imageData.data[ 4 * index     ]; }
  #getG( index ) { return this.#imageData.data[ 4 * index + 1 ]; }
  #getB( index ) { return this.#imageData.data[ 4 * index + 2 ]; }
  #getA( index ) { return this.#imageData.data[ 4 * index + 3 ]; }

  #setA( index, a ) { this.#imageData.data[ 4 * index + 3 ] = a; }

  getTerrain( x, y ) {
    const index = this.#getIndex( x, y );

    if ( index ) {
      return this.#getA( index ) === Alpha.Empty ? Alpha.Empty : Alpha.Dirt;
    }
  }

  clearCircle( cx, cy, radius, newParticles, particleRatio = 1 ) {
    for ( let y = cy - radius; y < cy + radius; y ++ ) {
      for ( let x = cx - radius; x < cx + radius; x ++ ) {
        if ( Math.hypot( x - cx, y - cy ) < radius ) {
          const index = this.#getIndex( x, y );

          // Don't go out of bounds
          if ( index === null )
            continue;

          const a = this.#getA( index );

          // Only clear dirt
          if ( a === Alpha.Empty )
            continue;

          this.#setA( index, Alpha.Empty );

          // Create some particles if given a list to add them to
          if ( newParticles && Math.random() <= particleRatio ) {
            const r = this.#getR( index );
            const g = this.#getG( index );
            const b = this.#getB( index );

            newParticles.push( {
              pos: [ x, y ],
              color: `rgb( ${ r }, ${ g }, ${ b } )`,
            } );
          }
        }
      }
    }
  }


  draw( ctx ) {
    this.#ctx.putImageData( this.#imageData, 0, 0 );

    ctx.imageSmoothingEnabled = false;
    ctx.drawImage( this.#image, 0, 0 );
  }
}


// export function makeMaskTransparent( ctx, map, maskValue ) {
//   const imageData = ctx.getImageData( 0, 0, map.cols, map.rows );
//   const data = imageData.data;

//   // Leave image alone, just toggle transparency
//   map.data.forEach( ( value, index ) => {
//     data[ 4 * index + 3 ] = value === maskValue ? 0 : 255;
//   } );

//   ctx.putImageData( imageData, 0, 0 );
// }