require('esbuild').buildSync({
 stdin:{contents:`import * as T from 'three';
 import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
 window.THREE=T;window.GLTFLoader=GLTFLoader;`,resolveDir:process.cwd()},
 bundle:true,minify:true,outfile:'three.js',target:'es2020'
})
