const esbuild=require('esbuild')
esbuild.buildSync({
 stdin:{contents:`import * as T from 'three';
 import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
 window.THREE=T;window.GLTFLoader=GLTFLoader;`,resolveDir:process.cwd()},
 bundle:true,minify:true,outfile:'three.js',target:'es2020'
})
esbuild.buildSync({
 stdin:{contents:`import {EntityManager,Vehicle,Vector3,Path,FollowPathBehavior,SeparationBehavior,WanderBehavior} from 'yuka';
 window.YUKA={EntityManager,Vehicle,Vector3,Path,FollowPathBehavior,SeparationBehavior,WanderBehavior};`,resolveDir:process.cwd()},
 bundle:true,minify:true,outfile:'yuka.js',target:'es2020'
})
