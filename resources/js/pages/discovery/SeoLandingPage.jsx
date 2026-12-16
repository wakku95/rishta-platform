import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ChevronRight,
  ChevronDown,
  CheckCircle2,
  MapPin,
  Search,
  UserPlus,
  BookOpen,
  ArrowRight,
  Lock,
  Sparkles,
} from 'lucide-react';
import { searchProfiles } from '../../api/discovery';
import { searchAssistedListings } from '../../api/listings';
import SEOHead from '../../components/seo/SEOHead';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import LoadingState from '../../components/ui/LoadingState';
import ProfileCard from '../../components/profile/ProfileCard';
import AssistedListingCard from '../../components/profile/AssistedListingCard';
import { seoLandingPages, getLandingPageBySlug } from '../../data/seoLandingPages';
import { guidesData } from '../../data/guidesData';
import NotFoundPage from '../NotFoundPage';

export default function SeoLandingPage({ slug }) {
  const page = useMemo(() => getLandingPageBySlug(slug), [slug]);
  const [openFaq, setOpenFaq] = useState(0);

  const queryFilters = useMemo(() => {
    if (!page || !page.filters) return { page: 1 };
    return { ...page.filters, page: 1 };
  }, [page]);

  const { data: feedData, isLoading } = useQuery({
    queryKey: ['seoLandingFeed', slug, queryFilters],
    queryFn: async () => {
      const [resProfiles, resListings] = await Promise.all([
        searchProfiles(queryFilters).catch(() => ({ data: [] })),
        searchAssistedListings(queryFilters).catch(() => ({ data: [] })),
      ]);

      const profiles = (resProfiles?.data || []).map((item) => ({ ...item, _itemType: 'profile' }));
      const listings = (resListings?.data || []).map((item) => ({ ...item, _itemType: 'listing' }));
      return [...profiles, ...listings].slice(0, 9);
    },
    enabled: Boolean(page),
    staleTime: 60 * 1000,
  });

  if (!page) {
    return <NotFoundPage />;
  }

  const relatedPages = (page.relatedSlugs || [])
    .map((relSlug) => seoLandingPages.find((p) => p.slug === relSlug))
    .filter(Boolean);

  const relatedGuides = (page.relatedGuideSlugs || [])
    .map((gSlug) => guidesData.find((g) => g.slug === gSlug))
    .filter(Boolean);

  const searchQueryString = new URLSearchParams(page.filters || {}).toString();
  const fullSearchUrl = searchQueryString ? `/search?${searchQueryString}` : '/search';

  const items = feedData || [];

  return (
    <div className="max-w-6xl mx-auto space-y-10 sm:space-y-14 pb-12 pt-2 sm:pt-4">
      <SEOHead
        title={page.title}
        description={page.description}
        canonicalPath={`/${page.slug}`}
        isIndexable={true}
      />

      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-slate-400 px-1">
        <Link to="/" className="hover:text-magenta-400 transition-colors">Home</Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-600 shrink-0" />
        <Link to="/search" className="hover:text-magenta-400 transition-colors">Browse Profiles</Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-600 shrink-0" />
        <span className="text-slate-200 font-medium">{page.shortLabel}</span>
      </nav>

      {/* Hero Section */}
      <section className="rounded-3xl bg-gradient-to-b from-navy-850 via-navy-800 to-navy-900 border border-slate-750/80 p-6 sm:p-10 lg:p-12 shadow-2xl space-y-6">
        <div className="space-y-3 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-magenta-500/10 border border-magenta-500/30 text-magenta-300 text-xs font-semibold">
            <MapPin className="w-3.5 h-3.5 text-magenta-400 shrink-0" />
            <span>{page.badge}</span>
          </div>

          <h1 className="font-serif text-2xl sm:text-4xl lg:text-[42px] font-extrabold text-white tracking-tight leading-tight">
            {page.h1}
          </h1>

          {page.urduSubtitle && (
            <p className="text-sm sm:text-base font-urdu text-amber-300/95 leading-relaxed" dir="rtl">
              {page.urduSubtitle}
            </p>
          )}
        </div>

        <div className="space-y-3 max-w-3xl text-sm sm:text-base text-slate-300 leading-relaxed">
          {(page.intro || []).map((paragraph, idx) => (
            <p key={idx}>{paragraph}</p>
          ))}
        </div>

        {/* Highlights Grid */}
        {page.highlights && page.highlights.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            {page.highlights.map((item, idx) => (
              <div
                key={idx}
                className="flex items-start gap-2.5 p-3.5 rounded-xl bg-navy-900/70 border border-slate-750/80 text-xs sm:text-sm text-slate-200"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Link to="/register">
            <Button variant="primary" size="md" icon={UserPlus} className="font-bold">
              Create Free Profile
            </Button>
          </Link>
          <Link to={fullSearchUrl}>
            <Button variant="secondary" size="md" icon={Search}>
              Open Full Search Filters
            </Button>
          </Link>
        </div>
      </section>

      {/* Live Matching Profiles */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <Badge variant="magenta" size="sm">Active Profiles</Badge>
            <h2 className="font-serif text-xl sm:text-2xl font-extrabold text-white mt-1.5">
              Recent {page.shortLabel} Matrimonial Profiles
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Zero public photos or phone numbers. Register free to shortlist and send formal proposals.
            </p>
          </div>
          <Link
            to={fullSearchUrl}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-magenta-400 hover:text-magenta-300 transition-colors shrink-0"
          >
            <span>View all in Search</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {isLoading ? (
          <div className="py-10">
            <LoadingState text={`Loading ${page.shortLabel} profiles...`} />
          </div>
        ) : items.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {items.map((item) =>
              item._itemType === 'listing' ? (
                <AssistedListingCard key={`listing-${item.listing_code}`} listing={item} />
              ) : (
                <ProfileCard key={`profile-${item.profile_code}`} profile={item} />
              )
            )}
          </div>
        ) : (
          <Card className="p-6 sm:p-8 bg-navy-800/80 border border-slate-750 text-center space-y-3">
            <Sparkles className="w-8 h-8 text-magenta-400 mx-auto" />
            <h3 className="text-base sm:text-lg font-bold text-white">
              Be Among the First {page.shortLabel} Families Listed Here
            </h3>
            <p className="text-xs sm:text-sm text-slate-400 max-w-lg mx-auto">
              New profiles are added regularly. Create your free private matrimonial profile today or browse all active profiles across Pakistan.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link to="/register">
                <Button variant="primary" size="sm">Register Free Profile</Button>
              </Link>
              <Link to="/search">
                <Button variant="secondary" size="sm">Browse All Pakistan Profiles</Button>
              </Link>
            </div>
          </Card>
        )}
      </section>

      {/* Privacy Notice Strip */}
      <section className="rounded-2xl bg-navy-850/90 border border-slate-750 p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center gap-4">
        <div className="w-11 h-11 rounded-xl bg-magenta-500/15 border border-magenta-500/30 flex items-center justify-center text-magenta-400 shrink-0">
          <Lock className="w-5 h-5" />
        </div>
        <div className="space-y-1 text-xs sm:text-sm text-slate-300">
          <h3 className="font-bold text-white text-sm sm:text-base">
            Privacy-First Process &amp; Independent Family Due Diligence
          </h3>
          <p className="text-slate-400 leading-relaxed">
            RaabtaNow keeps photos and phone numbers hidden from the public and requires mutual proposal acceptance before contact unlock. Because profile details are self-submitted by families and candidates, we always encourage independent real-world family verification before proceeding toward Nikah.
          </p>
        </div>
      </section>

      {/* Local FAQs (All answers kept in DOM for search engine indexing) */}
      {page.faqs && page.faqs.length > 0 && (
        <section className="max-w-3xl mx-auto space-y-5">
          <div className="text-center space-y-1.5">
            <Badge variant="magenta" size="sm">Questions &amp; Answers</Badge>
            <h2 className="font-serif text-xl sm:text-2xl font-extrabold text-white">
              Frequently Asked Questions — {page.shortLabel}
            </h2>
          </div>

          <div className="space-y-3">
            {page.faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={idx}
                  className="rounded-2xl bg-navy-800 border border-slate-750 overflow-hidden"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full text-left p-4 sm:p-5 flex items-center justify-between gap-4 focus:outline-none cursor-pointer"
                  >
                    <h3 className="font-bold text-sm sm:text-base text-white">
                      {faq.q}
                    </h3>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-magenta-400' : ''
                      }`}
                    />
                  </button>
                  <div
                    className={`${
                      isOpen ? 'block' : 'hidden'
                    } px-4 pb-5 sm:px-5 text-xs sm:text-sm text-slate-300 leading-relaxed border-t border-slate-750/70 pt-3`}
                  >
                    <p>{faq.a}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Cross-Linked Related Cities & Categories */}
      {relatedPages.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-serif text-lg sm:text-xl font-bold text-white">
            Explore Related Cities, Overseas &amp; Rishta Categories
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {relatedPages.map((rel) => (
              <Link
                key={rel.slug}
                to={`/${rel.slug}`}
                className="p-3.5 rounded-xl bg-navy-800/80 hover:bg-navy-800 border border-slate-750 hover:border-magenta-500/50 transition-all group"
              >
                <span className="block text-xs sm:text-sm font-bold text-white group-hover:text-magenta-300 transition-colors">
                  {rel.shortLabel}
                </span>
                <span className="block text-[11px] text-slate-400 mt-0.5 truncate">
                  {rel.badge}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Related Marriage Guides */}
      {relatedGuides.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-serif text-lg sm:text-xl font-bold text-white flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-magenta-400" />
              <span>Helpful Pakistani Rishta Guides</span>
            </h2>
            <Link to="/guides" className="text-xs font-semibold text-magenta-400 hover:text-magenta-300">
              All Guides →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {relatedGuides.map((g) => (
              <Link
                key={g.slug}
                to={`/guides/${g.slug}`}
                className="p-4 rounded-2xl bg-navy-800/80 hover:bg-navy-800 border border-slate-750 hover:border-magenta-500/50 transition-all flex flex-col justify-between gap-3 group"
              >
                <div>
                  <span className="text-[11px] font-semibold text-magenta-300">{g.category}</span>
                  <h3 className="text-sm font-bold text-white group-hover:text-magenta-300 transition-colors mt-1 leading-snug">
                    {g.title}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1.5 line-clamp-2">{g.excerpt}</p>
                </div>
                <span className="text-xs font-semibold text-magenta-400">Read Guide →</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
