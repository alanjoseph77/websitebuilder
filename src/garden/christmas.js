/*
 * Christmas touches for the December garden: a snowy fir hung with coloured lights and a gold star
 * by the way in, and fairy lights along the eaves of the little house.
 * Shown only while it snows; nothing here changes the spring garden.
 */
import * as THREE from 'three'

const BULBS = [0xff3b3b, 0x2fd36a, 0xffc23a, 0x4aa8ff, 0xfff1d6, 0xff6ad5]

/** kit: { scene, uT, rng, haloTex }. Returns { tree(x, y, z, ry), eaves(points), update(k, houseOn) } */
export function createChristmas(K) {
  const groups = { tree: null, eaves: null }

  // bulbs twinkle, each at its own pace; they are bright enough for the glow pass to bloom them
  function bulbMat() {
    const m = new THREE.MeshBasicMaterial({ color: 0xffffff })
    m.userData.noSnow = true
    m.onBeforeCompile = (s) => {
      s.uniforms.uT = K.uT
      s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <color_vertex>',
        '#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\n{vec3 ip=instanceMatrix[3].xyz;vColor.rgb*=.45+.75*(.5+.5*sin(uT*(1.6+fract(ip.x*3.1)*1.8)+ip.x*7.+ip.y*11.+ip.z*5.));}\n#endif')
    }
    m.customProgramCacheKey = () => 'xmas-bulb'
    return m
  }
  function bulbs(points, size) {
    const im = new THREE.InstancedMesh(new THREE.SphereGeometry(size, 8, 6), bulbMat(), points.length)
    const c = new THREE.Color(), mx = new THREE.Matrix4()
    points.forEach((p, i) => {
      im.setMatrixAt(i, mx.makeTranslation(p[0], p[1], p[2]))
      im.setColorAt(i, c.set(BULBS[i % BULBS.length]).multiplyScalar(2.4))
    })
    im.instanceColor.needsUpdate = true
    im.frustumCulled = false
    return im
  }

  /* a fir of five snowy tiers, lights wound round it from the bottom up, a star on top */
  function tree(x, y, z, ry) {
    const q = K.rng(77), g = new THREE.Group()
    g.position.set(x, y, z); g.rotation.y = ry || 0
    const needles = new THREE.MeshStandardMaterial({ color: 0x173d22, roughness: 0.92 })
    needles.userData.snowAmt = 0.5
    const bark = new THREE.MeshStandardMaterial({ color: 0x4a3020, roughness: 0.95 })
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.9, 8), bark).translateY(0.45))
    /* nine layers of branches, their tips ragged and drooping, narrowing to the top */
    const tiers = []
    for (let n = 0; n < 9; n++) { const t = n / 8; tiers.push([0.55 + t * 2.75, 1.65 * (1 - t * 0.8), 0.85 - t * 0.25]) }
    tiers.forEach(([ty, r, h], n) => {
      const seg = 28, cg = new THREE.ConeGeometry(r, h, seg, 3, true)
      const p = cg.getAttribute('position')
      for (let i = 0; i < p.count; i++) {
        const y0 = p.getY(i), f = (h / 2 - y0) / h, a = Math.atan2(p.getZ(i), p.getX(i))
        const tip = (Math.round((a / (Math.PI * 2)) * seg) % 2 ? 0.8 : 1.08) + (q() - 0.5) * 0.08
        const k = 1 + (tip - 1) * f
        p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); p.setY(i, y0 - f * f * 0.12 * (tip > 1 ? 1.4 : 0.6))
      }
      cg.computeVertexNormals()
      const cone = new THREE.Mesh(cg, needles); cone.position.y = ty + h / 2; cone.rotation.y = n * 0.7; cone.castShadow = true
      g.add(cone)
    })
    const pts = []
    for (let i = 0; i < 70; i++) {
      const t = i / 69, yy = 0.7 + t * 2.95, a = t * Math.PI * 2 * 5.5 + q() * 0.3
      const r = 1.65 * (1 - t * 0.85) * (0.78 + 0.18 * ((i * 7) % 3) / 2) + 0.03
      pts.push([Math.cos(a) * r, yy, Math.sin(a) * r])
    }
    g.add(bulbs(pts, 0.045))
    const star = new THREE.Shape()
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.11 : 0.26; star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r) }
    const sm = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd27a).multiplyScalar(2.2), side: THREE.DoubleSide }); sm.userData.noSnow = true
    const st = new THREE.Mesh(new THREE.ExtrudeGeometry(star, { depth: 0.05, bevelEnabled: false }), sm)
    st.position.set(0, 4.05, -0.025); g.add(st)
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: K.haloTex, color: 0xffb860, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }))
    halo.position.set(0, 4.05, 0); halo.scale.setScalar(2.2); g.add(halo)
    const glow = new THREE.PointLight(0xffb070, 0.9, 7, 2); glow.position.set(0, 2.2, 0); g.add(glow)
    g.visible = false
    K.scene.add(g); groups.tree = g
    return g
  }

  /* fairy lights strung along the house eaves, sagging a little between hooks */
  function eaves(points) {
    const pts = []
    for (let i = 0; i < points.length; i++) {
      const a = points[i], b = points[(i + 1) % points.length]
      if (Math.hypot(b.x - a.x, b.z - a.z) > 1.5) continue
      for (let k = 0; k < 3; k++) { const t = k / 3; pts.push([a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - 0.07 - Math.sin(t * Math.PI) * 0.06, a.z + (b.z - a.z) * t]) }
    }
    const im = bulbs(pts, 0.035); im.visible = false
    K.scene.add(im); groups.eaves = im
    return im
  }

  return {
    tree, eaves,
    /* k is how much it is snowing, 0..1 */
    update(k, houseOn) {
      const show = k > 0.5
      if (groups.tree) { groups.tree.visible = show; groups.tree.scale.setScalar(Math.max(0.001, (k - 0.5) * 2)) }
      if (groups.eaves) groups.eaves.visible = show && houseOn
    },
  }
}
