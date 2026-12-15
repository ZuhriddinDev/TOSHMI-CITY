// Build static geometry without a browser or a GPU.
const fs=require('fs'),vm=require('vm')
const read=name=>fs.readFileSync(name,'utf8')
const game=read('game.js')
const geometry=game.slice(game.indexOf('let seed='),game.indexOf('function sign('))+
 'function sign(){return new T.Object3D()}\n'+game.slice(game.indexOf('const white='),game.indexOf('const wind='))
const THREE=require('three')
const ctx={T:{...THREE,TextureLoader:class {load(){return new THREE.Texture()}}},scene:new THREE.Scene(),sky:{material:{}},emblemURL:''}
const state=vm.runInNewContext(read('world.js')+'\n'+geometry+'\nbatches',ctx,{timeout:5000})
console.log(state.map(a=>a.length))
fs.writeFileSync('model.json',JSON.stringify(state))
