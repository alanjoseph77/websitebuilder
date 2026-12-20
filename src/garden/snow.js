/*
 * December snow for the night garden. createSnow(kit) adds falling flakes and lays snow on every
 * surface that faces the sky: ground, roofs, lanterns, stones and the tops of the trees.
 * Nothing is rebuilt to switch it: one uniform (uSnow, 0..1) fades the whole garden between
 * spring and winter, so the editor can flip it while the garden is open.
 */
import * as THREE from 'three'

/* a small hash noise of our own, so it never clashes with a material's own shader code */
const NOISE = 'float snH(vec3 p){p=fract(p*vec3(.1031,.103,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}\n' +
  'float snN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(snH(i),snH(i+vec3(1.,0.,0.)),f.x),mix(snH(i+vec3(0.,1.,0.)),snH(i+vec3(1.,1.,0.)),f.x),f.y),' +
  'mix(mix(snH(i+vec3(0.,0.,1.)),snH(i+vec3(1.,0.,1.)),f.x),mix(snH(i+vec3(0.,1.,1.)),snH(i+vec3(1.,1.,1.)),f.x),f.y),f.z);}\n'

/**
 * kit: { scene, camera, LOW, DPR, uT }
 * Returns { uSnow, patch(root), mark(material, kind), set(on, instant), update(dt, pos), on() }
 *   kind 'ground' takes its snow depth from a per-vertex attribute snowK (0 none .. 1 full)
 *   kind 'grass'  sinks into the snow and frosts over
 */
export function createSnow(K) {
  const uSnow = { value: 0 }
  const uDry = { value: new THREE.Vector4(0, 0, 0, -99) } // x, half x, half z, roof height of a room kept dry
  let goal = 0

  function patch(m) {
    if (!m || m.userData.snow || m.userData.noSnow || m.transparent || m.isShaderMaterial || m.isPointsMaterial || m.isSpriteMaterial || m.isLineBasicMaterial) return
    m.userData.snow = true
    const prev = m.onBeforeCompile
    const own = Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey') ? m.customProgramCacheKey : null
    const kind = m.userData.snowKind || ''
    m.onBeforeCompile = function (s, r) {
      if (prev) prev.call(this, s, r)
      s.uniforms.uSnow = uSnow
      s.uniforms.uDry = uDry
      let v = 'uniform float uSnow;varying vec3 vSnN;varying vec3 vSnW;\n' + (kind === 'ground' ? 'attribute float snowK;varying float vSnK;\n' : '') + s.vertexShader
      if (kind === 'grass') v = v.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y*=1.-uSnow*.86;')
      v = v.replace('#include <fog_vertex>', '{vec3 sn=normal;vec4 sw=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nsn=mat3(instanceMatrix)*sn;sw=instanceMatrix*sw;\n#endif\n' +
        'vSnN=normalize(mat3(modelMatrix)*sn);vSnW=(modelMatrix*sw).xyz;}\n' + (kind === 'ground' ? 'vSnK=snowK;\n' : '') + '#include <fog_vertex>')
      s.vertexShader = v
      const amount = kind === 'grass'
        ? 'float k=uSnow*.75;'
        : 'float up=smoothstep(.3,.72,vSnN.y);float pt=snN(vSnW*1.3)*.6+snN(vSnW*5.)*.4;float k=uSnow*up*smoothstep(.22,.5,pt+up*.32);' +
          (kind === 'ground' ? 'k=uSnow*vSnK*(.86+.14*pt);' : '') +
          'k*=' + (m.userData.snowAmt || 1).toFixed(2) + ';k*=1.-step(abs(vSnW.x-uDry.x),uDry.y)*step(abs(vSnW.z),uDry.z)*step(vSnW.y,uDry.w);'
      /* lit materials get a white surface; the rest carry their light painted in, so snow keeps that light and adds a cold moon glow */
      const colour = '#ifdef STANDARD\nvec3 sc=vec3(.52,.54,.6);\n#else\nvec3 sc=vec3(.17,.2,.3)+diffuseColor.rgb*1.15;\n#endif\n' + (kind === 'ground' ? 'sc=vec3(.27,.31,.43)+diffuseColor.rgb*.95;' : '') +
        'float gl=step(.992,snH(floor(vSnW*55.)))*k;'
      s.fragmentShader = 'uniform float uSnow;uniform vec4 uDry;varying vec3 vSnN;varying vec3 vSnW;\n' + (kind === 'ground' ? 'varying float vSnK;\n' : '') + NOISE +
        s.fragmentShader.replace('#include <alphamap_fragment>', '{' + amount + '\n' + colour + 'diffuseColor.rgb=mix(diffuseColor.rgb,sc,k)+gl*vec3(.5,.55,.7);}\n#include <alphamap_fragment>')
    }
    const amt = m.userData.snowAmt || 1
    m.customProgramCacheKey = function () { return (own ? own.call(this) : String(prev)) + '|snow' + kind + amt }
    m.needsUpdate = true
  }

  function mark(m, kind) { if (m) m.userData.snowKind = kind; return m }

  /* everything already in the garden */
  function patchAll(root) {
    root.traverse((o) => {
      if (!o.isMesh || o.isSprite) return
      ;(Array.isArray(o.material) ? o.material : [o.material]).forEach(patch)
    })
  }

  // ~~ the flakes: a box of snow that travels with you, wrapping round as you walk ~~
  const N = K.LOW ? 900 : 2400, BOX = 34, TALL = 15
  const base = new Float32Array(N * 3), seed = new Float32Array(N * 2)
  for (let i = 0; i < N; i++) {
    base[i * 3] = Math.random() * BOX; base[i * 3 + 1] = Math.random() * TALL; base[i * 3 + 2] = Math.random() * BOX
    seed[i * 2] = Math.random(); seed[i * 2 + 1] = Math.random()
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(base, 3))
  geo.setAttribute('seed', new THREE.BufferAttribute(seed, 2))
  const flakeMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: { uT: K.uT, uS: uSnow, uC: { value: new THREE.Vector3() }, uK: { value: K.DPR || 1 } },
    vertexShader: 'uniform float uT;uniform float uS;uniform vec3 uC;uniform float uK;attribute vec2 seed;varying float vA;\n' +
      'void main(){float sp=.55+seed.x*.55;vec3 p=position;p.y=mod(p.y-uT*sp,' + TALL.toFixed(1) + ');' +
      'p.x+=sin(uT*(.4+seed.y*.5)+seed.x*30.)*.6+uT*.18;p.z+=cos(uT*(.3+seed.x*.4)+seed.y*30.)*.5;' +
      'vec3 o=uC-vec3(' + (BOX / 2).toFixed(1) + ',3.5,' + (BOX / 2).toFixed(1) + ');p.xz=o.xz+mod(p.xz-o.xz,' + BOX.toFixed(1) + ');p.y+=o.y;' +
      'vec4 mv=modelViewMatrix*vec4(p,1.);float d=-mv.z;gl_PointSize=(.045+seed.y*.05)*uK*(520./max(d,.1));' +
      'vA=uS*smoothstep(.3,1.2,d)*(1.-smoothstep(' + (BOX * .32).toFixed(1) + ',' + (BOX * .5).toFixed(1) + ',d))*(.55+.45*seed.x);gl_Position=projectionMatrix*mv;}',
    fragmentShader: 'varying float vA;void main(){vec2 q=gl_PointCoord-.5;float r=length(q);if(r>.5)discard;gl_FragColor=vec4(vec3(.86,.9,1.),vA*smoothstep(.5,.12,r));}',
  })
  const flakes = new THREE.Points(geo, flakeMat)
  flakes.frustumCulled = false
  flakes.renderOrder = 5
  flakes.visible = false
  K.scene.add(flakes)

  return {
    uSnow, uDry, patch: patchAll, mark,
    set(on, instant) { goal = on ? 1 : 0; if (instant) uSnow.value = goal; flakes.visible = uSnow.value > 0.001 },
    on: () => goal > 0,
    update(dt, pos) {
      if (uSnow.value !== goal) {
        const step = dt / 2.4
        uSnow.value = goal > uSnow.value ? Math.min(goal, uSnow.value + step) : Math.max(goal, uSnow.value - step)
      }
      flakes.visible = uSnow.value > 0.001
      flakeMat.uniforms.uC.value.copy(pos)
    },
    dispose() { K.scene.remove(flakes); geo.dispose(); flakeMat.dispose() },
  }
}
