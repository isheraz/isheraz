import { createClient } from '@/utils/supabase/server'
import { toPublicProjects } from '@/lib/public-content'
import { ProjectsClient } from './projects-client'
import { Nav } from '@/components/nav'
import { Footer } from '@/components/footer'
import { Metadata } from 'next'
import { absoluteUrl, DEFAULT_OG_IMAGE } from '@/lib/site'

export const metadata: Metadata = {
  title: 'All Projects & Ventures',
  description: 'A complete archive of ventures, products, and case studies I\'ve worked on over the years.',
  alternates: {
    canonical: absoluteUrl('/projects'),
  },
  openGraph: {
    title: 'All Projects & Ventures | Sheraz Ahmed',
    description: 'A complete archive of ventures, products, and case studies I\'ve worked on over the years.',
    url: absoluteUrl('/projects'),
    siteName: 'Sheraz Ahmed',
    images: [DEFAULT_OG_IMAGE],
  }
}

export default async function ProjectsPage() {
  const supabase = await createClient()
  // Fetch initial batch
  const { data: initialProjects } = await supabase
    .from('projects')
    .select('*')
    .neq('slug', 'cadence')
    .order('year', { ascending: false })
    .limit(6)

  const rows = initialProjects || []

  return (
    <>
      <Nav />
      <ProjectsClient initialProjects={toPublicProjects(rows)} initialHasMore={rows.length === 6} />
      <Footer />
    </>
  )
}
