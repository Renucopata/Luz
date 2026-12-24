'use client'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { COLORES, PAPELES, type NombrePapel } from './papeles'
import { mosaicoPapel } from './lienzo'

type Tween = { t: number; dur: number; paso: (k: number) => void; fin: () => void }

const suave = (k: number) => 1 - (1 - k) ** 3
const acelera = (k: number) => k * k
const rebote = (k: number) => {
  const n = 7.5625, d = 2.75
  if (k < 1 / d) return n * k * k
  if (k < 2 / d) return n * (k -= 1.5 / d) * k + 0.75
  if (k < 2.5 / d) return n * (k -= 2.25 / d) * k + 0.9375
  return n * (k -= 2.625 / d) * k + 0.984375
}
const resorte = (k: number) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2

const LADO = 2, ALTO = 1.5, GROSOR = 0.07, CINTA = 0.36
const CONFETI = 260

/** La caja de regalo en 3D: cae, tiembla con cada toque, gira, se desarma y suelta el cupón. */
export class EscenaRegalo {
  private r: THREE.WebGLRenderer
  private escena = new THREE.Scene()
  private camara = new THREE.PerspectiveCamera(35, 1, 2, 40)
  private caja = new THREE.Group()
  private tapa = new THREE.Group()
  private paredes: THREE.Group[] = []
  private luz = new THREE.PointLight('#FFF1A8', 0, 9, 1.4)
  private haz: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>
  private sombra: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>
  private confeti: THREE.InstancedMesh
  private trozos: { p: THREE.Vector3; v: THREE.Vector3; r: THREE.Euler; w: THREE.Vector3; s: number }[] = []
  private cupon?: THREE.Group
  private tweens: Tween[] = []
  private cuadro = 0
  private antes = 0
  private reloj = 0
  private temblor = 0
  private temblorBase = 0
  private giro = 0.35
  private flota = 0
  private distancia = 12
  private muerta = false
  private entregado = 0
  private obs: ResizeObserver

  static async crear(lienzo: HTMLCanvasElement, papel: NombrePapel, calma: boolean) {
    const m = await mosaicoPapel(papel, 4)
    return new EscenaRegalo(lienzo, papel, m, calma)
  }

  private constructor(private lienzo: HTMLCanvasElement, papel: NombrePapel, mosaico: HTMLCanvasElement, private calma: boolean) {
    const P = PAPELES[papel]
    this.r = new THREE.WebGLRenderer({ canvas: lienzo, alpha: true, antialias: true })
    this.r.setPixelRatio(Math.min(devicePixelRatio, 2))
    const pmrem = new THREE.PMREMGenerator(this.r)
    this.escena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    this.escena.environmentIntensity = 0.55
    pmrem.dispose()
    const sol = new THREE.DirectionalLight('#fff', 2)
    sol.position.set(3, 6, 5)
    this.escena.add(sol, new THREE.HemisphereLight('#fff', P.rayo, 0.9))

    const textura = (w: number, h: number) => {
      const t = new THREE.CanvasTexture(mosaico)
      t.colorSpace = THREE.SRGBColorSpace
      t.wrapS = t.wrapT = THREE.RepeatWrapping
      t.repeat.set((w * 62) / P.ancho, (h * 62) / P.alto)
      t.anisotropy = 4
      return new THREE.MeshStandardMaterial({ map: t, roughness: 0.42 })
    }
    const cinta = new THREE.MeshStandardMaterial({ color: P.cinta, roughness: 0.28, metalness: 0.08, side: THREE.DoubleSide })
    const dentro = new THREE.MeshStandardMaterial({ color: P.cinta, roughness: 0.75, emissive: P.cinta, emissiveIntensity: 0.12 })
    const papelPared = textura(LADO, ALTO)
    const canto = new THREE.MeshStandardMaterial({ color: P.fondo, roughness: 0.42 })
    const malla = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0) => {
      const o = new THREE.Mesh(g, m)
      o.position.set(x, y, z)
      return o
    }

    this.caja.add(malla(new THREE.BoxGeometry(LADO - 0.03, GROSOR, LADO - 0.03), dentro, 0, GROSOR / 2 + 0.01))
    for (let i = 0; i < 4; i++) {
      const lado = new THREE.Group()
      const bisagra = new THREE.Group()
      const ancho = i % 2 ? LADO - GROSOR * 2 + 0.03 : LADO
      lado.rotation.y = (i * Math.PI) / 2
      bisagra.position.set(0, 0, LADO / 2 - GROSOR / 2)
      bisagra.add(
        // El material 4 es la cara de afuera (+z); la 5, la de adentro.
        malla(new THREE.BoxGeometry(ancho, ALTO, GROSOR), [canto, canto, dentro, dentro, papelPared, dentro], 0, ALTO / 2),
        malla(new THREE.BoxGeometry(CINTA, ALTO, 0.03), cinta, 0, ALTO / 2, GROSOR / 2 + 0.02),
      )
      lado.add(bisagra)
      this.paredes.push(bisagra)
      this.caja.add(lado)
    }

    const T = LADO + 0.2, AT = 0.44
    const papelTapa = textura(T, T), papelBorde = textura(T, AT)
    this.tapa.add(
      malla(new THREE.BoxGeometry(T, AT, T), [papelBorde, papelBorde, papelTapa, dentro, papelBorde, papelBorde]),
      malla(new THREE.BoxGeometry(CINTA, AT + 0.04, T + 0.04), cinta),
      malla(new THREE.BoxGeometry(T + 0.04, AT + 0.04, CINTA), cinta),
      this.mono(cinta, AT / 2 + 0.02),
    )
    this.tapa.position.y = ALTO - 0.05
    this.caja.add(this.tapa)

    this.luz.position.y = 0.7
    this.caja.add(this.luz)
    this.escena.add(this.caja)

    const degradado = (dibuja: (x: CanvasRenderingContext2D) => CanvasGradient) => {
      const c = document.createElement('canvas')
      c.width = c.height = 128
      const x = c.getContext('2d')!
      x.fillStyle = dibuja(x)
      x.fillRect(0, 0, 128, 128)
      return new THREE.CanvasTexture(c)
    }
    this.haz = new THREE.Mesh(
      new THREE.CylinderGeometry(3, 0.9, 7, 40, 1, true),
      new THREE.MeshBasicMaterial({
        map: degradado((x) => {
          const g = x.createLinearGradient(0, 0, 0, 128)
          g.addColorStop(0, 'rgba(255,255,255,0)')
          g.addColorStop(1, 'rgba(255,246,190,.85)')
          return g
        }),
        transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false,
      }),
    )
    this.haz.position.y = 3.6
    this.haz.scale.set(0.4, 0.1, 0.4)
    this.sombra = new THREE.Mesh(
      new THREE.PlaneGeometry(4.6, 4.6),
      new THREE.MeshBasicMaterial({
        map: degradado((x) => {
          const g = x.createRadialGradient(64, 64, 8, 64, 64, 64)
          g.addColorStop(0, 'rgba(43,10,87,.55)')
          g.addColorStop(1, 'rgba(43,10,87,0)')
          return g
        }),
        transparent: true, depthWrite: false,
      }),
    )
    this.sombra.rotation.x = -Math.PI / 2
    this.sombra.position.y = -0.02
    this.escena.add(this.sombra, this.haz)

    this.confeti = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(0.15, 0.24),
      new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }),
      CONFETI,
    )
    this.confeti.frustumCulled = false
    this.confeti.visible = false
    const colores = [...Object.values(COLORES), '#ffffff']
    for (let i = 0; i < CONFETI; i++) this.confeti.setColorAt(i, new THREE.Color(colores[i % colores.length]))
    this.escena.add(this.confeti)

    this.caja.position.y = calma ? 0 : 9
    this.obs = new ResizeObserver(() => this.medir())
    this.obs.observe(lienzo)
    this.medir()
    this.antes = performance.now()
    this.cuadro = requestAnimationFrame(this.bucle)
  }

  /** Moño de cinta: cuatro lazos, un nudo y dos puntas. */
  private mono(material: THREE.Material, y: number) {
    const g = new THREE.Group()
    const tira = (puntos: THREE.Vector2[], ancho: number) => {
      const pos: number[] = [], idx: number[] = []
      puntos.forEach((p, i) => {
        pos.push(p.x, p.y, -ancho / 2, p.x, p.y, ancho / 2)
        if (i) idx.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i)
      })
      const b = new THREE.BufferGeometry()
      b.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
      b.setIndex(idx)
      b.computeVertexNormals()
      return new THREE.Mesh(b, material)
    }
    const lazo = (largo: number, alto: number) =>
      tira(Array.from({ length: 33 }, (_, i) => new THREE.Vector2(Math.sin((Math.PI * i) / 32) * largo, Math.sin((2 * Math.PI * i) / 32) * alto)), 0.34)
    ;[[0.98, 0.3, 0.42, 0.35], [0.98, 0.3, 0.42, Math.PI + 0.35], [0.74, 0.26, 0.85, Math.PI / 2 + 0.35], [0.74, 0.26, 0.85, -Math.PI / 2 + 0.35]].forEach(
      ([largo, alto, sube, vuelta]) => {
        const eje = new THREE.Group()
        const l = lazo(largo, alto)
        l.rotation.z = sube
        eje.rotation.y = vuelta
        eje.add(l)
        g.add(eje)
      },
    )
    for (const v of [0.9, Math.PI + 0.9]) {
      const punta = tira(Array.from({ length: 12 }, (_, i) => new THREE.Vector2(i * 0.085, 0.1 * Math.sin(i * 0.75) + 0.05)), 0.26)
      punta.rotation.y = v
      g.add(punta)
    }
    const nudo = new THREE.Mesh(new THREE.SphereGeometry(0.21, 20, 14), material)
    nudo.scale.y = 0.8
    nudo.position.y = 0.12
    g.add(nudo)
    g.position.y = y
    return g
  }

  private medir() {
    const w = this.lienzo.clientWidth, h = this.lienzo.clientHeight
    if (!w || !h) return
    this.r.setSize(w, h, false)
    this.camara.aspect = w / h
    this.distancia = Math.min(15, Math.max(8.5, 3.9 / (2 * Math.tan((35 * Math.PI) / 360) * this.camara.aspect)))
    this.camara.updateProjectionMatrix()
  }

  private anima(dur: number, paso: (k: number) => void) {
    return new Promise<void>((fin) => this.tweens.push({ t: 0, dur, paso, fin }))
  }

  private bucle = (t: number) => {
    if (this.muerta) return
    this.cuadro = requestAnimationFrame(this.bucle)
    const dt = Math.min(0.05, (t - this.antes) / 1000)
    this.antes = t
    this.reloj += dt
    for (const w of [...this.tweens]) {
      w.t = Math.min(1, w.t + dt / w.dur)
      w.paso(w.t)
      if (w.t === 1) {
        this.tweens.splice(this.tweens.indexOf(w), 1)
        w.fin()
      }
    }
    this.temblor = Math.max(this.temblorBase, this.temblor - dt * 0.35)
    const s = this.calma ? 0 : this.temblor
    this.caja.rotation.y += dt * this.giro
    this.caja.rotation.z = Math.sin(this.reloj * 47) * s
    this.caja.rotation.x = Math.sin(this.reloj * 39 + 1) * s * 0.7
    this.caja.position.x = Math.sin(this.reloj * 53) * s * 0.35
    const flota = this.calma ? 0 : Math.sin(this.reloj * 2.1) * 0.1 * this.flota
    this.tapa.rotation.z = this.tapa.userData.vuela ? this.tapa.rotation.z : Math.sin(this.reloj * 41) * s * 0.6
    const altura = this.caja.position.y
    this.sombra.scale.setScalar(Math.max(0.3, 1 - altura * 0.16))
    this.sombra.material.opacity = Math.max(0, 1 - altura * 0.2)
    if (this.confeti.visible) this.moverConfeti(dt)
    this.camara.position.set(Math.sin(this.reloj * 60) * s * 0.4, 3.4 + flota, this.distancia)
    this.camara.lookAt(0, 1.35 + flota, 0)
    this.r.render(this.escena, this.camara)
    // Con el cupón entregado y el confeti caído no queda nada que mover: descansa la batería.
    if (this.entregado && this.reloj - this.entregado > 2) cancelAnimationFrame(this.cuadro)
  }

  private moverConfeti(dt: number) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Vector3()
    this.trozos.forEach((c, i) => {
      c.v.y -= 7.5 * dt
      c.v.multiplyScalar(1 - 1.15 * dt)
      c.p.addScaledVector(c.v, dt)
      c.r.x += c.w.x * dt
      c.r.y += c.w.y * dt
      c.r.z += c.w.z * dt
      this.confeti.setMatrixAt(i, m.compose(c.p, q.setFromEuler(c.r), e.setScalar(c.s)))
    })
    this.confeti.instanceMatrix.needsUpdate = true
  }

  private estallar() {
    this.trozos = Array.from({ length: CONFETI }, () => {
      const a = Math.random() * Math.PI * 2, f = 1 + Math.random() * 4.2
      return {
        p: new THREE.Vector3(0, 1.2, 0),
        v: new THREE.Vector3(Math.cos(a) * f, 6 + Math.random() * 8, Math.sin(a) * f),
        r: new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6),
        w: new THREE.Vector3(Math.random() * 12 - 6, Math.random() * 12 - 6, Math.random() * 12 - 6),
        s: 0.6 + Math.random() * 0.8,
      }
    })
    this.confeti.visible = true
  }

  async entrar() {
    if (!this.calma) await this.anima(1.1, (k) => (this.caja.position.y = 9 * (1 - rebote(k))))
    this.flota = 1
  }

  /** Cada toque lo sacude más y deja escapar más luz. */
  golpear(n: number) {
    this.temblor = 0.07 + n * 0.05
    this.temblorBase = n * 0.012
    this.giro = 0.35 + n * 0.7
    this.luz.intensity = n * 9
    if (this.calma) return
    void this.anima(0.42, (k) => {
      const b = Math.sin(k * Math.PI)
      this.caja.position.y = b * 0.28 * n
      this.caja.scale.set(1 + b * 0.07, 1 - b * 0.1 * Math.cos(k * 9), 1 + b * 0.07)
      this.tapa.position.y = ALTO - 0.05 + b * 0.12 * n
    })
  }

  /** Mientras llega la respuesta del servidor, la caja aguanta las ganas de abrirse. */
  esperar() {
    this.temblorBase = 0.05
  }

  calmar() {
    this.temblorBase = 0
    this.giro = 0.35
    this.luz.intensity = 0
  }

  private ponerCupon(frente: HTMLCanvasElement) {
    const t = new THREE.CanvasTexture(frente)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.5 })
    const g = new THREE.PlaneGeometry(2.6, 1.55)
    const c = new THREE.Group()
    const atras = new THREE.Mesh(g, m)
    atras.rotation.y = Math.PI
    atras.position.z = -0.01
    c.add(new THREE.Mesh(g, m), atras)
    c.scale.setScalar(0.01)
    this.escena.add(c)
    return (this.cupon = c)
  }

  async abrir(frente: HTMLCanvasElement, alEstallar: () => void, alPremio: () => void) {
    const cupon = this.ponerCupon(frente)
    if (this.calma) {
      alEstallar()
      await this.anima(0.5, (k) => {
        this.tapa.position.y = ALTO + k * 1.2
        cupon.position.set(0, 1 + k * 1.4, 1.5)
        cupon.scale.setScalar(Math.max(0.01, suave(k)))
      })
      alPremio()
      return
    }

    // Toma impulso…
    await this.anima(0.32, (k) => this.caja.scale.set(1 + 0.16 * suave(k), 1 - 0.3 * suave(k), 1 + 0.16 * suave(k)))
    // …salta girando como trompo…
    this.temblorBase = this.temblor = 0
    this.giro = 0
    const r0 = this.caja.rotation.y
    const r1 = Math.ceil(r0 / (Math.PI * 2)) * Math.PI * 2 + Math.PI * 8 + Math.PI / 5
    await this.anima(1.15, (k) => {
      this.caja.rotation.y = r0 + (r1 - r0) * suave(k)
      this.caja.position.y = Math.sin(k * Math.PI) * 2.1
      const e = Math.sin(k * Math.PI)
      this.caja.scale.set(1.16 - 0.16 * Math.min(1, k * 4) - e * 0.06, 0.7 + 0.3 * Math.min(1, k * 4) + e * 0.12, 1.16 - 0.16 * Math.min(1, k * 4) - e * 0.06)
      this.luz.intensity = 18 + k * 30
    })
    this.caja.scale.setScalar(1)

    // …y al caer se desarma: vuela la tapa y se abren las cuatro paredes.
    alEstallar()
    this.temblor = 0.16
    this.estallar()
    this.tapa.userData.vuela = true
    void this.anima(0.7, (k) => (this.luz.intensity = 48 - 43 * suave(k)))
    void this.anima(1.5, (k) => {
      this.tapa.position.set(k * 1.8, ALTO + suave(k) * 9, -k * 2.5)
      this.tapa.rotation.set(k * 7, k * 5, k * 4)
    }).then(() => (this.tapa.visible = false))
    void this.anima(1, (k) => this.paredes.forEach((p, i) => (p.rotation.x = (Math.PI / 2) * rebote(Math.min(1, k * (1 + i * 0.08))))))
    void this.anima(0.5, (k) => {
      this.haz.material.opacity = suave(k)
      this.haz.scale.set(0.4 + 0.6 * suave(k), suave(k), 0.4 + 0.6 * suave(k))
      this.haz.position.y = 3.5 * suave(k) + 0.1
    })

    // El cupón sube dando vueltas y se viene a la cámara.
    await this.anima(1.7, (k) => {
      const s = suave(k)
      cupon.scale.setScalar(Math.max(0.01, 0.95 * Math.min(1, resorte(Math.min(1, k * 1.6)))))
      cupon.position.set(0, 0.5 + 2.2 * s, 0.4 + 1.2 * s)
      cupon.rotation.y = Math.PI * 8 * (1 - s)
      cupon.rotation.z = Math.sin(k * Math.PI * 2) * 0.12
    })
    alPremio()
    void this.anima(0.6, (k) => (this.haz.material.opacity = 1 - 0.65 * k))
    await this.anima(0.45, (k) => cupon.scale.setScalar(0.95 + Math.sin(k * Math.PI) * 0.16))
  }

  /** El cupón de verdad (HTML) toma el lugar del 3D. */
  async soltarCupon() {
    const c = this.cupon
    if (!c) return
    await this.anima(0.25, (k) => c.scale.setScalar(Math.max(0.01, 0.95 * (1 - acelera(k)))))
    c.visible = false
    this.entregado = this.reloj
  }

  liberar() {
    this.muerta = true
    cancelAnimationFrame(this.cuadro)
    this.obs.disconnect()
    this.escena.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return
      o.geometry.dispose()
      for (const m of [o.material].flat() as THREE.MeshStandardMaterial[]) {
        m.map?.dispose()
        m.dispose()
      }
    })
    this.confeti.dispose()
    this.escena.environment?.dispose()
    this.r.dispose()
  }
}
