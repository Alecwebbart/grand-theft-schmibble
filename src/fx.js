import * as THREE from 'three';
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
