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
import SEOHead from '../../components/seo/SEOHead';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import LoadingState from '../../components/ui/LoadingState';
import SectionDecorations from '../../components/ui/SectionDecorations';
import ProfileCard from '../../components/profile/ProfileCard';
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
      const resProfiles = await searchProfiles(queryFilters).catch(() => ({ data: [] }));
      return (resProfiles?.data || []).slice(0, 9);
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
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-[13.5px] text-[#625B6E] px-1">
        <Link to="/" className="hover:text-[#6941A5] font-medium transition-colors">Home</Link>
        <ChevronRight className="w-3.5 h-3.5 text-[#777080] shrink-0" />
        <Link to="/search" className="hover:text-[#6941A5] font-medium transition-colors">Browse Profiles</Link>
        <ChevronRight className="w-3.5 h-3.5 text-[#777080] shrink-0" />
        <span className="text-[#29243A] font-semibold">{page.shortLabel}</span>
      </nav>

      {/* Hero Section */}
      <section className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-[#F7F3FA] via-white to-[#FFFDF9] border border-[#E7E0EE] p-6 sm:p-10 lg:p-12 shadow-[0_12px_36px_-12px_rgba(41,36,58,0.08)] space-y-6">
        <SectionDecorations variant="hero" />

        <div className="space-y-3 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#E9DFF2] text-[#29243A] text-[13px] font-semibold">
            <MapPin className="w-3.5 h-3.5 text-[#9D174D] shrink-0" />
            <span>{page.badge}</span>
          </div>

          <h1 className="text-[30px] sm:text-[40px] lg:text-[44px] font-[750] text-[#29243A] tracking-tight leading-tight">
            {page.h1}
          </h1>

          {page.urduSubtitle && (
            <p className="text-sm sm:text-base font-urdu text-[#6941A5] font-semibold leading-relaxed" dir="rtl">
              {page.urduSubtitle}
            </p>
          )}
        </div>

        <div className="space-y-3 max-w-3xl text-base sm:text-[16.5px] text-[#514B5D] leading-[1.65] font-[450]">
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
                className="flex items-start gap-2.5 p-3.5 rounded-xl bg-white border border-[#E7E0EE] shadow-2xs text-[14.5px] font-medium text-[#30283D]"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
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
            <h2 className="text-[24px] sm:text-[30px] font-bold text-[#30283D] mt-1.5 leading-tight">
              Recent {page.shortLabel} Matrimonial Profiles
            </h2>
            <p className="text-[14.5px] sm:text-[15.5px] text-[#514B5D] mt-1 font-[450]">
              Zero public photos or phone numbers. Register free to shortlist and send formal proposals.
            </p>
          </div>
          <Link
            to={fullSearchUrl}
            className="inline-flex items-center gap-1.5 text-[14.5px] font-semibold text-[#6941A5] hover:text-[#29243A] transition-colors shrink-0"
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
            {items.map((item) => (
              <ProfileCard key={`profile-${item.profile_code}`} profile={item} />
            ))}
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
      <section className="rounded-2xl bg-[#F7F3FA] border border-[#E7E0EE] p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center gap-4">
        <div className="w-11 h-11 rounded-xl bg-white border border-[#E2D6EE] flex items-center justify-center text-[#6941A5] shrink-0">
          <Lock className="w-5 h-5" />
        </div>
        <div className="space-y-1 text-[14.5px] sm:text-[15.5px]">
          <h3 className="font-semibold text-[#30283D] text-[18px] sm:text-[20px]">
            Privacy-First Process &amp; Independent Family Due Diligence
          </h3>
          <p className="text-[#514B5D] leading-relaxed font-[450]">
            RaabtaNow keeps photos and phone numbers hidden from the public and requires mutual proposal acceptance before contact unlock. Because profile details are self-submitted by families and candidates, we always encourage independent real-world family verification before proceeding toward Nikah.
          </p>
        </div>
      </section>

      {/* Local FAQs (All answers kept in DOM for search engine indexing) */}
      {page.faqs && page.faqs.length > 0 && (
        <section className="max-w-3xl mx-auto space-y-5">
          <div className="text-center space-y-1.5">
            <Badge variant="magenta" size="sm">Questions &amp; Answers</Badge>
            <h2 className="text-[24px] sm:text-[30px] font-bold text-[#30283D]">
              Frequently Asked Questions — {page.shortLabel}
            </h2>
          </div>

          <div className="space-y-3">
            {page.faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={idx}
                  className="lp-card rounded-2xl overflow-hidden"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full text-left p-4 sm:p-5 flex items-center justify-between gap-4 focus:outline-none cursor-pointer"
                  >
                    <h3 className="font-semibold text-[16px] sm:text-[17.5px] text-[#30283D]">
                      {faq.q}
                    </h3>
                    <span
                      className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                        isOpen ? 'bg-[#F5C84C] text-[#29243A]' : 'bg-[#F7F3FA] text-[#51475D]'
                      }`}
                    >
                      <ChevronDown
                        className={`w-4 h-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                      />
                    </span>
                  </button>
                  <div
                    className={`${
                      isOpen ? 'block' : 'hidden'
                    } px-4 pb-5 sm:px-5 text-[15px] sm:text-[16px] text-[#514B5D] leading-[1.65] border-t border-[#E7E0EE] pt-3.5 font-[450]`}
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
          <h2 className="text-[22px] sm:text-[26px] font-bold text-[#30283D]">
            Explore Related Cities, Overseas &amp; Rishta Categories
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {relatedPages.map((rel) => (
              <Link
                key={rel.slug}
                to={`/${rel.slug}`}
                className="lp-card lp-card-hover p-3.5 rounded-xl transition-all group"
              >
                <span className="block text-[14px] font-semibold text-[#30283D] group-hover:text-[#6941A5] transition-colors">
                  {rel.shortLabel}
                </span>
                <span className="block text-xs text-[#625B6E] mt-0.5 truncate">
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
            <h2 className="text-[22px] sm:text-[26px] font-bold text-[#30283D] flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-[#6941A5]" />
              <span>Helpful Pakistani Rishta Guides</span>
            </h2>
            <Link to="/guides" className="text-[14px] font-semibold text-[#6941A5] hover:text-[#29243A]">
              All Guides →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {relatedGuides.map((g) => (
              <Link
                key={g.slug}
                to={`/guides/${g.slug}`}
                className="lp-card lp-card-hover p-4 sm:p-5 rounded-2xl transition-all flex flex-col justify-between gap-3 group"
              >
                <div>
                  <span className="inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#F7F3FA] border border-[#E2D6EE] text-[#6941A5]">{g.category}</span>
                  <h3 className="text-[16px] font-semibold text-[#30283D] group-hover:text-[#6941A5] transition-colors mt-2 leading-snug">
                    {g.title}
                  </h3>
                  <p className="text-[14px] text-[#514B5D] mt-1.5 line-clamp-2">{g.excerpt}</p>
                </div>
                <span className="text-[13.5px] font-semibold text-[#6941A5] group-hover:text-[#29243A]">Read Guide →</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
