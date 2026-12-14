import { globe as globeAssets } from '../data/responsive-assets.json';
import type { WebGLRenderer, Scene, OrthographicCamera, Group, Mesh, SphereGeometry, MeshPhongMaterial, ShaderMaterial, Texture } from 'three';

class GeographicGlobe extends HTMLElement {
  private controller?: AbortController;
  private observer?: IntersectionObserver;
  private resizeObserver?: ResizeObserver;
  private renderer?: WebGLRenderer;
  private scene?: Scene;
  private camera?: OrthographicCamera;
  private earth?: Group;
  private mesh?: Mesh<SphereGeometry, MeshPhongMaterial>;
  private texture?: Texture;
  private normal?: Texture;
  private elevation?: Texture;
  private cloudTexture?: Texture;
  private clouds?: Mesh<SphereGeometry, MeshPhongMaterial>;
  private atmosphere?: Mesh<SphereGeometry, ShaderMaterial>;
  private loading=false;
  private contextLost=false;
  private visible=false;

  private reduced?: MediaQueryList;
  private previous=0;
  private elapsed=0;
  connectedCallback() {
    if(this.controller) return;
    this.contextLost=false;
    this.controller=new AbortController();
    const {signal}=this.controller;
    this.addEventListener('globe-orientation',((event:CustomEvent<number[]>)=>this.orient(event.detail)) as EventListener,{signal});
    this.reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const loadIfNeeded = () => {
      if (this.hasAttribute("data-defer-until-drag") || !this.visible) return;
      if (!this.reduced?.matches || this.dataset.mode === "sphere") void this.initialize(signal);
    };
    this.addEventListener("globe-drag", () => {
      this.removeAttribute("data-defer-until-drag");
      loadIfNeeded();
    }, { once: true, signal });
    this.observer=new IntersectionObserver(entries=>{
      this.visible=entries[0].isIntersecting;
      loadIfNeeded();
      this.sync();
    },{threshold:.05});
    this.observer.observe(this);
    this.reduced.addEventListener('change',()=>{
      loadIfNeeded();
      this.sync();
    },{signal});
    document.addEventListener('visibilitychange',()=>this.sync(),{signal});

  }
  private async initialize(signal: AbortSignal) {
    if(this.renderer || this.loading || signal.aborted) return;
    this.loading=true;
    let renderer: WebGLRenderer | undefined;
    try {
      const T=await import('three');
      if(signal.aborted) return;
      const canvas=this.querySelector('canvas')!;
      renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
      renderer.setPixelRatio(Math.min(devicePixelRatio,2));
      const sphere = this.dataset.mode === "sphere";
      const profile = canvas.getBoundingClientRect().width <= 360 ? "phone" : "desktop";
      const maps = sphere ? globeAssets[profile] : undefined;
      if (sphere) this.dataset.textureProfile = profile;
      const loader = new T.TextureLoader();
      const sources = [
        maps?.colour.src ?? '/images/earth/vancouver-colour.webp',
        maps?.normal.src ?? '/images/earth/earth-normal.webp',
        maps?.elevation.src ?? '/images/earth/earth-elevation.webp',
        maps?.clouds.src ?? '/images/earth/earth-clouds.webp',
      ];
      // Fetch the layers together. Dispose of partial results if any layer fails.
      const results = await Promise.allSettled(sources.map(src => loader.loadAsync(src)));
      const layers = results.flatMap(result => result.status === "fulfilled" ? [result.value] : []);
      if (signal.aborted || layers.length !== sources.length) {
        for (const layer of layers) layer.dispose();
        renderer.dispose();
        return;
      }
      const [texture, normal, elevation, clouds] = layers;
      texture.colorSpace=T.SRGBColorSpace;
      if (!sphere) {
        // Regional NASA mosaic: west -130.5, east -114.75, south 45, north 54.
        texture.repeat?.set(360/15.75,180/9);
        texture.offset?.set(-49.5/15.75,-135/9);
      }
      this.texture=texture;
      this.normal=normal;
      this.elevation=elevation;
      this.cloudTexture=clouds;
      this.cloudTexture.colorSpace=T.SRGBColorSpace;
      // Preserve texture detail at the shallow viewing angle of the horizon.
      const anisotropy=Math.min(renderer.capabilities?.getMaxAnisotropy() ?? 1,8);
      for(const map of [texture,this.normal,this.elevation,this.cloudTexture])map.anisotropy=anisotropy;
      this.renderer=renderer;
      this.scene=new T.Scene();
      const extent = 180 / 156;
      this.camera = sphere
        ? new T.OrthographicCamera(-extent, extent, extent, -extent, .1, 10)
        : new T.OrthographicCamera(-.06, .06, .668, .623, .1, 10);
      this.camera.position.z=3;
      this.earth=new T.Group();
      this.earth.rotation.x=10*Math.PI/180;
      const material = new T.MeshPhongMaterial({
        map: texture, normalMap: this.normal, normalScale: new T.Vector2(.65, .65),
        displacementMap: this.elevation, displacementScale: sphere ? 0.0015 : 0.003,
        shininess: 0, specular: sphere ? 0x000000 : 0x47545a,
      });
      if (sphere) paintHarbourLight(material);
      this.mesh = new T.Mesh(new T.SphereGeometry(1, sphere ? 128 : 768, sphere ? 96 : 512), material);
      this.mesh.rotation.y=33.12*Math.PI/180;
      this.earth.add(this.mesh);
      this.clouds = new T.Mesh(
        new T.SphereGeometry(sphere ? 1.006 : 1.003, 128, 96),
        new T.MeshPhongMaterial({ map: this.cloudTexture, transparent: true, opacity: sphere ? .42 : .28, depthWrite: false, shininess: 0 })
      );
      // Feather the cloud shell at the limb so it merges into the atmosphere instead of forming a ring.
      this.clouds.material.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
          'diffuseColor.a *= smoothstep(0.0, 0.32, dot(normalize(vNormal), vec3(0.0,0.0,1.0)));\n#include <opaque_fragment>');
      };
      this.clouds.material.customProgramCacheKey=()=> 'soft-cloud-limb-v1';
      this.clouds.rotation.y=this.mesh.rotation.y;
      this.earth.add(this.clouds);
      this.atmosphere=new T.Mesh(new T.SphereGeometry(1.008,128,96),new T.ShaderMaterial({
        transparent:true,depthWrite:false,
        vertexShader:`varying vec3 n; varying vec3 eye; void main(){vec4 p=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); eye=normalize(-p.xyz); gl_Position=projectionMatrix*p;}`,
        fragmentShader:`varying vec3 n; varying vec3 eye; void main(){float rim=pow(1.-max(dot(normalize(n),normalize(eye)),0.),4.);gl_FragColor=vec4(.82,.89,.94,rim*.35);}`
      }));
      this.scene.add(this.earth,this.atmosphere);
      this.scene.add(new T.AmbientLight(sphere ? 0xe6f1ff : 0xfffcf5, sphere ? 1.87 : 1.7));
      const sun = new T.DirectionalLight(sphere ? 0xfff6e2 : 0xfff0db, sphere ? 1.94 : 1.65);
      sun.position.set(sphere ? -3 : 3, 2, 4);
      this.scene.add(sun);
      const resize=()=>{
        const r=canvas.getBoundingClientRect();
        renderer!.setSize(r.width,r.height,false);
        // Match the geographic fallback projection at every responsive size.
        this.render();
      };
      this.resizeObserver=new ResizeObserver(resize);
      this.resizeObserver.observe(canvas);
      canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.contextLost=true;this.dataset.motion='paused';this.removeAttribute('data-ready');this.renderer?.setAnimationLoop(null);},{signal});
      if (sphere) this.orient(JSON.parse(this.dataset.orientation||'[-40,-90,0]'));
      resize();
      this.setAttribute('data-ready','');
      this.sync();
    } catch {
      this.normal?.dispose();this.elevation?.dispose();this.cloudTexture?.dispose();this.texture?.dispose();
      renderer?.dispose();
      this.removeAttribute('data-ready');
      // Keep the geographic still image usable if WebGL or the texture fails.
    } finally {
      if (!signal.aborted) {
        this.loading=false;
        if (this.dataset.mode === "sphere") this.dispatchEvent(new Event("globe-settled"));
      }
    }
  }
  private render() {
    const marker=this.querySelector<HTMLElement>('.vancouver-marker');
    const canvas=this.querySelector('canvas');
    if(marker?.style&&canvas){
      const lat=49.2827*Math.PI/180,tilt=10*Math.PI/180;
      const drift=(this.mesh?.rotation.y??33.12*Math.PI/180)-33.12*Math.PI/180;
      const x=Math.cos(lat)*Math.sin(drift);
      const y=Math.sin(lat)*Math.cos(tilt)-Math.cos(lat)*Math.cos(drift)*Math.sin(tilt);
      marker.style.left=`${canvas.offsetLeft+(x+.06)/.12*canvas.clientWidth}px`;
      marker.style.top=`${(.668-y)/.045*canvas.clientHeight}px`;
    }
    if(!this.contextLost&&this.renderer&&this.scene&&this.camera)this.renderer.render(this.scene,this.camera);}
  private sync() {
    if(!this.renderer)return;
    const motion=this.dataset.mode!=='sphere'&&!this.contextLost&&this.visible&&!document.hidden&&!this.reduced?.matches;
    this.dataset.motion=motion?'running':'paused';
    this.previous=0;
    this.renderer.setAnimationLoop(motion ? (time:number)=>{
      const delta=this.previous?Math.min((time-this.previous)/1000,.05):0;
      this.previous=time;
      this.elapsed+=delta;
      if(this.dataset.mode!=='sphere'){
        // A small drift holds Vancouver (123.12° W) and the Coast Mountains in view.
        if(this.mesh)this.mesh.rotation.y=33.12*Math.PI/180+Math.sin(this.elapsed*.08)*.0015;
        if(this.clouds)this.clouds.rotation.y=33.12*Math.PI/180+Math.sin(this.elapsed*.05)*.002;
      }
      this.render();
    }:null);
    this.render();
  }
  private orient(rotation:number[]) {
    this.dataset.orientation=JSON.stringify(rotation);
    if(!this.earth||!this.mesh)return;
    this.earth.rotation.x=-rotation[1]*Math.PI/180;
    this.mesh.rotation.y=(rotation[0]-90)*Math.PI/180;
    if(this.clouds)this.clouds.rotation.y=this.mesh.rotation.y;
    this.render();
  }
  disconnectedCallback() {
    this.controller?.abort();this.controller=undefined;
    this.observer?.disconnect();this.resizeObserver?.disconnect();
    this.renderer?.setAnimationLoop(null);
    this.clouds?.geometry.dispose();this.clouds?.material.dispose();this.atmosphere?.geometry.dispose();this.atmosphere?.material.dispose();this.normal?.dispose();this.elevation?.dispose();this.cloudTexture?.dispose();
    this.mesh?.geometry.dispose();this.mesh?.material.dispose();this.texture?.dispose();this.renderer?.dispose();
    this.renderer=undefined;this.loading=false;this.removeAttribute('data-ready');
  }
}
if(!customElements.get('geographic-globe'))customElements.define('geographic-globe',GeographicGlobe);

// Anchor the brushwork in object space. The paint moves with the globe and
// stays continuous across the antimeridian and the pole in the opening view.
function paintHarbourLight(material: MeshPhongMaterial) {
  material.customProgramCacheKey = () => "harbour-light";
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = "varying vec3 spherePoint;\n" + shader.vertexShader.replace(
      "#include <begin_vertex>", "#include <begin_vertex>\n spherePoint = position;"
    );
    shader.fragmentShader = /* glsl */ `
      varying vec3 spherePoint;
      uniform sampler2D displacementMap;

      float fleck(vec2 p) {
        vec3 q = fract(p.xyx * vec3(.1031, .1030, .0973));
        q += dot(q, q.yzx + 33.33);
        return fract((q.x + q.y) * q.z);
      }

      float wash(vec2 p) {
        vec2 i = floor(p), f = smoothstep(0., 1., fract(p));
        return mix(mix(fleck(i), fleck(i + vec2(1, 0)), f.x),
                   mix(fleck(i + vec2(0, 1)), fleck(i + 1.), f.x), f.y);
      }
    ` + shader.fragmentShader.replace("#include <map_fragment>", /* glsl */ `
      #include <map_fragment>
      // Match the colour bands in paint-earth.mjs in sRGB, then light in linear space.
      vec3 ink = sRGBTransferOETF(diffuseColor).rgb;
      float height = texture2D(displacementMap, vMapUv).r;
      float sea = smoothstep(.025, .073, ink.b - ink.g) * (1. - smoothstep(.006, .035, height));
      vec3 p = normalize(spherePoint);
      vec2 paper = vec2(dot(p, vec3(-.60, .15, -.78)), dot(p, vec3(-.78, .32, .60)));
      float bloom = wash(12. * paper + p.y) - .5;
      float dab = wash(98. * paper + bloom * 2.) - .5;
      float detail = wash(218. * paper + p.y * 91.) - .5;

      // Evergreen foothills, sunlit grass, dry terrain and alpine ice.
      float tone = ink.g + .05 * bloom + .04 * dab + .03 * detail;
      vec3 land = mix(vec3(.10, .29, .33), vec3(.34, .51, .31), smoothstep(.24, .39, tone));
      land = mix(land, vec3(.74, .74, .43), smoothstep(.37, .54, tone));
      land = mix(land, vec3(.95, .82, .62), smoothstep(.52, .78, tone));
      float ridge = smoothstep(.09, .55, height);
      land = mix(land, vec3(.34, .53, .67), ridge * .58);
      vec3 ice = mix(vec3(.68, .82, .92), vec3(.96, .97, .96), smoothstep(.02, .55, height));
      land = mix(land, ice, smoothstep(.75, .92, ink.b));
      land += .09 * dab + .045 * detail;

      // A coarser mip level picks up neighbouring land. Tint just the shallows.
      vec3 coast = sRGBTransferOETF(texture2D(map, vMapUv, 2.5)).rgb;
      float shoal = smoothstep(.005, .052, coast.g - coast.b + .085);
      // The light on the water stays horizontal as the continents turn.
      vec2 reflection = normalize(vNormal).xy;
      reflection.y += .085 * reflection.x * reflection.x;
      float ripple = wash(reflection * vec2(37., 190.) + bloom * 2. + dab * .35);
      vec3 water = mix(vec3(.14, .36, .57), vec3(.37, .64, .83), .53 + .44 * bloom);
      water = mix(water, vec3(.55, .83, .85), .72 * shoal);
      water += .073 * (ripple - .5) + .041 * detail + .092 * smoothstep(.79, .99, ripple);
      vec3 paint = mix(land, water, sea);
      paint = mix(paint, vec3(.98, .91, .69), sea * (1. - sea) * 2.7);
      diffuseColor.rgb = sRGBTransferEOTF(vec4(paint, 1.)).rgb;
    `);
  };
}
