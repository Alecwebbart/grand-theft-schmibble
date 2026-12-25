import * as THREE from 'three';
export const clock = { t: { value: 0 }, h: { value: 800 } }; // time, and screen height in pixels, shared by the glow and fire shaders
export function makePuffs(scene, N = 160) {
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 4), size = new Float32Array(N), P = Array.from({ length: N }, () => ({ life: 0 }));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('tint', new THREE.BufferAttribute(col, 4)); g.setAttribute('size', new THREE.BufferAttribute(size, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { px: { value: 800 } },
    vertexShader: 'attribute vec4 tint; attribute float size; varying vec4 c; uniform float px; void main(){ c=tint; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=size*px/max(.1,-p.z); }',
    fragmentShader: 'varying vec4 c; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(c.rgb,c.a*smoothstep(1.,.25,d)); \n#include <colorspace_fragment>\n }',
  });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; scene.add(pts);
  let at = 0; const c = new THREE.Color();
  return {
    material: m,
    emit(p, n, { color = '#fff', spread = 0.2, v = [0, 1, 0], jitter = 1, size: s = 0.3, life = 0.6, alpha = 0.6, grav = 0, grow = 1 }) {
      const R = () => Math.random() * 2 - 1;
      for (let i = 0; i < n; i++) { const q = P[at = (at + 1) % N]; c.set(Array.isArray(color) ? color[i % color.length] : color); Object.assign(q, { life, max: life, x: p.x + R() * spread, y: p.y + R() * spread, z: p.z + R() * spread, vx: v[0] + R() * jitter, vy: v[1] + R() * jitter, vz: v[2] + R() * jitter, s: s * (0.7 + Math.random() * 0.6), a: alpha, grav, grow, r: c.r, g: c.g, b: c.b }); }
    },
    update(dt, dz) {
      P.forEach((q, i) => {
        if (q.life <= 0) { size[i] = 0; col[i * 4 + 3] = 0; return; }
        q.life -= dt; q.vy -= q.grav * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt + dz; const f = Math.max(0, q.life / q.max);
        pos.set([q.x, q.y, q.z], i * 3); col.set([q.r, q.g, q.b, q.a * f], i * 4); size[i] = q.s * (1 + (1 - f) * q.grow);
      });
      for (const k in g.attributes) g.attributes[k].needsUpdate = true;
    },
  };
}

// Pulsing golden halos behind everything worth grabbing, so nothing good looks like an obstacle. One draw call for all of them.
export function makeHalos(scene, N) {
  const pos = new Float32Array(N * 3), kind = new Float32Array(N), g = new THREE.BufferGeometry(); let n = 0;
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('kind', new THREE.BufferAttribute(kind, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { t: clock.t, h: clock.h },
    vertexShader: `attribute float kind; uniform float t,h; varying float k,p,f; void main(){
      k=kind; p=.5+.5*sin(t*5.); vec4 q=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*q;
      f=smoothstep(110.,50.,-q.z); gl_PointSize=mix(.85+.08*p,2.9+.6*p,k)*projectionMatrix[1][1]*h*.5/max(1.,-q.z); }`,
    fragmentShader: `uniform float t; varying float k,p,f; void main(){
      vec2 c=(gl_PointCoord-.5)*2.; float d=length(c), a=atan(c.y,c.x);
      float glow=pow(max(0.,1.-d),1.6), rays=(.5+.5*sin(a*8.+t*1.6))*smoothstep(1.,.35,d)*smoothstep(.12,.4,d), ring=smoothstep(.07,0.,abs(d-.62-.12*p));
      float s=mix(glow*(.2+.1*p), glow*(.95+.45*p)+rays*(.2+.2*p)+ring*(.3+.45*p), k);
      gl_FragColor=vec4(mix(vec3(1.,.72,.16),vec3(1.35,1.2,.75),glow*glow+ring*.4*k),min(1.,s)*f);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
  const pts = new THREE.Points(g, m), size = new THREE.Vector2(); pts.frustumCulled = false; pts.renderOrder = 1; scene.add(pts);
  pts.onBeforeRender = (r) => { m.uniforms.h.value = r.getDrawingBufferSize(size).y; };
  return {
    begin(time) { n = 0; m.uniforms.t.value = time; },
    add(x, y, z, big) { if (n < N) { pos[n * 3] = x; pos[n * 3 + 1] = y; pos[n * 3 + 2] = z; kind[n++] = big ? 1 : 0; } },
    end() { g.setDrawRange(0, n); g.attributes.position.needsUpdate = g.attributes.kind.needsUpdate = true; },
  };
}
