/**
 * shop/[id]/page.tsx
 */
'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import { Share2, Check, ChevronLeft, ChevronRight, X } from 'lucide-react'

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

// Prima poză = imagine_url, apoi restul din `imagini` (fără duplicate)
function collectImages(p: any): string[] {
  return Array.from(new Set([...toUrls(p?.imagine_url), ...toUrls(p?.imagini)]))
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
      setError('ID-ul produsului lipsește sau adresa URL este incorectă.')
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
        setError('Produsul nu a fost găsit în baza de date.')
        return
      }
      setProduct(data)
      setImages(collectImages(data))
      setActive(0)
    } catch (err) {
      setError('A apărut o eroare tehnică la încărcare.')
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
      text: product.descriere_scurta || product.descriere || 'Vezi acest proiect digital pe Proarh.4d',
      url: window.location.href,
    }

    if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
      try {
        await navigator.share(shareData)
      } catch (err) {
        console.log('Distribuire anulată:', err)
      }
    } else {
      try {
        await navigator.clipboard.writeText(window.location.href)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      } catch (err) {
        console.error('Nu s-a putut copia link-ul', err)
      }
    }
  }

  const prev = () => setActive((i) => (i - 1 + images.length) % images.length)
  const next = () => setActive((i) => (i + 1) % images.length)

  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchX === null) return
    const dx = e.changedTouches[0].clientX - touchX
    if (Math.abs(dx) > 40) {
      if (dx > 0) prev()
      else next()
    }
    setTouchX(null)
  }

  // Taste stânga/dreapta/Esc în lightbox
  useEffect(() => {
    if (!lightbox) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightbox(false)
      if (e.key === 'ArrowLeft') prev()
      if (e.key === 'ArrowRight') next()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lightbox, images.length])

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

      <div className="product-container max-w-[1100px] mx-auto px-5 pt-[140px] pb-20 product-root">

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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-start">

            {/* GALERIE */}
            <div>
              <div
                className="h-[380px] md:h-[480px] bg-zinc-50 border-2 border-[#1a1a1a] overflow-hidden relative cursor-zoom-in"
                onClick={() => images.length && setLightbox(true)}
                onTouchStart={(e) => setTouchX(e.touches[0].clientX)}
                onTouchEnd={onTouchEnd}
              >
                {images.length ? (
                  <img src={images[active]} alt={product.nume} className="w-full h-full object-cover" />
                ) : (
                  <div className="flex items-center justify-center h-full text-zinc-400 text-xs font-bold uppercase tracking-wider">
                    No image available
                  </div>
                )}

                {images.length > 1 && (
                  <>
                    <button
                      onClick={(e) => { e.stopPropagation(); prev() }}
                      className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/90 border-2 border-[#1a1a1a] p-1.5 hover:bg-[#bfa054]"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); next() }}
                      className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/90 border-2 border-[#1a1a1a] p-1.5 hover:bg-[#bfa054]"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                    <span className="absolute bottom-2 right-2 bg-black text-white text-[10px] px-2 py-1 font-bold tracking-widest">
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
                      className={`shrink-0 w-20 h-16 border-2 overflow-hidden ${
                        i === active ? 'border-[#bfa054]' : 'border-[#1a1a1a] opacity-60 hover:opacity-100'
                      }`}
                    >
                      <img src={src} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* DETALII */}
            <div className="flex flex-col">
              <span className="inline-block text-[10px] tracking-[0.25em] uppercase text-[#bfa054] mb-2 font-bold">
                {product.categorie || 'Proiect Digital'}
              </span>

              <h1 className="font-serif-premium text-3xl md:text-4xl font-bold mb-4 tracking-tight text-black">
                {product.nume}
              </h1>

              <p className="text-zinc-700 text-xs font-medium leading-relaxed mb-6">
                {product.descriere || product.descriere_scurta || 'Produs digital de înaltă calitate cu livrare securizată și descărcare instantă în contul de utilizator.'}
              </p>

              <div className="flex gap-4 items-center mb-8">
                {product.pret_vechi && (
                  <span className="text-zinc-400 line-through text-base font-medium">{Number(product.pret_vechi).toFixed(2)} lei</span>
                )}
                <span className="text-black text-2xl font-bold tracking-tight">{Number(product.pret).toFixed(2)} lei</span>
              </div>

              <div className="border-t-2 border-[#1a1a1a] pt-6">
                <p className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold mb-4">
                  Acces and download the digital product.
                </p>

                {isInCart ? (
                  <Link href="/shopping-cart" className="btn-black-solid" style={{ background: '#bfa054', borderColor: '#bfa054' }}>
                    View shopping cart →
                  </Link>
                ) : (
                  <button onClick={handleAddToCart} className="btn-black-solid">
                    Add to cart
                  </button>
                )}

                <button onClick={handleShare} className="btn-outline-share">
                  {copied ? (
                    <>
                      <Check className="w-4 h-4" /> Link copiat!
                    </>
                  ) : (
                    <>
                      <Share2 className="w-4 h-4" /> Share this product
                    </>
                  )}
                </button>

                <p className="text-[13px] text-zinc-400 text-center pt-4 font-medium leading-relaxed">
                  *secure transaction. The unique link will be available instantly in the control panel after payment processing.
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
        >
          <button className="absolute top-4 right-4 text-white">
            <X className="w-8 h-8" />
          </button>
          {images.length > 1 && (
            <>
              <button onClick={(e) => { e.stopPropagation(); prev() }} className="absolute left-3 text-white">
                <ChevronLeft className="w-10 h-10" />
              </button>
              <button onClick={(e) => { e.stopPropagation(); next() }} className="absolute right-3 text-white">
                <ChevronRight className="w-10 h-10" />
              </button>
            </>
          )}
          <img
            src={images[active]}
            alt={product?.nume}
            className="max-w-[92vw] max-h-[88vh] object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      <WhatsAppWidget />
      <Footer />
    </div>
  )
}