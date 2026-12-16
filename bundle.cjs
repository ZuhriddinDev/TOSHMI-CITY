const esbuild=require('esbuild')
esbuild.build({
 // Three r162 compares BC4 with the unrelated BPTC enum.
 plugins:[{name:'bc4',setup(build){
  build.onLoad({filter:/three\.module\.js$/},({path})=>({
   contents:require('fs').readFileSync(path,'utf8').replace('RGBA_BPTC_Format ) return extension.COMPRESSED_RED_RGTC1_EXT','RED_RGTC1_Format ) return extension.COMPRESSED_RED_RGTC1_EXT')
  }))
 }}],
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
