import Image from 'next/image'
import Link from 'next/link'
import type { ServerProps } from 'payload'

export default function WorkspaceNavBrand({ permissions }: Pick<ServerProps, 'permissions'>) {
  return <div className="ef-nav-brand">
    <Link href="/admin" aria-label="EcoFocus workspace home"><Image src="/brand/ecofocus-wordmark.webp" alt="EcoFocus Research" width={168} height={31} unoptimized /></Link>
    <p>CONTENT &amp; REPORTS</p>
    <a className="ef-nav-site" href="https://ecofocusresearch.com" target="_blank" rel="noopener noreferrer">View website <span aria-hidden="true">↗</span><span className="ef-sr-only"> (opens in a new tab)</span></a>
    {permissions?.collections?.posts?.create && (
      <Link className="ef-nav-site" href="/admin/stripo-import">Import Stripo HTML <span aria-hidden="true">↗</span></Link>
    )}
  </div>
}
