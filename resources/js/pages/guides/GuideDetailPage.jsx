import React, { useState } from 'react';
import { useParams, Link, Navigate } from 'react-router-dom';
import { BookOpen, Clock, ArrowLeft, ArrowRight, Share2, Check, Smartphone, ShieldCheck, HeartHandshake, CheckCircle2, ChevronRight } from 'lucide-react';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import SEOHead from '../../components/seo/SEOHead';
import { guidesData } from '../../data/guidesData';
import { seoLandingPages } from '../../data/seoLandingPages';

function renderRichText(text) {
  if (!text) return null;
  const tokenRegex = /(\[[^\]\n]+\]\((?:\/[A-Za-z0-9\-_/?=&%+]*|https?:\/\/[^\s)]+)\)|\*\*[^*\n]+\*\*|\*[^*\n]+\*|https?:\/\/[^\s)]+)/g;
  const parts = [];
  let lastIndex = 0;
  let match;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    const mdLinkMatch = token.match(/^\[([^\]\n]+)\]\((\/[A-Za-z0-9\-_/?=&%+]*|https?:\/\/[^\s)]+)\)$/);

    if (mdLinkMatch) {
      const [, label, rawUrl] = mdLinkMatch;
      const isRaabtaAbs = rawUrl.startsWith('https://raabtanow.com');
      const isInternal = rawUrl.startsWith('/') || isRaabtaAbs;
      const internalPath = isRaabtaAbs ? (rawUrl.slice('https://raabtanow.com'.length) || '/') : rawUrl;

      if (isInternal) {
        parts.push(
          <Link
            key={match.index}
            to={internalPath}
            className="text-magenta-400 hover:text-magenta-300 font-semibold underline underline-offset-2 transition-colors"
          >
            {label}
          </Link>
        );
      } else {
        parts.push(
          <a
            key={match.index}
            href={rawUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-magenta-400 hover:text-magenta-300 underline underline-offset-2 transition-colors"
          >
            {label}
          </a>
        );
      }
    } else if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={match.index} className="text-white font-semibold">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(
        <em key={match.index} className="italic text-slate-200">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith('http://') || token.startsWith('https://')) {
      const cleanUrl = token.replace(/[.,;!?]+$/, '');
      const trailing = token.slice(cleanUrl.length);
      const isInternal = cleanUrl.startsWith('https://raabtanow.com');
      if (isInternal) {
        const internalPath = cleanUrl.slice('https://raabtanow.com'.length) || '/';
        parts.push(
          <Link
            key={match.index}
            to={internalPath}
            className="text-magenta-400 hover:text-magenta-300 underline underline-offset-2 transition-colors break-all"
          >
            {cleanUrl}
          </Link>
        );
      } else {
        parts.push(
          <a
            key={match.index}
            href={cleanUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-magenta-400 hover:text-magenta-300 underline underline-offset-2 transition-colors break-all"
          >
            {cleanUrl}
          </a>
        );
      }
      if (trailing) parts.push(trailing);
    }
    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts;
}

function SectionLists({ bullets, numbered }) {
  return (
    <>
      {bullets && (
        <ul className="space-y-2.5 my-4 bg-navy-900/70 p-4 sm:p-6 rounded-2xl border border-slate-750/70">
          {bullets.map((bullet, bIdx) => (
            <li key={bIdx} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-200 leading-relaxed">
              <span className="text-magenta-400 mt-0.5 shrink-0 text-sm">✦</span>
              <span>{renderRichText(bullet)}</span>
            </li>
          ))}
        </ul>
      )}

      {numbered && (
        <ol className="space-y-2.5 my-4 bg-navy-900/70 p-4 sm:p-6 rounded-2xl border border-slate-750/70">
          {numbered.map((item, nIdx) => (
            <li key={nIdx} className="flex items-start gap-3 text-xs sm:text-sm text-slate-200 leading-relaxed">
              <span className="w-5 h-5 rounded-full bg-magenta-500/20 border border-magenta-500/40 text-magenta-300 font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                {nIdx + 1}
              </span>
              <span>{renderRichText(item)}</span>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}

export default function GuideDetailPage() {
  const { slug } = useParams();
  const [copied, setCopied] = useState(false);

  const guide = guidesData.find((g) => g.slug === slug);

  if (!guide) {
    return <Navigate to="/guides" replace />;
  }

  const currentUrl = `https://raabtanow.com/guides/${guide.slug}`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(currentUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleShareFacebook = () => {
    const shareUrl = encodeURIComponent(currentUrl);
    window.open(`https://www.facebook.com/sharer/sharer.php?u=${shareUrl}`, '_blank');
  };

  const otherGuides = (() => {
    const preferred = (guide.relatedGuideSlugs || [])
      .map((s) => guidesData.find((g) => g.slug === s))
      .filter((g) => g && g.slug !== guide.slug);
    const seen = new Set([guide.slug, ...preferred.map((g) => g.slug)]);
    const fallback = guidesData.filter((g) => !seen.has(g.slug));
    return [...preferred, ...fallback].slice(0, 4);
  })();

  const relevantLandingPages = (() => {
    const preferred = (guide.relatedLandingSlugs || [])
      .map((s) => seoLandingPages.find((lp) => lp.slug === s))
      .filter(Boolean);
    const seen = new Set(preferred.map((lp) => lp.slug));
    const fallback = seoLandingPages.filter((lp) => !seen.has(lp.slug));
    return [...preferred, ...fallback].slice(0, 12);
  })();

  return (
    <div className="max-w-4xl mx-auto space-y-6 sm:space-y-8 pb-12 pt-2 sm:pt-4">
      <SEOHead
        title={`${guide.title} | RaabtaNow`}
        description={guide.metaDescription}
        canonicalPath={`/guides/${guide.slug}`}
      />

      {/* Breadcrumb Navigation with generous top spacing */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs sm:text-sm text-slate-400 flex-wrap px-1">
        <Link to="/" className="hover:text-magenta-400 transition-colors">Home</Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-600 shrink-0" />
        <Link to="/guides" className="hover:text-magenta-400 transition-colors">Guides</Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-600 shrink-0" />
        <span className="text-slate-300 font-medium truncate max-w-[200px] sm:max-w-xs">{guide.category}</span>
      </nav>

      {/* Main Article Card Shell */}
      <article className="bg-navy-800/90 border border-slate-750 rounded-2xl sm:rounded-3xl p-5 sm:p-8 md:p-10 shadow-xl space-y-8">
        
        {/* Article Header */}
        <header className="space-y-4 pb-6 sm:pb-8 border-b border-slate-750/80">
          <div className="flex flex-wrap items-center gap-2.5">
            <Badge variant="magenta" size="sm" className="font-semibold">
              {guide.category}
            </Badge>
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              {guide.readTime}
            </span>
            <span className="text-slate-600">•</span>
            <span className="text-xs text-slate-400">{guide.publishedAt}</span>
          </div>

          {/* Urdu Title Header */}
          <div className="text-right pt-1">
            <span className="font-urdu text-xl sm:text-2xl md:text-3xl text-amber-300 leading-relaxed font-semibold block" dir="rtl">
              {guide.urduTitle}
            </span>
          </div>

          {/* English Main Title */}
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-serif font-extrabold text-white leading-tight tracking-tight">
            {guide.title}
          </h1>

          {/* Excerpt Lead */}
          <p className="text-sm sm:text-base md:text-lg text-slate-300 leading-relaxed">
            {guide.excerpt}
          </p>

          {/* Author & Share Bar */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-4 mt-2 bg-navy-900/70 p-3.5 sm:p-4 rounded-xl border border-slate-750/70">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-magenta-500/20 border border-magenta-500/40 flex items-center justify-center text-magenta-300 font-bold text-xs sm:text-sm shrink-0">
                RN
              </div>
              <div>
                <p className="text-xs sm:text-sm font-semibold text-white leading-tight">{guide.author}</p>
                <p className="text-[11px] text-slate-400">Verified Matrimonial Editorial Desk</p>
              </div>
            </div>

            {/* Social Share & Connect Buttons */}
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-start sm:justify-end">
              <a
                href="https://www.instagram.com/raabtanow/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-pink-500/15 border border-pink-500/30 text-pink-300 hover:bg-pink-500/25 transition-colors text-xs font-semibold shrink-0"
                title="Follow and message RaabtaNow on Instagram"
              >
                <svg className="w-3.5 h-3.5 fill-current text-pink-400 shrink-0" viewBox="0 0 24 24">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                </svg>
                <span>Instagram</span>
              </a>
              <a
                href="https://www.facebook.com/p/Raabta-Now-61594211561148/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-500/15 border border-blue-500/30 text-blue-300 hover:bg-blue-500/25 transition-colors text-xs font-semibold shrink-0"
                title="Follow and message RaabtaNow on Facebook"
              >
                <svg className="w-3.5 h-3.5 fill-current text-blue-400 shrink-0" viewBox="0 0 24 24">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                </svg>
                <span>Facebook</span>
              </a>
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-800 border border-slate-700 text-slate-300 hover:text-white hover:bg-navy-750 transition-colors text-xs font-medium shrink-0"
                title="Copy Article Link"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied!' : 'Copy Link'}</span>
              </button>
            </div>
          </div>
        </header>

        {/* Article Body */}
        <div className="space-y-8 sm:space-y-10 text-slate-200 leading-relaxed text-sm sm:text-base">
          {guide.sections.map((section, idx) => (
            <section key={idx} className="space-y-3 sm:space-y-4">
              <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-white font-serif border-l-4 border-magenta-500 pl-3 sm:pl-4 py-0.5">
                {section.heading}
              </h2>

              {section.content && (
                <div className="text-slate-300 whitespace-pre-line leading-relaxed text-sm sm:text-base">
                  {renderRichText(section.content)}
                </div>
              )}

              <SectionLists bullets={section.bullets} numbered={section.numbered} />

              {section.afterContent && (
                <div className="text-slate-300 whitespace-pre-line leading-relaxed text-sm sm:text-base">
                  {renderRichText(section.afterContent)}
                </div>
              )}

              {section.table && (
                <div className="my-4 space-y-2.5">
                  <div className="overflow-x-auto rounded-2xl border border-slate-750 bg-navy-900/70">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                      <thead>
                        <tr className="border-b border-slate-750 bg-navy-900">
                          {section.table.headers.map((header, hIdx) => (
                            <th
                              key={hIdx}
                              className={`px-3.5 py-3 font-semibold whitespace-nowrap ${
                                hIdx === section.table.headers.length - 1
                                  ? 'text-magenta-300'
                                  : 'text-white'
                              }`}
                            >
                              {header}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/80">
                        {section.table.rows.map((row, rIdx) => (
                          <tr key={rIdx} className="hover:bg-navy-800/40 transition-colors">
                            {row.map((cell, cIdx) => (
                              <td
                                key={cIdx}
                                className={`px-3.5 py-3 leading-relaxed ${
                                  cIdx === 0
                                    ? 'font-medium text-white'
                                    : cIdx === row.length - 1
                                      ? 'text-emerald-300 font-medium'
                                      : 'text-slate-300'
                                }`}
                              >
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {section.tableNote && (
                    <p className="text-xs text-slate-400 italic leading-relaxed">
                      {section.tableNote}
                    </p>
                  )}
                </div>
              )}

              {section.subsections && (
                <div className="space-y-5 pt-2">
                  {section.subsections.map((sub, sIdx) => (
                    <div key={sIdx} className="space-y-2.5 bg-navy-900/50 p-4 sm:p-5 rounded-2xl border border-slate-750/70">
                      <h3 className="text-base sm:text-lg font-bold text-white font-serif">
                        {sub.heading}
                      </h3>
                      {sub.content && (
                        <div className="text-slate-300 whitespace-pre-line leading-relaxed text-xs sm:text-sm">
                          {renderRichText(sub.content)}
                        </div>
                      )}
                      <SectionLists bullets={sub.bullets} numbered={sub.numbered} />
                    </div>
                  ))}
                </div>
              )}

              {section.tip && (
                <div className="bg-amber-500/10 border-l-4 border-amber-500 p-4 rounded-r-xl text-xs sm:text-sm text-amber-200 leading-relaxed">
                  {renderRichText(section.tip)}
                </div>
              )}
            </section>
          ))}
        </div>

        {/* Topic-Specific Contextual Quick Links */}
        {guide.quickLinks && guide.quickLinks.length > 0 && (
          <div className="mt-8 p-4 sm:p-6 rounded-2xl bg-navy-900/80 border border-slate-750 space-y-3">
            <h3 className="text-sm sm:text-base font-serif font-bold text-white flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Explore Relevant Rishta Pages on RaabtaNow</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {guide.quickLinks.map((ql, qIdx) => (
                <Link
                  key={qIdx}
                  to={ql.href}
                  className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-navy-800/90 border border-slate-750 hover:border-magenta-500/50 text-xs sm:text-sm font-medium text-slate-200 hover:text-magenta-300 transition-all group"
                >
                  <span>{ql.label}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-magenta-400 shrink-0 group-hover:translate-x-0.5 transition-transform" />
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* High-Converting CTA Box */}
        <div className="mt-10 p-5 sm:p-8 rounded-2xl sm:rounded-3xl bg-gradient-to-tr from-navy-900 via-magenta-950/40 to-navy-900 border border-magenta-500/30 text-center sm:text-left shadow-xl">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="space-y-2 text-center sm:text-left">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-magenta-500/20 text-magenta-300 text-xs font-semibold">
                <HeartHandshake className="w-3.5 h-3.5 text-magenta-400" />
                Find Serious Rishtas in Pakistan
              </span>
              <h3 className="text-xl sm:text-2xl font-serif font-bold text-white">
                Looking for a Respectful Life Partner?
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 max-w-xl leading-relaxed">
                RaabtaNow provides private matrimonial biodatas with zero public photos, hidden phone numbers, optional ID/education badges, and two-way SMS OTP contact unlock strictly after mutual consent.
              </p>
              <div className="pt-2 flex flex-wrap items-center justify-center sm:justify-start gap-2 sm:gap-3">
                <span className="text-xs text-slate-400 font-medium">Need direct rishta guidance?</span>
                <a
                  href="https://www.instagram.com/raabtanow/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-pink-300 hover:text-pink-200 font-semibold inline-flex items-center gap-1 transition-colors"
                >
                  <span>Instagram DM</span> →
                </a>
                <span className="text-slate-600 hidden sm:inline">•</span>
                <a
                  href="https://m.me/61594211561148"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-blue-300 hover:text-blue-200 font-semibold inline-flex items-center gap-1 transition-colors"
                >
                  <span>Messenger Chat</span> →
                </a>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5 shrink-0 w-full sm:w-auto">
              <Link to="/register" className="w-full sm:w-auto">
                <Button variant="primary" size="md" className="w-full font-bold shadow-md shadow-magenta-600/30">
                  Register Free
                </Button>
              </Link>
              <a
                href="https://play.google.com/store/apps/details?id=com.raabtanow.app"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto"
              >
                <Button variant="secondary" size="md" icon={Smartphone} className="w-full">
                  Android App
                </Button>
              </a>
            </div>
          </div>
        </div>

        {/* Suggested Other Guides */}
        {otherGuides.length > 0 && (
          <div className="mt-12 pt-8 border-t border-slate-750/80">
            <h3 className="text-base sm:text-lg font-serif font-bold text-white mb-4 sm:mb-6 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-magenta-400" />
              <span>More Pakistani Marriage Guides</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {otherGuides.map((other) => (
                <Link
                  key={other.slug}
                  to={`/guides/${other.slug}`}
                  className="p-4 sm:p-5 rounded-2xl bg-navy-900 border border-slate-750 hover:border-magenta-500/40 transition-all group flex flex-col justify-between"
                >
                  <div>
                    <span className="text-[11px] font-semibold text-magenta-400 mb-1 block">
                      {other.category}
                    </span>
                    <h4 className="text-xs sm:text-sm font-bold text-white group-hover:text-magenta-300 transition-colors mb-2 line-clamp-2">
                      {other.title}
                    </h4>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-400 pt-3 border-t border-slate-800/80">
                    <span>{other.readTime}</span>
                    <span className="text-magenta-400 font-semibold group-hover:translate-x-1 transition-transform">Read →</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Browse Rishta by City & Category (Internal SEO Linking) */}
        <div className="mt-10 pt-6 border-t border-slate-750/80 space-y-3">
          <h3 className="text-sm sm:text-base font-serif font-bold text-white">
            Explore Online Rishta by City, Overseas &amp; Category
          </h3>
          <div className="flex flex-wrap gap-2">
            {relevantLandingPages.map((lp) => (
              <Link
                key={lp.slug}
                to={`/${lp.slug}`}
                className="px-3 py-1.5 rounded-xl bg-navy-900 border border-slate-750 hover:border-magenta-500/50 text-xs text-slate-300 hover:text-magenta-300 transition-colors"
              >
                {lp.shortLabel}
              </Link>
            ))}
          </div>
        </div>

        {/* Back Link */}
        <div className="pt-4 text-center">
          <Link
            to="/guides"
            className="inline-flex items-center gap-2 text-xs sm:text-sm text-slate-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to All Guides (تمام مضامین پر واپس جائیں)</span>
          </Link>
        </div>
      </article>
    </div>
  );
}
