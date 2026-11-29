/**
 * shop/page.tsx
 */

'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import WhatsAppWidget from '@/components/WhatsAppWidget'

const PAGE_SIZE = 12

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'name_asc', label: 'Name: A to Z' },
  { value: 'name_desc', label: 'Name: Z to A' },
]

// Construiește lista de pagini cu "…" (ex: 1 … 4 5 6 … 12)
function getPageList(current: number, total: number): (number | '...')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  const pages: (number | '...')[] = [1]
  const start = Math.max(2, current - 1)
  const end = Math.min(total - 1, current + 1)
  if (start > 2) pages.push('...')
  for (let i = start; i <= end; i++) pages.push(i)
  if (end < total - 1) pages.push('...')
  pages.push(total)
  return pages
}

export default function ShopPage() {
  const supabase = createClient()
  const [products, setProducts] = useState<any[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState('newest')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [cartIds, setCartIds] = useState<string[]>([])

  useEffect(() => {
    fetchProducts()
    updateCartStatus()

    window.addEventListener('storage', updateCartStatus)
    return () => window.removeEventListener('storage', updateCartStatus)
  }, [])

  async function fetchProducts() {
    setLoading(true)
    const { data } = await supabase
      .from('products')
      .select('*')
      .eq('activ', true)
      .order('created_at', { ascending: false })

    if (data) setProducts(data)
    setLoading(false)
  }

  const updateCartStatus = () => {
    const savedCart = JSON.parse(localStorage.getItem('digital_cart') || '[]')
    setCartIds(savedCart.map((item: any) => item.id))
  }

  const normalizeText = (text: string): string => {
    if (!text) return ''
    return text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/ș/g, 's')
      .replace(/ț/g, 't')
      .replace(/ă/g, 'a')
      .replace(/î/g, 'i')
      .replace(/â/g, 'a')
      .trim()
  }

  // Filtrare + sortare
  const sortedProducts = useMemo(() => {
    const terms = normalizeText(searchQuery).split(/\s+/).filter(Boolean)

    const filtered = products.filter((product) => {
      if (!terms.length) return true
      const content = normalizeText(
        `${product.nume} ${product.categorie || ''} ${product.descriere_scurta || ''} ${product.descriere || ''}`
      )
      return terms.every((t) => content.includes(t))
    })

    const list = [...filtered]
    switch (sortBy) {
      case 'oldest':
        list.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
        break
      case 'price_asc':
        list.sort((a, b) => Number(a.pret) - Number(b.pret))
        break
      case 'price_desc':
        list.sort((a, b) => Number(b.pret) - Number(a.pret))
        break
      case 'name_asc':
        list.sort((a, b) => (a.nume || '').localeCompare(b.nume || '', 'ro'))
        break
      case 'name_desc':
        list.sort((a, b) => (b.nume || '').localeCompare(a.nume || '', 'ro'))
        break
      default:
        list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    }
    return list
  }, [products, searchQuery, sortBy])

  // Paginare
  const totalPages = Math.max(1, Math.ceil(sortedProducts.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pageProducts = sortedProducts.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  const goToPage = (p: number) => {
    setPage(p)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="bg-[#ffffff] min-h-screen text-[#1a1a1a] font-mono relative">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono&family=Playfair+Display:wght@400;700&display=swap');

        .shop-root { font-family: 'DM Mono', monospace; }
        .font-serif-premium { font-family: 'Playfair Display', serif; }
        .a-ambient {
          position: fixed;
          inset: 0;
          pointer-events: none;
          background: radial-gradient(ellipse 80% 50% at 15% 20%, rgba(226,179,110,0.12) 0%, transparent 60%);
          z-index: 0;
        }
        .shop-container { position: relative; z-index: 1; }
      `}</style>

      <div className="a-ambient" />
      <Navbar />

      <div className="shop-container max-w-[1100px] mx-auto px-5 pt-[140px] pb-20 shop-root">
        <div className="mb-10 text-center">
          <span className="text-[#bfa054] text-xs font-bold uppercase tracking-[0.3em] block mb-2">CATALOG</span>
          <h1 className="font-serif-premium text-4xl md:text-5xl font-normal tracking-tight text-black">
            Digital <em>products.</em>
          </h1>
        </div>

        {/* Search + Sort */}
        <div className="mb-12 max-w-2xl mx-auto w-full px-1 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 border-2 border-[#1a1a1a] bg-white transition-all duration-200 focus-within:shadow-[4px_4px_0px_0px_rgba(26,26,26,1)]">
            <input
              type="text"
              placeholder="Search catalog..."
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setPage(1) }}
              className="w-full px-4 py-3 text-sm bg-transparent border-none outline-none text-[#1a1a1a] placeholder-zinc-400 font-mono pr-16"
            />
            {searchQuery && (
              <button
                onClick={() => { setSearchQuery(''); setPage(1) }}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-black text-[10px] uppercase font-bold tracking-wider transition-colors"
              >
                Clear
              </button>
            )}
          </div>

          <div className="border-2 border-[#1a1a1a] bg-white sm:w-56 focus-within:shadow-[4px_4px_0px_0px_rgba(26,26,26,1)] transition-all duration-200">
            <select
              value={sortBy}
              onChange={(e) => { setSortBy(e.target.value); setPage(1) }}
              className="w-full px-3 py-3 text-xs uppercase tracking-wider font-bold bg-transparent outline-none cursor-pointer font-mono"
              aria-label="Sort products"
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-24 text-[#bfa054]">
            <div className="w-8 h-8 border-2 border-zinc-200 border-t-[#bfa054] rounded-full mx-auto mb-4 animate-spin" />
            <p className="text-xs uppercase tracking-widest font-bold">Loading catalog...</p>
          </div>
        ) : products.length === 0 ? (
          <p className="text-center text-zinc-500 py-20 font-bold text-sm uppercase tracking-wider">No products available at the moment.</p>
        ) : sortedProducts.length === 0 ? (
          <div className="text-center py-20 border-2 border-dashed border-zinc-200 bg-zinc-50/50 max-w-md mx-auto">
            <p className="text-zinc-500 font-bold text-xs uppercase tracking-wider mb-2">No results found</p>
            <p className="text-zinc-400 text-xs">We couldn't find any match for "{searchQuery}"</p>
          </div>
        ) : (
          <>
            <p className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold mb-6 text-center sm:text-left">
              {sortedProducts.length} {sortedProducts.length === 1 ? 'product' : 'products'}
              {totalPages > 1 && ` · page ${currentPage} of ${totalPages}`}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8">
              {pageProducts.map((product) => {
                const isAlreadyInCart = cartIds.includes(product.id)

                return (
                  <div key={product.id} className="bg-[#ffffff] border-2 border-[#1a1a1a] overflow-hidden flex flex-col group relative shadow-[0_4px_20px_rgba(0,0,0,0.02)]">

                    {isAlreadyInCart && (
                      <span className="absolute top-3 right-3 z-10 bg-black text-[#ffffff] text-[9px] font-mono tracking-widest uppercase px-2 py-1 font-bold">
                        In cart
                      </span>
                    )}

                    {/* Mobil: poza întreagă, în proporțiile ei. Desktop: card fix cu crop */}
                    <Link
                      href={`/shop/${product.id}`}
                      className="block bg-zinc-50 relative overflow-hidden border-b-2 border-[#1a1a1a] sm:h-56"
                    >
                      {product.imagine_url ? (
                        <img
                          src={product.imagine_url}
                          alt={product.nume}
                          loading="lazy"
                          className="block w-full h-auto sm:h-full sm:object-cover group-hover:scale-[1.02] transition duration-500"
                        />
                      ) : (
                        <div className="flex items-center justify-center h-48 sm:h-full text-zinc-400 text-xs font-bold uppercase tracking-wider">
                          No image available
                        </div>
                      )}
                    </Link>

                    <div className="p-6 flex flex-col flex-grow bg-[#ffffff]">
                      <span className="text-[10px] uppercase tracking-wider text-[#bfa054] mb-2 font-bold">
                        {product.categorie || 'Digital'}
                      </span>
                      <h2 className="font-serif-premium text-xl font-bold mb-3 text-black line-clamp-1">
                        {product.nume}
                      </h2>
                      <p className="text-zinc-600 text-xs font-medium line-clamp-2 mb-6 flex-grow leading-relaxed">
                        {product.descriere_scurta || product.descriere}
                      </p>

                      <div className="flex items-center justify-between mt-auto pt-5 border-t-2 border-[#1a1a1a]">
                        <span className="text-black font-bold text-lg tracking-tight">
                          {Number(product.pret).toFixed(2)} lei
                        </span>

                        <Link
                          href={`/shop/${product.id}`}
                          className={`px-5 py-3 font-bold text-xs uppercase tracking-widest transition duration-200 text-center ${
                            isAlreadyInCart
                              ? 'bg-zinc-100 text-zinc-500 border border-zinc-300 hover:bg-zinc-200 hover:text-black'
                              : 'bg-black text-white hover:bg-[#bfa054]'
                          }`}
                        >
                          {isAlreadyInCart ? 'View' : 'Details'}
                        </Link>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* PAGINARE */}
            {totalPages > 1 && (
              <nav className="mt-14 flex items-center justify-center gap-2 flex-wrap" aria-label="Pagination">
                <button
                  onClick={() => goToPage(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="px-4 py-2 border-2 border-[#1a1a1a] text-xs font-bold uppercase tracking-widest hover:bg-black hover:text-white transition disabled:opacity-30 disabled:pointer-events-none"
                >
                  ←
                </button>

                {getPageList(currentPage, totalPages).map((p, i) =>
                  p === '...' ? (
                    <span key={`dots-${i}`} className="px-2 text-zinc-400 font-bold">…</span>
                  ) : (
                    <button
                      key={p}
                      onClick={() => goToPage(p)}
                      className={`min-w-[40px] px-3 py-2 border-2 text-xs font-bold transition ${
                        p === currentPage
                          ? 'bg-black text-white border-black'
                          : 'border-[#1a1a1a] hover:bg-[#bfa054] hover:border-[#bfa054] hover:text-white'
                      }`}
                    >
                      {p}
                    </button>
                  )
                )}

                <button
                  onClick={() => goToPage(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="px-4 py-2 border-2 border-[#1a1a1a] text-xs font-bold uppercase tracking-widest hover:bg-black hover:text-white transition disabled:opacity-30 disabled:pointer-events-none"
                >
                  →
                </button>
              </nav>
            )}
          </>
        )}
      </div>
      <WhatsAppWidget />
      <Footer />
    </div>
  )
}