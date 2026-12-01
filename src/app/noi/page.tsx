/**
 * noi/page.tsx
 * author: BM 2026
 */

'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import WhatsAppWidget from '@/components/WhatsAppWidget'

const SITE_URL = 'https://proarh4d.ro'
const SITE_TITLE = 'proarh4d.ro | Birou de proiectare arhitecturala Dambovita. Arhitect Bogdan Sotingeanu.'
const SITE_TEXT = 'Proiectare arhitecturala. Arh. Bogdan Sotingeanu. Targoviste, Dambovita. Romania'

const PHONE_DISPLAY = '+40 743 193 627'
const PHONE_TEL = '+40743193627'
const PHONE_WA = '40743193627'

const MANIFEST =
  'Fiecare linie trasată în biroul nostru de proiectare are un scop definit. Nu construim doar structuri, ci modelăm experiențe umane, lumină naturală și volume geometrice pure.'
const MANIFEST_WORDS = MANIFEST.split(' ')

const PILLARS = [
  { n: '01', label: 'Filosofie', text: 'Sustenabilitate prin detalii premium și materiale brute, atemporale.' },
  { n: '02', label: 'Abordare', text: 'Proiectare integrată de la primele schițe conceptuale până la managementul execuției.' },
  { n: '03', label: 'Echipa', text: 'Specialiști, designeri de interior și ingineri uniți de aceeași viziune riguroasă.' },
]

const STEPS = [
  { n: '01', title: 'Schiță și concept', text: 'Pornim de la primele schițe conceptuale: lumină, volum și felul în care va fi trăit spațiul.' },
  { n: '02', title: 'Proiectare', text: 'Spații civile și industriale, proiectate integrat, cu detalii premium și materiale atemporale.' },
  { n: '03', title: 'Execuție', text: 'Rămânem alături de proiect până la managementul execuției.' },
]

const SECTIONS = [
  { id: 'start', label: 'Start' },
  { id: 'manifest', label: 'Manifest' },
  { id: 'principii', label: 'Principii' },
  { id: 'proces', label: 'Proces' },
  { id: 'contact', label: 'Contact' },
]

/* ── numărător animat, pornește când intră în ecran ── */
function Counter({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [val, setVal] = useState(0)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        io.disconnect()
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          setVal(to)
          return
        }
        const start = performance.now()
        const dur = 1400
        const tick = (t: number) => {
          const k = Math.min(1, (t - start) / dur)
          setVal(Math.round(to * (1 - Math.pow(1 - k, 3))))
          if (k < 1) requestAnimationFrame(tick)
        }
        requestAnimationFrame(tick)
      },
      { threshold: 0.5 }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [to])

  return <span ref={ref}>{val}</span>
}

export default function AboutPage() {
  const [mounted, setMounted] = useState(false)
  const [copied, setCopied] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [cardDataUrl, setCardDataUrl] = useState<string | null>(null)
  const [lit, setLit] = useState(0)
  const [activeSec, setActiveSec] = useState('start')
  const [productCount, setProductCount] = useState<number | null>(null)

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const barRef = useRef<HTMLDivElement>(null)
  const artRef = useRef<HTMLDivElement>(null)
  const manifestRef = useRef<HTMLParagraphElement>(null)
  const tlRef = useRef<HTMLDivElement>(null)
  const fillRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 50)
    return () => clearTimeout(t)
  }, [])

  /* ── număr real de produse active (apare doar dacă > 0) ── */
  useEffect(() => {
    createClient()
      .from('products')
      .select('id', { count: 'exact', head: true })
      .eq('activ', true)
      .then(({ count }) => {
        if (typeof count === 'number' && count > 0) setProductCount(count)
      })
  }, [])

  /* ── apariție la scroll ── */
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>('[data-reveal]')
    if (!('IntersectionObserver' in window)) {
      els.forEach((e) => e.classList.add('in'))
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add('in')
            io.unobserve(en.target)
          }
        })
      },
      { threshold: 0.15 }
    )
    els.forEach((e) => io.observe(e))
    return () => io.disconnect()
  }, [])

  /* ── secțiunea activă (puncte de navigare) ── */
  useEffect(() => {
    const els = SECTIONS.map((s) => document.getElementById(s.id)).filter(Boolean) as HTMLElement[]
    if (!els.length || !('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) setActiveSec(en.target.id)
        })
      },
      { rootMargin: '-45% 0px -45% 0px' }
    )
    els.forEach((e) => io.observe(e))
    return () => io.disconnect()
  }, [])

  /* ── efecte legate de scroll: bară de progres, paralaxă, cuvinte, timeline ── */
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0

    const update = () => {
      raf = 0
      const vh = window.innerHeight
      const y = window.scrollY
      const max = document.documentElement.scrollHeight - vh

      if (barRef.current) barRef.current.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`

      if (!reduce && artRef.current && y < vh * 1.5) {
        artRef.current.style.transform = `translate3d(0, ${y * 0.12}px, 0)`
      }

      if (manifestRef.current) {
        const r = manifestRef.current.getBoundingClientRect()
        const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.25)))
        const n = Math.round(p * MANIFEST_WORDS.length)
        setLit((prev) => (prev === n ? prev : n))
      }

      if (tlRef.current && fillRef.current) {
        const r = tlRef.current.getBoundingClientRect()
        const p = Math.min(1, Math.max(0, (vh * 0.7 - r.top) / r.height))
        fillRef.current.style.height = `${p * 100}%`
        tlRef.current.querySelectorAll<HTMLElement>('.tl-item').forEach((el) => {
          el.classList.toggle('act', el.getBoundingClientRect().top < vh * 0.7)
        })
      }
    }

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [])

  const goTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const spot = (e: React.MouseEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`)
    e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`)
  }

  // ── generează cardul de share pe <canvas> ──
  const drawCard = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return null
    const ctx = canvas.getContext('2d')
    if (!ctx) return null

    const W = canvas.width
    const H = canvas.height

    ctx.fillStyle = '#0c0c0c'
    ctx.fillRect(0, 0, W, H)
    const grad = ctx.createRadialGradient(W * 0.18, H * 0.22, 0, W * 0.18, H * 0.22, W * 0.85)
    grad.addColorStop(0, 'rgba(226,179,110,0.12)')
    grad.addColorStop(1, 'rgba(12,12,12,0)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, W, H)

    ctx.strokeStyle = 'rgba(255,255,255,0.045)'
    ctx.lineWidth = 1
    for (let x = 0; x <= W; x += 60) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, H)
      ctx.stroke()
    }
    for (let y = 0; y <= H; y += 60) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(W, y)
      ctx.stroke()
    }

    ctx.strokeStyle = 'rgba(226,179,110,0.4)'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(W - 280, H - 70)
    ctx.lineTo(W - 170, H - 230)
    ctx.lineTo(W - 60, H - 70)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(W - 230, H - 70)
    ctx.lineTo(W - 230, H - 150)
    ctx.moveTo(W - 100, H - 70)
    ctx.lineTo(W - 100, H - 150)
    ctx.stroke()

    ctx.strokeStyle = 'rgba(226,179,110,0.25)'
    ctx.lineWidth = 1
    ctx.strokeRect(20, 20, W - 40, H - 40)

    const marginX = 72

    ctx.fillStyle = '#e2b36e'
    ctx.font = '600 19px "DM Mono", monospace'
    ctx.textBaseline = 'alphabetic'
    ctx.fillText('M A N I F E S T U L   N O S T R U', marginX, 118)

    ctx.fillStyle = '#ffffff'
    ctx.font = '400 74px "Playfair Display", Georgia, serif'
    ctx.fillText('Arhitectură cu', marginX, 226)
    ctx.fillStyle = '#e2b36e'
    ctx.font = 'italic 400 74px "Playfair Display", Georgia, serif'
    ctx.fillText('sens.', marginX, 310)

    ctx.fillStyle = 'rgba(225,225,225,0.85)'
    ctx.font = '400 21px "DM Mono", monospace'
    const words = 'Modelăm experiențe umane, lumină naturală și volume geometrice pure.'.split(' ')
    let line = ''
    let curY = 390
    const lineHeight = 32
    const maxWidth = 680
    for (let n = 0; n < words.length; n++) {
      const testLine = line + words[n] + ' '
      if (ctx.measureText(testLine).width > maxWidth && n > 0) {
        ctx.fillText(line, marginX, curY)
        line = words[n] + ' '
        curY += lineHeight
      } else {
        line = testLine
      }
    }
    ctx.fillText(line, marginX, curY)

    ctx.fillStyle = '#e2b36e'
    ctx.font = '600 19px "DM Mono", monospace'
    ctx.fillText('PROARH.4D', marginX, H - 56)
    ctx.fillStyle = 'rgba(255,255,255,0.5)'
    ctx.font = '400 17px "DM Mono", monospace'
    ctx.fillText('proarh4d.ro', marginX, H - 30)

    return canvas.toDataURL('image/png')
  }, [])

  useEffect(() => {
    const run = () => {
      const url = drawCard()
      if (url) setCardDataUrl(url)
    }
    run()
    // redesenăm după încărcarea fonturilor, ca să apară fontul corect în card
    document.fonts?.ready.then(run)
  }, [drawCard])

  useEffect(() => {
    if (!shareOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShareOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [shareOpen])

  async function handleNativeShare() {
    try {
      let filesToShare: File[] | undefined

      if (cardDataUrl) {
        try {
          const res = await fetch(cardDataUrl)
          const blob = await res.blob()
          const file = new File([blob], 'proarh4d-arhitectura-cu-sens.png', { type: 'image/png' })
          if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
            filesToShare = [file]
          }
        } catch {
          // dacă imaginea nu poate fi atașată, continuăm doar cu linkul
        }
      }

      if (navigator.share) {
        await navigator.share({
          title: SITE_TITLE,
          text: SITE_TEXT,
          url: SITE_URL,
          ...(filesToShare ? { files: filesToShare } : {}),
        })
      } else {
        await handleCopyLink()
      }
    } catch {
      // share anulat de utilizator
    }
  }

  async function handleCopyLink() {
    await navigator.clipboard.writeText(SITE_URL)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  function handleDownload() {
    if (!cardDataUrl) return
    const a = document.createElement('a')
    a.href = cardDataUrl
    a.download = 'proarh4d-arhitectura-cu-sens.png'
    document.body.appendChild(a)
    a.click()
    a.remove()
  }

  const shareText = encodeURIComponent(`${SITE_TITLE} — ${SITE_TEXT}`)
  const shareUrlEnc = encodeURIComponent(SITE_URL)

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Playfair+Display:ital,wght@0,400;0,700;1,400&display=swap');

        .a-root *,.a-root *::before,.a-root *::after{box-sizing:border-box}
        .a-root{min-height:100vh;background:#0c0c0c;font-family:'DM Mono',monospace;color:#e0e0e0;position:relative;overflow-x:hidden}
        .a-ambient{position:fixed;inset:0;pointer-events:none;z-index:0;background:radial-gradient(ellipse 80% 50% at 15% 20%,rgba(226,179,110,0.07) 0%,transparent 60%),radial-gradient(ellipse 60% 60% at 85% 80%,rgba(140,120,90,0.05) 0%,transparent 60%)}
        .a-grid{position:fixed;inset:0;pointer-events:none;z-index:0;background-image:linear-gradient(rgba(255,255,255,0.015) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.015) 1px,transparent 1px);background-size:80px 80px}

        /* bară de progres */
        .a-progress{position:fixed;top:0;left:0;right:0;height:3px;z-index:90;background:transparent;pointer-events:none}
        .a-progress i{display:block;height:100%;background:linear-gradient(90deg,#c59653,#e2b36e);transform-origin:left;transform:scaleX(0)}

        /* puncte de navigare */
        .a-dots{position:fixed;right:22px;top:50%;transform:translateY(-50%);z-index:80;display:none;flex-direction:column;gap:14px}
        @media(min-width:1000px){.a-dots{display:flex}}
        .a-dot{position:relative;width:11px;height:11px;border-radius:50%;border:1px solid rgba(226,179,110,0.6);background:transparent;padding:0;cursor:pointer;transition:all .3s}
        .a-dot.on{background:#e2b36e;transform:scale(1.25)}
        .a-dot span{position:absolute;right:22px;top:50%;transform:translateY(-50%);white-space:nowrap;font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:#e2b36e;opacity:0;pointer-events:none;transition:opacity .2s}
        .a-dot:hover span{opacity:1}

        /* apariție la scroll */
        [data-reveal]{opacity:0;transform:translateY(30px);transition:opacity .8s ease,transform .8s cubic-bezier(.16,1,.3,1);transition-delay:var(--d,0s)}
        [data-reveal].in{opacity:1;transform:none}

        .a-page{position:relative;z-index:1}
        .a-sec{max-width:1100px;margin:0 auto;padding:110px 40px}
        .a-eyebrow{font-size:11px;letter-spacing:0.35em;text-transform:uppercase;color:#e2b36e;margin-bottom:18px;display:flex;align-items:center;gap:12px}
        .a-eyebrow::before{content:'';width:28px;height:1px;background:linear-gradient(to right,rgba(226,179,110,0.6),transparent)}
        .a-h2{font-family:'Playfair Display',serif;font-size:clamp(28px,4vw,44px);font-weight:400;line-height:1.15;color:#fff;letter-spacing:-0.01em;margin:0 0 40px}
        .a-h2 em{font-style:italic;color:#e2b36e}

        /* hero */
        .a-hero{min-height:100vh;max-width:1100px;margin:0 auto;padding:130px 40px 60px;display:grid;grid-template-columns:1.1fr .9fr;gap:40px;align-items:center;opacity:0;transform:translateY(20px);transition:opacity .8s ease,transform .8s ease}
        .a-hero.ready{opacity:1;transform:none}
        .a-title{font-family:'Playfair Display',serif;font-size:clamp(36px,6vw,64px);font-weight:400;line-height:1.1;color:#fff;letter-spacing:-0.015em;margin:0 0 28px}
        .a-title em{display:block;font-style:italic;color:#e2b36e;font-weight:400}
        .a-lead{font-size:15px;line-height:1.85;color:rgba(225,225,225,0.85);max-width:520px;margin:0 0 36px}
        .a-art{width:100%;max-width:420px;justify-self:center;will-change:transform}
        .a-art svg{width:100%;height:auto;display:block}
        .draw{fill:none;stroke:#e2b36e;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1;stroke-dashoffset:1;animation:draw 1.8s ease forwards}
        .draw.dim{stroke:rgba(255,255,255,0.35);stroke-width:1}
        @keyframes draw{to{stroke-dashoffset:0}}
        .a-scroll{display:inline-flex;align-items:center;gap:14px;margin-top:44px;font-size:11px;letter-spacing:.28em;text-transform:uppercase;color:rgba(255,255,255,.5);background:none;border:none;padding:0;cursor:pointer;font-family:inherit}
        .a-scroll i{display:block;width:1px;height:38px;background:linear-gradient(#e2b36e,transparent);animation:pulse 2s ease-in-out infinite}
        @keyframes pulse{0%,100%{opacity:.3;transform:scaleY(.6);transform-origin:top}50%{opacity:1;transform:scaleY(1);transform-origin:top}}
        @media(max-width:860px){.a-hero{grid-template-columns:1fr;padding:110px 22px 40px;min-height:auto}.a-art{max-width:300px;margin-top:10px}.a-sec{padding:80px 22px}}

        /* manifest, cuvinte care se aprind la scroll */
        .a-manifest{font-family:'Playfair Display',serif;font-size:clamp(24px,3.6vw,40px);line-height:1.35;color:#fff;margin:0}
        .a-w{opacity:.2;transition:opacity .35s ease;display:inline}
        .a-w.on{opacity:1}

        /* carduri cu lumină la mouse */
        .a-cards{display:grid;grid-template-columns:repeat(3,1fr);gap:20px}
        @media(max-width:860px){.a-cards{grid-template-columns:1fr}}
        .a-card{position:relative;overflow:hidden;border:1px solid rgba(255,255,255,0.1);background:rgba(255,255,255,0.02);padding:30px 28px 34px;transition:border-color .3s,transform .3s}
        .a-card::before{content:'';position:absolute;inset:0;background:radial-gradient(280px circle at var(--mx,50%) var(--my,50%),rgba(226,179,110,0.15),transparent 70%);opacity:0;transition:opacity .3s;pointer-events:none}
        .a-card:hover{border-color:rgba(226,179,110,0.45);transform:translateY(-4px)}
        .a-card:hover::before{opacity:1}
        .a-card-n{font-family:'Playfair Display',serif;font-size:42px;color:rgba(226,179,110,0.35);line-height:1;margin-bottom:22px}
        .a-card-l{font-size:11px;letter-spacing:.24em;text-transform:uppercase;color:#e2b36e;margin-bottom:12px}
        .a-card-t{font-size:14px;line-height:1.75;color:rgba(255,255,255,0.75);margin:0}

        /* timeline */
        .tl{position:relative;padding-left:44px;max-width:680px}
        .tl-line{position:absolute;left:11px;top:6px;bottom:6px;width:1px;background:rgba(255,255,255,0.12)}
        .tl-line i{display:block;width:100%;height:0;background:#e2b36e}
        .tl-item{position:relative;padding-bottom:56px}
        .tl-item:last-child{padding-bottom:0}
        .tl-dot{position:absolute;left:-40px;top:4px;width:15px;height:15px;border-radius:50%;border:1px solid #e2b36e;background:#0c0c0c;transition:background .4s,box-shadow .4s}
        .tl-item.act .tl-dot{background:#e2b36e;box-shadow:0 0 0 6px rgba(226,179,110,0.15)}
        .tl-n{font-size:11px;letter-spacing:.24em;color:#e2b36e;margin-bottom:8px}
        .tl-h{font-family:'Playfair Display',serif;font-size:26px;color:#fff;margin:0 0 10px;font-weight:400}
        .tl-t{font-size:14px;line-height:1.75;color:rgba(255,255,255,0.7);margin:0}

        /* cifre */
        .a-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:1px;background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.1);margin-top:64px}
        .a-stat{background:#0c0c0c;padding:30px 26px}
        .a-stat b{display:block;font-family:'Playfair Display',serif;font-weight:400;font-size:40px;color:#e2b36e;line-height:1.1;margin-bottom:8px}
        .a-stat span{font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:rgba(255,255,255,.55)}
        .a-stat a{color:inherit;text-decoration:none}
        .a-stat a:hover{color:#fff}

        /* contact + butoane */
        .a-big{font-family:'Playfair Display',serif;font-size:clamp(30px,5vw,56px);color:#fff;line-height:1.15;margin:0 0 20px;font-weight:400}
        .a-big em{color:#e2b36e}
        .a-phone{display:inline-block;font-size:clamp(20px,3vw,30px);color:#fff;text-decoration:none;border-bottom:1px solid rgba(226,179,110,.5);padding-bottom:4px;margin-bottom:36px;transition:color .2s,border-color .2s}
        .a-phone:hover{color:#e2b36e;border-color:#e2b36e}
        .a-cta-row{display:flex;align-items:center;flex-wrap:wrap;gap:16px}
        .a-btn-submit{display:inline-flex;align-items:center;gap:18px;background:none;border:1px solid rgba(226,179,110,0.5);color:#e2b36e;cursor:pointer;padding:15px 28px;font-family:'DM Mono',monospace;font-size:11px;letter-spacing:0.26em;text-transform:uppercase;transition:all 0.25s;position:relative;overflow:hidden;text-decoration:none}
        .a-btn-submit::before{content:'';position:absolute;inset:0;background:rgba(226,179,110,0.1);transform:translateX(-101%);transition:transform 0.35s ease}
        .a-btn-submit:hover{border-color:#e2b36e;color:#fff}
        .a-btn-submit:hover::before{transform:translateX(0)}
        .a-btn-share{display:inline-flex;align-items:center;gap:10px;background:none;border:1px solid rgba(255,255,255,0.15);color:rgba(255,255,255,0.65);cursor:pointer;padding:15px 24px;font-family:'DM Mono',monospace;font-size:11px;letter-spacing:0.22em;text-transform:uppercase;transition:all 0.25s;text-decoration:none}
        .a-btn-share:hover{border-color:rgba(255,255,255,0.4);color:#fff}
        .a-btn-arrow{width:22px;height:1px;background:#e2b36e;position:relative;transition:width 0.25s}
        .a-btn-arrow::after{content:'';position:absolute;right:-1px;top:-3px;width:7px;height:7px;border-top:1px solid #e2b36e;border-right:1px solid #e2b36e;transform:rotate(45deg)}
        .a-btn-submit:hover .a-btn-arrow{width:32px;background:#fff}
        .a-btn-submit:hover .a-btn-arrow::after{border-color:#fff}
        .a-links{display:flex;justify-content:space-between;margin-top:70px;padding-top:22px;border-top:1px solid rgba(255,255,255,0.15)}
        .a-link{font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:rgba(255,255,255,0.55);text-decoration:none;transition:color 0.2s}
        .a-link:hover{color:#fff}

        /* ── panou de share cu card generat ── */
        .a-share-backdrop{position:fixed;inset:0;z-index:100;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(0,0,0,0.78);backdrop-filter:blur(8px);opacity:0;pointer-events:none;transition:opacity .3s ease}
        .a-share-backdrop.open{opacity:1;pointer-events:auto}
        .a-share-panel{position:relative;width:100%;max-width:460px;background:#101010;border:1px solid rgba(226,179,110,0.25);padding:24px;transform:scale(.95) translateY(14px);opacity:0;transition:transform .4s cubic-bezier(.16,1,.3,1),opacity .4s ease}
        .a-share-backdrop.open .a-share-panel{transform:scale(1) translateY(0);opacity:1}
        .a-share-close{position:absolute;top:14px;right:14px;width:28px;height:28px;display:flex;align-items:center;justify-content:center;background:none;border:1px solid rgba(255,255,255,.15);color:rgba(255,255,255,.6);cursor:pointer;font-size:12px;transition:.2s}
        .a-share-close:hover{color:#fff;border-color:rgba(255,255,255,.4);transform:rotate(90deg)}
        .a-share-eyebrow{font-size:11px;letter-spacing:.26em;text-transform:uppercase;color:#e2b36e;margin-bottom:14px}
        .a-card-preview{width:100%;aspect-ratio:1200/630;border:1px solid rgba(255,255,255,.08);overflow:hidden;margin-bottom:18px;background:#000}
        .a-card-preview img{width:100%;height:100%;object-fit:cover;display:block}
        .a-share-row{display:flex;gap:10px;margin-bottom:16px}
        .a-share-row .a-btn-submit,.a-share-row .a-btn-share{flex:1;justify-content:center;padding:13px 16px}
        .a-social-row{display:flex;gap:10px;flex-wrap:wrap}
        .a-social-btn{flex:1;min-width:70px;display:flex;align-items:center;justify-content:center;gap:8px;height:40px;border:1px solid rgba(255,255,255,.12);background:none;color:rgba(255,255,255,.65);text-decoration:none;font-family:inherit;font-size:11px;letter-spacing:.14em;text-transform:uppercase;transition:.2s;cursor:pointer}
        .a-social-btn:hover{border-color:#e2b36e;color:#e2b36e}

        @media (prefers-reduced-motion:reduce){
          [data-reveal]{opacity:1;transform:none;transition:none}
          .a-hero{opacity:1;transform:none;transition:none}
          .draw{animation:none;stroke-dashoffset:0}
          .a-scroll i{animation:none}
          .a-w{opacity:1;transition:none}
        }
      `}</style>

      <div className="a-root">
        <div className="a-ambient" />
        <div className="a-grid" />
        <div className="a-progress" aria-hidden="true"><div ref={barRef} style={{ height: '100%' }}><i style={{ display: 'block', height: '100%', background: 'linear-gradient(90deg,#c59653,#e2b36e)' }} /></div></div>
        <Navbar />

        {/* canvas ascuns, folosit pentru generarea cardului de share */}
        <canvas ref={canvasRef} width={1200} height={630} style={{ display: 'none' }} />

        {/* navigare pe secțiuni */}
        <nav className="a-dots" aria-label="Secțiuni pagină">
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`a-dot${activeSec === s.id ? ' on' : ''}`}
              onClick={() => goTo(s.id)}
              aria-label={s.label}
              aria-current={activeSec === s.id ? 'true' : undefined}
            >
              <span>{s.label}</span>
            </button>
          ))}
        </nav>

        <main className="a-page">
          {/* ───────── HERO ───────── */}
          <section id="start" className={`a-hero${mounted ? ' ready' : ''}`}>
            <div>
              <div className="a-eyebrow">Manifestul Nostru</div>
              <h1 className="a-title">
                Birou de arhitectură <em>arh. Bogdan Șotîngeanu</em>
              </h1>
              <p className="a-lead">
                Suntem un birou de arhitectură condus de domnul arhitect Bogdan Șotîngeanu, specializat în proiectarea de
                spații civile cât și industriale, cu o viziune unică.
              </p>
              <div className="a-cta-row">
                <Link href="/portofoliu" className="a-btn-submit">
                  <span>Vezi portofoliul</span>
                  <div className="a-btn-arrow" />
                </Link>
                <button type="button" className="a-btn-share" onClick={() => setShareOpen(true)}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M16 6l-4-4-4 4M12 2v13" />
                  </svg>
                  <span>Distribuie</span>
                </button>
              </div>
              <button type="button" className="a-scroll" onClick={() => goTo('manifest')}>
                <i /> Derulează
              </button>
            </div>

            <div className="a-art" ref={artRef} aria-hidden="true">
              <svg viewBox="0 0 400 400">
                <path className="draw dim" pathLength={1} d="M20 340 H380" />
                <path className="draw" pathLength={1} style={{ animationDelay: '.2s' }} d="M70 340 V170 H250 V340" />
                <path className="draw" pathLength={1} style={{ animationDelay: '.7s' }} d="M250 340 V230 H330 V340" />
                <path className="draw" pathLength={1} style={{ animationDelay: '1s' }} d="M55 170 H265" />
                <path className="draw" pathLength={1} style={{ animationDelay: '1.2s' }} d="M100 210 h50 v70 h-50 z" />
                <path className="draw" pathLength={1} style={{ animationDelay: '1.4s' }} d="M170 210 h50 v70 h-50 z" />
                <path className="draw" pathLength={1} style={{ animationDelay: '1.6s' }} d="M275 340 V275 H305 V340" />
                <path className="draw dim" pathLength={1} style={{ animationDelay: '1.8s' }} d="M70 130 H250 M70 122 V138 M250 122 V138" />
                <circle className="draw dim" pathLength={1} style={{ animationDelay: '2s' }} cx="335" cy="100" r="26" />
              </svg>
            </div>
          </section>

          {/* ───────── MANIFEST ───────── */}
          <section id="manifest" className="a-sec">
            <div className="a-eyebrow" data-reveal>Manifest</div>
            <p className="a-manifest" ref={manifestRef}>
              {MANIFEST_WORDS.map((w, i) => (
                <span key={i} className={`a-w${i < lit ? ' on' : ''}`}>
                  {w}{' '}
                </span>
              ))}
            </p>
          </section>

          {/* ───────── PRINCIPII ───────── */}
          <section id="principii" className="a-sec">
            <div className="a-eyebrow" data-reveal>Principii</div>
            <h2 className="a-h2" data-reveal>Cum <em>gândim</em> un proiect.</h2>
            <div className="a-cards">
              {PILLARS.map((p, i) => (
                <article
                  key={p.n}
                  className="a-card"
                  data-reveal
                  style={{ ['--d' as string]: `${i * 0.12}s` }}
                  onMouseMove={spot}
                >
                  <div className="a-card-n">{p.n}</div>
                  <div className="a-card-l">{p.label}</div>
                  <p className="a-card-t">{p.text}</p>
                </article>
              ))}
            </div>
          </section>

          {/* ───────── PROCES ───────── */}
          <section id="proces" className="a-sec">
            <div className="a-eyebrow" data-reveal>Proces</div>
            <h2 className="a-h2" data-reveal>De la schiță la <em>execuție.</em></h2>
            <div className="tl" ref={tlRef}>
              <div className="tl-line"><i ref={fillRef} /></div>
              {STEPS.map((s, i) => (
                <div key={s.n} className="tl-item" data-reveal style={{ ['--d' as string]: `${i * 0.1}s` }}>
                  <span className="tl-dot" />
                  <div className="tl-n">{s.n}</div>
                  <h3 className="tl-h">{s.title}</h3>
                  <p className="tl-t">{s.text}</p>
                </div>
              ))}
            </div>

            <div className="a-stats" data-reveal>
              <div className="a-stat">
                <b>Târgoviște</b>
                <span>Biroul nostru, jud. Dâmbovița</span>
              </div>
              <div className="a-stat">
                <b>Digital</b>
                <span>Colaborare și livrare online</span>
              </div>
              {productCount !== null && (
                <div className="a-stat">
                  <b><Counter to={productCount} /></b>
                  <span><Link href="/shop">Produse digitale în magazin →</Link></span>
                </div>
              )}
            </div>
          </section>

          {/* ───────── CONTACT ───────── */}
          <section id="contact" className="a-sec" style={{ paddingBottom: 60 }}>
            <div className="a-eyebrow" data-reveal>Contact</div>
            <h2 className="a-big" data-reveal>Hai să discutăm <em>proiectul tău.</em></h2>
            <div data-reveal>
              <a className="a-phone" href={`tel:${PHONE_TEL}`}>{PHONE_DISPLAY}</a>
            </div>
            <div className="a-cta-row" data-reveal>
              <a className="a-btn-submit" href={`tel:${PHONE_TEL}`}>
                <span>Sună acum</span>
                <div className="a-btn-arrow" />
              </a>
              <a className="a-btn-share" href={`https://wa.me/${PHONE_WA}`} target="_blank" rel="noopener noreferrer">
                WhatsApp
              </a>
              <Link href="/portofoliu" className="a-btn-share">Portofoliu</Link>
            </div>

            <div className="a-links">
              <Link href="/" className="a-link">← Acasă</Link>
            </div>
          </section>
        </main>

        {/* ── panoul de share cu cardul generat ── */}
        <div className={`a-share-backdrop${shareOpen ? ' open' : ''}`} onClick={() => setShareOpen(false)}>
          <div className="a-share-panel" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="a-share-close" aria-label="Închide" onClick={() => setShareOpen(false)}>
              ✕
            </button>

            <div className="a-share-eyebrow">Cardul tău de distribuire</div>

            <div className="a-card-preview">
              {cardDataUrl && <img src={cardDataUrl} alt="Card proarh4d — Arhitectură cu sens" />}
            </div>

            <div className="a-share-row">
              <button type="button" className="a-btn-submit" onClick={handleNativeShare}>
                <span>Distribuie</span>
                <div className="a-btn-arrow" />
              </button>
              <button type="button" className="a-btn-share" onClick={handleDownload}>
                <span>Descarcă</span>
              </button>
            </div>

            <div className="a-social-row">
              <a className="a-social-btn" href={`https://wa.me/?text=${shareText}%20${shareUrlEnc}`} target="_blank" rel="noopener noreferrer">
                WhatsApp
              </a>
              <a className="a-social-btn" href={`https://www.linkedin.com/sharing/share-offsite/?url=${shareUrlEnc}`} target="_blank" rel="noopener noreferrer">
                LinkedIn
              </a>
              <a className="a-social-btn" href={`https://twitter.com/intent/tweet?text=${shareText}&url=${shareUrlEnc}`} target="_blank" rel="noopener noreferrer">
                X
              </a>
              <button type="button" className="a-social-btn" onClick={handleCopyLink}>
                {copied ? 'Copiat!' : 'Copiază link'}
              </button>
            </div>
          </div>
        </div>

        <WhatsAppWidget />
        <Footer />
      </div>
    </>
  )
}