'use client'

let ctx: AudioContext | undefined

function audio() {
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
    return ctx
  } catch {
    return undefined
  }
}

function nota(frec: number, en: number, dur: number, tipo: OscillatorType = 'triangle', vol = 0.18, hasta = frec) {
  const a = audio()
  if (!a) return
  const t = a.currentTime + en
  const o = a.createOscillator()
  const g = a.createGain()
  o.type = tipo
  o.frequency.setValueAtTime(frec, t)
  o.frequency.exponentialRampToValueAtTime(hasta, t + dur)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + 0.015)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(a.destination)
  o.start(t)
  o.stop(t + dur + 0.02)
}

const vibrar = (p: number | number[]) => navigator.vibrate?.(p)

export function sonarGolpe(n: number) {
  nota(150 + n * 40, 0, 0.18, 'sine', 0.35, 60)
  nota(520 * 1.25 ** n, 0.02, 0.22)
  vibrar(25 + n * 20)
}

export function sonarSubida() {
  nota(220, 0, 1.1, 'sawtooth', 0.05, 1400)
}

export function sonarExplosion() {
  const a = audio()
  if (a) {
    const largo = a.sampleRate * 0.5
    const b = a.createBuffer(1, largo, a.sampleRate)
    const d = b.getChannelData(0)
    for (let i = 0; i < largo; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / largo) ** 3
    const s = a.createBufferSource()
    const g = a.createGain()
    g.gain.value = 0.25
    s.buffer = b
    s.connect(g).connect(a.destination)
    s.start()
  }
  nota(110, 0, 0.5, 'sine', 0.4, 40)
  ;[523, 659, 784, 1047, 1319, 1568].forEach((f, i) => nota(f, 0.08 + i * 0.08, 0.5))
  vibrar([60, 40, 120])
}

export function sonarPremio() {
  ;[784, 1047, 1319].forEach((f) => nota(f, 0, 0.9, 'triangle', 0.12))
  nota(2093, 0.12, 0.8, 'sine', 0.08)
}
