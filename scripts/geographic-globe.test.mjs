import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
const source=readFileSync(new URL('../src/scripts/geographic-globe.ts',import.meta.url),'utf8');
const responsiveAssets=JSON.parse(readFileSync(new URL('../src/data/responsive-assets.json',import.meta.url),'utf8'));
const code=ts.transpileModule(source.replace("import { globe as globeAssets } from '../data/responsive-assets.json';",''),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText.replace("import('three')",'Promise.resolve(THREE)').replace(/export \{\};?/,'');
function fixture(reduced=false,failTexture=false,mode="horizon",width=900){
 let Klass,observer,renderer,loads=0;const requested=[],textures=[];
 class Events {listeners={};dispatchEvent(event){this.fire(event.type,event);return true;}addEventListener(n,fn){this.listeners[n]=fn;}fire(n,e={}){this.listeners[n]?.(e);}}
 const button=new Events();button.hidden=true;button.setAttribute=()=>{};
 const canvas=new Events();canvas.getBoundingClientRect=()=>({width,height:300});
 const doc=new Events();doc.hidden=false;
 const media=new Events();media.matches=reduced;
 class Base extends Events {dataset={texture:'/earth.webp',speed:'.012',mode};attrs=new Set();querySelector(s){return s==='canvas'?canvas:button;}setAttribute(n){this.attrs.add(n);}removeAttribute(n){this.attrs.delete(n);}hasAttribute(n){return this.attrs.has(n);}}
 class Group {rotation={x:0};add() {}}
 class Mesh {rotation={y:0};constructor(g,m){this.geometry=g;this.material=m;}}
 class Disposable {dispose(){this.disposed=true;}}
 class Renderer extends Disposable {constructor(){super();renderer=this;}setPixelRatio(){}setSize(){}render(){this.renders=(this.renders||0)+1;}setAnimationLoop(fn){this.loop=fn;}}
 const THREE={WebGLRenderer:Renderer,TextureLoader:class {async loadAsync(url){loads++;requested.push(url);if(failTexture===true || failTexture===url)throw Error('texture');const layer=new Disposable();textures.push(layer);return layer;}},SRGBColorSpace:'srgb',Scene:class {add(){}},OrthographicCamera:class {position={z:0}},Group,Mesh,SphereGeometry:Disposable,MeshPhongMaterial:Disposable,ShaderMaterial:Disposable,Vector2:class{},AmbientLight:class{},DirectionalLight:class{position={set(){}}}};
 vm.runInNewContext(code,{THREE,Event,globeAssets:responsiveAssets.globe,HTMLElement:Base,AbortController,document:doc,devicePixelRatio:2,matchMedia:()=>media,IntersectionObserver:class{constructor(fn){observer=this;this.callback=fn;}observe(){}disconnect(){this.disconnected=true;}},ResizeObserver:class{observe(){}disconnect(){}},customElements:{get:()=>false,define:(_,k)=>Klass=k}});
 const el=new Klass();el.connectedCallback();
 const flush=()=>new Promise(resolve=>setImmediate(resolve));
 return {el,button,canvas,doc,media,flush,requested,textures,visible:async value=>{observer.callback([{isIntersecting:value}]);await flush();},renderer:()=>renderer,loads:()=>loads};
}
test('reduced motion uses the geographic still without loading WebGL',async()=>{const f=fixture(true);await f.visible(true);assert.equal(f.loads(),0);assert.equal(f.renderer(),undefined);assert.equal(f.button.hidden,true);});
test('rotation pauses offscreen, in hidden tabs and for reduced motion',async()=>{const f=fixture();assert.equal(f.loads(),0);await f.visible(true);assert.equal(f.el.dataset.motion,'running');assert.equal(typeof f.renderer().loop,'function');await f.visible(false);assert.equal(f.renderer().loop,null);await f.visible(true);f.doc.hidden=true;f.doc.fire('visibilitychange');assert.equal(f.renderer().loop,null);f.doc.hidden=false;f.doc.fire('visibilitychange');assert.equal(typeof f.renderer().loop,'function');f.media.matches=true;f.media.fire('change');assert.equal(f.renderer().loop,null);assert.equal(f.button.hidden,true);});
test('texture failure retains fallback and releases renderer',async()=>{const f=fixture(false,true);await f.visible(true);assert.equal(f.el.hasAttribute('data-ready'),false);assert.equal(f.renderer().disposed,true);assert.equal(f.button.hidden,true);});
test('context loss retains fallback and does not restart on visibility changes',async()=>{const f=fixture();await f.visible(true);f.canvas.fire('webglcontextlost',{preventDefault(){}});assert.equal(f.el.hasAttribute('data-ready'),false);await f.visible(false);await f.visible(true);assert.equal(f.renderer().loop,null);assert.equal(f.button.hidden,true);});
test('removing globe stops rendering and disposes GPU resources',async()=>{const f=fixture();await f.visible(true);f.el.disconnectedCallback();assert.equal(f.renderer().loop,null);assert.equal(f.renderer().disposed,true);assert.equal(f.el.hasAttribute('data-ready'),false);});

test('Talks mode renders a still globe under reduced motion and accepts the shared map orientation',async()=>{
 const f=fixture(true,false,'sphere');await f.visible(true);
 assert.equal(f.el.hasAttribute('data-ready'),true);
 assert.equal(f.renderer().loop,null);
 f.el.fire('globe-orientation',{detail:[111.89,-40.76,0]});
 assert.ok(Math.abs(f.el.mesh.rotation.y-21.89*Math.PI/180)<1e-10);
 assert.ok(Math.abs(f.el.earth.rotation.x-40.76*Math.PI/180)<1e-10);
 f.el.disconnectedCallback();
});

for (const [width, profile] of [[280,'phone'],[500,'desktop']]) {
 test(`Talks at ${width}px uses the ${profile} texture set`,async()=>{const f=fixture(true,false,'sphere',width);await f.visible(true);assert.deepEqual(f.requested,Object.values(responsiveAssets.globe[profile]).map(image=>image.src));assert.equal(f.el.dataset.textureProfile,profile);});
}

test("a deferred sphere loads once on drag and keeps the latest orientation", async () => {
  const f = fixture(true, false, "sphere", 280);
  f.el.setAttribute("data-defer-until-drag", "");
  await f.visible(true);
  f.media.matches = false;
  f.media.fire("change");
  await f.flush();
  assert.equal(f.loads(), 0);
  assert.equal(f.renderer(), undefined);
  const frames = [];
  f.el.addEventListener("globe-settled", () => frames.push({
    ready: f.el.hasAttribute("data-ready"), rendered: f.renderer().renders > 0,
  }));
  f.el.fire("globe-drag");
  f.el.fire("globe-orientation", { detail: [120, -65, 0] });
  await f.flush();
  f.el.fire("globe-drag");
  await f.flush();
  assert.deepEqual(frames, [{ ready: true, rendered: true }]);
  assert.deepEqual(f.requested, Object.values(responsiveAssets.globe.phone).map(image => image.src));
  assert.ok(Math.abs(f.el.mesh.rotation.y - Math.PI / 6) < 1e-10);
  assert.ok(Math.abs(f.el.earth.rotation.x - 65 * Math.PI / 180) < 1e-10);
  f.el.disconnectedCallback();
});

test("a failed globe layer releases the other textures and signals the fallback", async () => {
  const f = fixture(true, responsiveAssets.globe.phone.normal.src, "sphere", 280);
  const ready = [];
  f.el.addEventListener("globe-settled", () => ready.push(f.el.hasAttribute("data-ready")));
  await f.visible(true);
  assert.deepEqual(ready, [false]);
  assert.equal(f.textures.length, 3);
  assert.ok(f.textures.every(layer => layer.disposed));
  assert.equal(f.renderer().disposed, true);
  f.el.disconnectedCallback();
});
