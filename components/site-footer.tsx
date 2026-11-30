import Link from "next/link";

export function SiteFooter() {
  return <footer className="site-footer page-wrap" id="about"><Link className="brand" href="/"><span className="brand-mark">e</span> eventease<span className="brand-dot">.</span></Link><p>Make room for a good time.</p><span>© 2026 Eventease</span></footer>;
}
