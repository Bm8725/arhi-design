/**
 * shop/[id]/page.tsx
 */
'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import {
  Share2,
  Check,
  ChevronLeft,
  ChevronRight,
  X,
  Lock,
  Zap,
  FileText,
  Headset,
} from 'lucide-react'

import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import WhatsAppWidget from '@/components/WhatsAppWidget'

function toUrls(v: any): string[] {
  if (!v) return []
  if (typeof v === 'string') {
    const s = v.trim()
    if (s.startsWith('[') || s.startsWith('{')) {
      try { return toUrls(JSON.parse(s)) } catch {}
    }
    return /^https?:\/\//i.test(s) ? [s] : []
  }
  if (Array.isArray(v)) return v.flatMap((x) => toUrls(x))
  if (typeof v === 'object') return toUrls(v.url ?? v.src)
  return []
}

// First image = imagine_url, then the rest from `imagini` (no duplicates)
function collectImages(p: any): string[] {
  return Array.from(new Set([...toUrls(p?.imagine_url), ...toUrls(p?.imagini)]))
}

// Payment methods + trust block (logos drawn with SVG/CSS)
function PaymentBadges() {
  const pill =
    'h-9 px-3 border border-zinc-300 bg-white flex items-center justify-center rounded-[3px]'

  return (
    <div className="mt-6 pt-5 border-t border-zinc-200">
      <p className="flex items-center justify-center gap-2 text-[11px] uppercase tracking-widest text-zinc-500 font-bold mb-3">
        <Lock className="w-3.5 h-3.5 text-[#bfa054]" />
        Secure payment powered by Stripe
      </p>

      <div className="flex flex-wrap justify-center gap-2">
        {/* Visa */}
        <span className={pill} aria-label="Visa">
          <span
            style={{
              color: '#1a1f71',
              fontWeight: 800,
              fontStyle: 'italic',
              fontSize: 15,
              letterSpacing: '-0.02em',
              fontFamily: 'Arial, sans-serif',
            }}
          >
            VISA
          </span>
        </span>

        {/* Mastercard */}
        <span className={pill} aria-label="Mastercard">
          <svg width="34" height="22" viewBox="0 0 34 22" aria-hidden="true">
            <circle cx="12" cy="11" r="9" fill="#eb001b" />
            <circle cx="22" cy="11" r="9" fill="#f79e1b" />
            <path d="M17 3.6a9 9 0 0 1 0 14.8 9 9 0 0 1 0-14.8z" fill="#ff5f00" />
          </svg>
        </span>

        {/* Stripe */}
        <span className={pill} aria-label="Stripe">
          <span style={{ color: '#635bff', fontWeight: 800, fontSize: 14, fontFamily: 'Arial, sans-serif' }}>
            stripe
          </span>
        </span>
      </div>

      <ul className="mt-5 grid grid-cols-1 gap-3 text-[12px] text-zinc-600 font-medium">
        <li className="flex items-start gap-3">
          <Zap className="w-4 h-4 text-[#bfa054] shrink-0 mt-0.5" />
          <span>Instant access to your files right after payment is confirmed.</span>
        </li>
        <li className="flex items-start gap-3">
          <Lock className="w-4 h-4 text-[#bfa054] shrink-0 mt-0.5" />
          <span>Card details are processed by Stripe. We never see or store them.</span>
        </li>

      </ul>

    </div>
  )
}

export default function ProductDetailPage() {
  const supabase = createClient()
  const params = useParams()
  const router = useRouter()

  const id = params?.id ? (Array.isArray(params.id) ? params.id[0] : params.id) : null

  const [product, setProduct] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isInCart, setIsInCart] = useState(false)
  const [copied, setCopied] = useState(false)

  const [images, setImages] = useState<string[]>([])
  const [active, setActive] = useState(0)
  const [lightbox, setLightbox] = useState(false)
  const [touchX, setTouchX] = useState<number | null>(null)

  useEffect(() => {
    if (id && id !== 'null' && id !== 'undefined' && id.length > 10) {
      loadProduct()
      checkIfInCart()
    } else {
      setLoading(false)
      setError('The product ID is missing or the URL is incorrect.')
    }
  }, [id])

  async function loadProduct() {
    setLoading(true)
    setError(null)
    try {
      const { data, error: supabaseError } = await supabase
        .from('products')
        .select('*')
        .eq('id', id)
        .single()

      if (supabaseError || !data) {
        setError('Product not found.')
        return
      }
      setProduct(data)
      setImages(collectImages(data))
      setActive(0)
    } catch (err) {
      setError('A technical error occurred while loading.')
    } finally {
      setLoading(false)
    }
  }

  const checkIfInCart = () => {
    const savedCart = JSON.parse(localStorage.getItem('digital_cart') || '[]')
    setIsInCart(savedCart.some((item: any) => item.id === id))
  }

  const handleAddToCart = () => {
    if (!product) return
    const savedCart = JSON.parse(localStorage.getItem('digital_cart') || '[]')
    const exists = savedCart.some((item: any) => item.id === product.id)

    if (!exists) {
      const updatedCart = [...savedCart, {
        id: product.id,
        nume: product.nume,
        pret: product.pret,
        imagine_url: product.imagine_url,
        descriere_scurta: product.descriere_scurta,
      }]
      localStorage.setItem('digital_cart', JSON.stringify(updatedCart))
      window.dispatchEvent(new Event('storage'))
      setIsInCart(true)
    } else {
      router.push('/shopping-cart')
    }
  }

  const handleShare = async () => {
    if (!product) return
    const shareData = {
      title: product.nume,
      text: product.descriere_scurta || product.descriere || 'Check out this digital project on Proarh.4d',
      url: window.location.href,
    }

    if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
      try {
        await navigator.share(shareData)
      } catch (err) {
        console.log('Share cancelled:', err)
      }
    } else {
      try {
        await navigator.clipboard.writeText(window.location.href)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      } catch (err) {
        console.error('Could not copy the link', err)
      }
    }
  }

  const prev = () => setActive((i) => (i - 1 + images.length) % images.length)
  const next = () => setActive((i) => (i + 1) % images.length)

  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchX === null) return
    const dx = e.changedTouches[0].clientX - touchX
    if (Math.abs(dx) > 40 && images.length > 1) {
      if (dx > 0) prev()
      else next()
    }
    setTouchX(null)
  }

  // Lightbox: left/right/Esc keys + lock background scroll
  useEffect(() => {
    if (!lightbox) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightbox(false)
      if (e.key === 'ArrowLeft') prev()
      if (e.key === 'ArrowRight') next()
    }
    window.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
    }
  }, [lightbox, images.length])

  // Cart button (same on the page and in the mobile fixed bar)
  const cartButton = (compact = false) =>
    isInCart ? (
      <Link
        href="/shopping-cart"
        className="btn-black-solid"
        style={{ background: '#bfa054', borderColor: '#bfa054', ...(compact ? { padding: 14 } : {}) }}
      >
        View shopping cart →
      </Link>
    ) : (
      <button onClick={handleAddToCart} className="btn-black-solid" style={compact ? { padding: 14 } : undefined}>
        Add to cart
      </button>
    )

  return (
    <div className="bg-[#ffffff] min-h-screen text-[#1a1a1a] font-mono relative">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono&family=Playfair+Display:wght@700&display=swap');

        .product-root { font-family: 'DM Mono', monospace; }
        .font-serif-premium { font-family: 'Playfair Display', serif; }
        .a-ambient {
          position: fixed; inset: 0; pointer-events: none;
          background: radial-gradient(ellipse 80% 50% at 15% 20%, rgba(226,179,110,0.12) 0%, transparent 60%);
          z-index: 0;
        }
        .product-container { position: relative; z-index: 1; }
        .btn-black-solid {
          display: inline-flex; width: 100%; justify-content: center; align-items: center;
          background: #000000; border: 1px solid #000000; color: #ffffff; padding: 18px;
          font-size: 11px; text-transform: uppercase; letter-spacing: 0.25em; font-weight: 700;
          cursor: pointer; transition: all 0.25s ease; text-decoration: none;
        }
        .btn-black-solid:hover { background: #bfa054; border-color: #bfa054; }
        .btn-outline-share {
          display: inline-flex; width: 100%; justify-content: center; align-items: center; gap: 10px;
          background: transparent; border: 2px solid #1a1a1a; color: #1a1a1a; padding: 14px;
          font-size: 11px; text-transform: uppercase; letter-spacing: 0.2em; font-weight: 700;
          cursor: pointer; transition: all 0.25s ease; margin-top: 12px;
        }
        .btn-outline-share:hover { background: #1a1a1a; color: #ffffff; }
      `}</style>

      <div className="a-ambient" />
      <Navbar />

      <div className="product-container max-w-[1100px] mx-auto px-4 sm:px-5 pt-[110px] md:pt-[140px] pb-12 md:pb-20 product-root">

        {loading && (
          <div className="text-center py-28 text-[#bfa054]">
            <div className="w-8 h-8 border-2 border-zinc-200 border-t-[#bfa054] rounded-full mx-auto mb-4 animate-spin" />
            <p className="text-xs uppercase tracking-widest font-bold">Loading project details...</p>
          </div>
        )}

        {error && !loading && (
          <div className="text-center py-24 text-red-500 font-bold">
            <p className="text-lg">{error}</p>
          </div>
        )}

        {product && !loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 items-start">

            {/* GALERIE */}
            <div className="min-w-0">
              <div
                className="relative bg-zinc-50 border-2 border-[#1a1a1a] overflow-hidden flex items-center justify-center md:h-[480px] cursor-zoom-in"
                onClick={() => images.length && setLightbox(true)}
                onTouchStart={(e) => setTouchX(e.touches[0].clientX)}
                onTouchEnd={onTouchEnd}
              >
                {images.length ? (
                  <img
                    src={images[active]}
                    alt={product.nume}
                    className="block w-full h-auto max-h-[70vh] object-contain md:max-h-none md:h-full md:object-cover"
                  />
                ) : (
                  <div className="flex items-center justify-center w-full h-64 md:h-full text-zinc-400 text-xs font-bold uppercase tracking-wider">
                    No image available
                  </div>
                )}

                {images.length > 1 && (
                  <>
                    <button
                      onClick={(e) => { e.stopPropagation(); prev() }}
                      aria-label="Previous image"
                      className="absolute left-2 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center bg-white/90 border-2 border-[#1a1a1a] hover:bg-[#bfa054]"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); next() }}
                      aria-label="Next image"
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center bg-white/90 border-2 border-[#1a1a1a] hover:bg-[#bfa054]"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                    <span className="absolute bottom-2 right-2 bg-black text-white text-[11px] px-2 py-1 font-bold tracking-widest">
                      {active + 1} / {images.length}
                    </span>
                  </>
                )}
              </div>

              {images.length > 1 && (
                <div className="flex gap-2 mt-3 overflow-x-auto pb-1">
                  {images.map((src, i) => (
                    <button
                      key={src}
                      onClick={() => setActive(i)}
                      aria-label={`Image ${i + 1}`}
                      className={`shrink-0 w-20 h-16 border-2 overflow-hidden ${
                        i === active ? 'border-[#bfa054]' : 'border-[#1a1a1a] opacity-60 hover:opacity-100'
                      }`}
                    >
                      <img src={src} alt="" loading="lazy" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* DETALII */}
            <div className="flex flex-col min-w-0 md:sticky md:top-28">
              <span className="inline-block text-[11px] tracking-[0.25em] uppercase text-[#bfa054] mb-2 font-bold">
                {product.categorie || 'Digital Project'}
              </span>

              <h1 className="font-serif-premium text-2xl sm:text-3xl md:text-4xl font-bold mb-4 tracking-tight text-black break-words">
                {product.nume}
              </h1>

              <p className="text-zinc-700 text-[14px] md:text-[13px] font-medium leading-relaxed mb-6 whitespace-pre-line break-words">
                {product.descriere || product.descriere_scurta || 'High-quality digital product with secure delivery and instant download in your user account.'}
              </p>

              <div className="flex gap-4 items-center mb-6 md:mb-8">
                {product.pret_vechi && (
                  <span className="text-zinc-400 line-through text-base font-medium">{Number(product.pret_vechi).toFixed(2)} lei</span>
                )}
                <span className="text-black text-2xl font-bold tracking-tight">{Number(product.pret).toFixed(2)} lei</span>
              </div>

              <div className="border-t-2 border-[#1a1a1a] pt-6">
                <p className="text-[11px] uppercase tracking-widest text-zinc-500 font-bold mb-4">
                  Access and download the digital product.
                </p>

                {cartButton()}

                <button onClick={handleShare} className="btn-outline-share">
                  {copied ? (
                    <>
                      <Check className="w-4 h-4" /> Link copied!
                    </>
                  ) : (
                    <>
                      <Share2 className="w-4 h-4" /> Share this product
                    </>
                  )}
                </button>

                {/* PAYMENT METHODS + TRUST */}
                <PaymentBadges />

                <p className="text-[12px] md:text-[13px] text-zinc-400 text-center pt-4 font-medium leading-relaxed">
                  *Secure transaction. Your unique download link will be available instantly in your account after payment is processed.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* LIGHTBOX */}
      {lightbox && images.length > 0 && (
        <div
          className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center"
          onClick={() => setLightbox(false)}
          onTouchStart={(e) => setTouchX(e.touches[0].clientX)}
          onTouchEnd={onTouchEnd}
        >
          <button
            className="absolute top-3 right-3 w-11 h-11 flex items-center justify-center text-white"
            aria-label="Close"
          >
            <X className="w-8 h-8" />
          </button>
          {images.length > 1 && (
            <>
              <button
                onClick={(e) => { e.stopPropagation(); prev() }}
                aria-label="Previous image"
                className="absolute left-2 w-11 h-11 flex items-center justify-center text-white"
              >
                <ChevronLeft className="w-10 h-10" />
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); next() }}
                aria-label="Next image"
                className="absolute right-2 w-11 h-11 flex items-center justify-center text-white"
              >
                <ChevronRight className="w-10 h-10" />
              </button>
              <span className="absolute bottom-4 left-1/2 -translate-x-1/2 text-white text-[12px] font-bold tracking-widest">
                {active + 1} / {images.length}
              </span>
            </>
          )}
          <img
            src={images[active]}
            alt={product?.nume}
            className="max-w-[92vw] max-h-[84vh] object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      {/* MOBILE FIXED BAR: price + button, always visible */}
      {product && !loading && (
        <div
          className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t-2 border-[#1a1a1a] px-4 pt-3 flex items-center gap-4"
          style={{ paddingBottom: 'calc(12px + env(safe-area-inset-bottom, 0px))' }}
        >
          <div className="shrink-0">
            {product.pret_vechi && (
              <div className="text-zinc-400 line-through text-[12px] leading-none">{Number(product.pret_vechi).toFixed(2)} lei</div>
            )}
            <div className="text-black text-lg font-bold tracking-tight leading-tight">{Number(product.pret).toFixed(2)} lei</div>
          </div>
          <div className="flex-1">{cartButton(true)}</div>
        </div>
      )}

      <WhatsAppWidget />
      <Footer />

      {/* spacer below footer so the fixed bar doesn't cover the last row */}
      {product && !loading && <div className="md:hidden h-20 bg-[#0c0c0c]" />}
    </div>
  )
}