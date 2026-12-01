import { MetadataRoute } from 'next'
import { createClient } from '@/lib/supabase/client'

export const revalidate = 3600 // 

const baseUrl = 'https://proarh4d.ro'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // 
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: `${baseUrl}/shop`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/portofoliu`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/servicii`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/proiectare-arhitectura`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/randari-3d`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/politica-cookie`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.3,
    },
    {
      url: `${baseUrl}/politica-confidentialitate`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.3,
    },
    {
      url: `${baseUrl}/kiosk`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
  ]

  let productRoutes: MetadataRoute.Sitemap = []
  try {
    const supabase = createClient()
    const { data: products, error } = await supabase
      .from('products')
      .select('id, created_at, updated_at') // NOU: updated_at
      .eq('activ', true)

    if (error) throw error // NOU: eroarea ajunge în loguri, nu dispare

    if (products) {
      productRoutes = products.map((p) => ({
        url: `${baseUrl}/shop/${p.id}`,
        lastModified: new Date(p.updated_at ?? p.created_at), // NOU
        changeFrequency: 'weekly' as const,
        priority: 0.6,
      }))
    }
  } catch (err) {
    // Dacă fetch-ul eșuează la build, nu blocăm tot sitemap-ul — doar sărim peste produse
    console.error('Sitemap: eroare la fetch produse', err)
  }

  return [...staticRoutes, ...productRoutes]
}