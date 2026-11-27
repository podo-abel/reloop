import { Link } from 'react-router-dom'

// Footer from the approved homepage. Pages that do not exist yet are plain text, not dead links.
export default function PublicFooter() {
  const marketplaceLinks = [
    { label: 'Fashion & Couture', slug: 'fashion' },
    { label: 'Design & Furniture', slug: 'furniture' },
    { label: 'Curated Electronics', slug: 'electronics' },
    { label: 'Collectibles & Vehicles', slug: 'vehicles' },
    { label: 'Architectural Property', slug: 'property' },
  ]

  const companyItems = ['About RELOOP', 'Monograph & Editorial', 'How We Check Listings', 'Press & Inquiries']
  const supportItems = ['Consignment Guidelines', 'Buyer & Seller Safety', 'Contact Addis HQ', 'VIP Concierge']

  return (
    <footer className="w-full bg-surface-container-low border-t border-surface-variant mt-space-xl">
      <div className="w-full px-margin md:px-margin-desktop py-space-xl">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-gutter-desktop">
          <div className="lg:col-span-2 flex flex-col justify-between pr-space-lg">
            <div className="space-y-space-sm">
              <span className="tracking-widest uppercase font-headline-sm text-headline-sm text-on-surface font-semibold">
                RELOOP
              </span>
              <p className="font-body-md text-body-md text-on-surface-variant max-w-sm">
                Good things deserve another life. Curating archival fashion, design artifacts, and other second-hand
                finds across Ethiopia.
              </p>
            </div>
            <div className="pt-space-md">
              <span className="font-label-caps text-label-caps text-outline uppercase tracking-wider block">
                National Hubs
              </span>
              <span className="font-body-sm text-body-sm text-on-surface-variant">
                Addis Ababa • Hawassa • Dire Dawa • Bahir Dar
              </span>
            </div>
          </div>

          <div>
            <h4 className="font-label-caps text-label-caps text-on-surface uppercase tracking-wider mb-space-md">
              Marketplace
            </h4>
            <ul className="space-y-space-sm font-body-sm text-body-sm text-on-surface-variant">
              {marketplaceLinks.map((link) => (
                <li key={link.slug}>
                  <Link className="hover:text-on-surface transition-colors" to={`/explore?category=${link.slug}`}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-label-caps text-label-caps text-on-surface uppercase tracking-wider mb-space-md">
              Company
            </h4>
            <ul className="space-y-space-sm font-body-sm text-body-sm text-on-surface-variant">
              {companyItems.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-label-caps text-label-caps text-on-surface uppercase tracking-wider mb-space-md">
              Support
            </h4>
            <ul className="space-y-space-sm font-body-sm text-body-sm text-on-surface-variant">
              {supportItems.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-space-xl pt-space-lg border-t border-surface-variant flex flex-col md:flex-row items-center justify-between gap-space-md">
          <div className="flex items-center gap-space-lg font-body-sm text-body-sm text-on-surface-variant">
            <div className="flex items-center gap-space-xs">
              <span className="material-symbols-outlined text-[16px] text-outline">payments</span>
              <span className="font-label-md text-label-md text-on-surface">ETB (Ethiopian Birr)</span>
            </div>
            <div className="flex items-center gap-space-xs">
              <span className="material-symbols-outlined text-[16px] text-outline">language</span>
              <span className="font-label-md text-label-md text-on-surface">English (EN) / አማርኛ</span>
            </div>
          </div>
          <div className="font-body-sm text-body-sm text-outline">
            © 2025 RELOOP Luxury Consignment PLC. All rights reserved.
          </div>
        </div>
      </div>
    </footer>
  )
}
