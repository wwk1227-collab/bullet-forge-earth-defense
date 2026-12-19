const fs=require('fs'),vm=require('vm');
const html=fs.readFileSync(__dirname+'/../play.html','utf8');
const scripts=Array.from(html.matchAll(/<script.*?>([\s\S]*?)<\/script>/g),m=>m[1]);
const THREE=require('../vendor/three-0.128.0.min.js');
let seed=123456; Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const blank=()=>{};
const ctx=new Proxy({createImageData:(w,h)=>({data:new Uint8Array(w*h*4)}),createLinearGradient:()=>ctx,createRadialGradient:()=>ctx,getImageData:(x,y,w,h)=>ctx.createImageData(w,h),measureText:()=>({width:1})},{get:(o,k)=>o[k]??blank});
const el=(value='1')=>new Proxy({value,style:{setProperty:blank},dataset:{},classList:{add:blank,remove:blank,toggle:blank,contains:()=>false},children:[],getContext:()=>ctx,getBoundingClientRect:()=>({width:480,height:820,left:0,top:0}),querySelectorAll:()=>[],querySelector:()=>el(),cloneNode:()=>el()},{get:(o,k)=>o[k]??blank});
const els={};for(const m of html.matchAll(/<[^>]*\bid="([^"]+)"[^>]*>/g))els[m[1]]=el(m[0].match(/ value="([^"]+)"/)?.[1]||'1');
const id=x=>els[x]??=el();const document={body:el(),documentElement:el(),createElement:()=>el(),getElementById:id,querySelector:k=>id(k.slice(1)),querySelectorAll:()=>[],addEventListener:blank};
THREE.WebGLRenderer=class{shadowMap={};domElement=el();setSize(){}setPixelRatio(){}render(){}getPixelRatio(){return 1}};
Object.assign(global,{ResizeObserver:class{observe(){}},document,window:global,THREE,innerWidth:480,innerHeight:820,devicePixelRatio:1,addEventListener:blank,requestAnimationFrame:blank,localStorage:{getItem:()=>null,setItem:blank},matchMedia:()=>({matches:false}),location:{search:''},getComputedStyle:()=>({getPropertyValue:()=>''})});
for(const [i,s] of scripts.entries()){new vm.Script(s);if(!i) continue;try{vm.runInThisContext(s,{filename:'game'+i})}catch(e){console.log(e.stack.split('\n').slice(0,6).join('\n'));process.exit(1)}}
vm.runInThisContext(fs.readFileSync(process.argv[2]||__dirname+'/test_weapon_cases.js','utf8'));

process.exit(0);
