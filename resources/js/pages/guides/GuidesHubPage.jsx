import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Clock, ArrowRight, Search, CheckCircle2, ChevronRight } from 'lucide-react';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import SectionDecorations from '../../components/ui/SectionDecorations';
import SEOHead from '../../components/seo/SEOHead';
import { guidesData } from '../../data/guidesData';

export default function GuidesHubPage() {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const categories = ['All', ...new Set(guidesData.map((g) => g.category))];

  const filteredGuides = guidesData.filter((guide) => {
    const matchesCategory = selectedCategory === 'All' || guide.category === selectedCategory;
    const matchesSearch =
      guide.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      guide.urduTitle.includes(searchQuery) ||
      guide.excerpt.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="max-w-6xl mx-auto space-y-8 sm:space-y-12 pb-12 pt-1 sm:pt-2">
      <SEOHead
        title="Marriage Guides & Pakistani Rishta Tips | RaabtaNow"
        description="Expert guides on Pakistani matrimonial meetings, rishta biodata creation, joint family questions, and Islamic Nikah guidelines on RaabtaNow."
        canonicalPath="/guides"
      />

      {/* Breadcrumb Navigation */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[13.5px] text-[#625B6E] px-1">
        <Link to="/" className="hover:text-[#6941A5] font-medium transition-colors">Home</Link>
        <ChevronRight className="w-3.5 h-3.5 text-[#777080] shrink-0" />
        <span className="text-[#29243A] font-semibold">Marriage Guides &amp; Advice (رہنمائی)</span>
      </nav>

      {/* Header Hero */}
      <div className="relative isolate overflow-hidden rounded-3xl bg-[#F7F3FA] border border-[#E7E0EE] p-6 sm:p-10 text-center space-y-4">
        <SectionDecorations variant="trust" />
        <div className="max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#E9DFF2] text-[#29243A] text-[13px] sm:text-sm font-semibold">
            <BookOpen className="w-4 h-4 text-[#6941A5] shrink-0" />
            <span>RaabtaNow Knowledge Hub • رشتہ رہنمائی و مشورے</span>
          </div>
          <h1 className="text-[30px] sm:text-[40px] md:text-[46px] font-[750] text-[#29243A] tracking-tight leading-tight">
            Pakistani Marriage Guides &amp; Rishta Advice
          </h1>
          <p className="text-[#514B5D] text-base sm:text-[17px] leading-[1.65] font-[450]">
            Practical, respectful, and culturally informed advice to help you and your family navigate the rishta process with confidence, dignity, and peace of mind.
          </p>

          {/* Search Bar */}
          <div className="relative w-full max-w-lg mx-auto pt-1">
            <Search className="w-4 h-4 sm:w-5 sm:h-5 text-[#51475D] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search questions, tips, biodata guides..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 sm:pl-11 pr-4 py-2.5 sm:py-3 rounded-xl bg-white border border-[#D6CEE2] text-[#29243A] placeholder-[#898294] text-[15px] font-medium focus:outline-none transition-colors"
            />
          </div>

          {/* Category Chips */}
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-xl text-[13.5px] sm:text-[14px] transition-all cursor-pointer ${
                  selectedCategory === cat
                    ? 'lp-btn-yellow font-[650]'
                    : 'bg-white border border-[#DBD3E6] text-[#514B5D] hover:text-[#29243A] hover:bg-[#FFFDF9] font-medium'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Articles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
        {filteredGuides.map((guide) => (
          <Link
            key={guide.slug}
            to={`/guides/${guide.slug}`}
            className="group block h-full"
          >
            <div className="h-full lp-card lp-card-hover rounded-2xl p-5 sm:p-6 transition-all duration-200 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <Badge variant="magenta" size="sm">
                    {guide.category}
                  </Badge>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[#777080]">
                    <Clock className="w-3.5 h-3.5 text-[#777080]" />
                    {guide.readTime}
                  </span>
                </div>

                <div className="text-right mb-2">
                  <span className="text-xs sm:text-sm font-urdu text-[#6941A5] leading-relaxed block font-semibold" dir="rtl">
                    {guide.urduTitle}
                  </span>
                </div>

                <h2 className="text-[18px] sm:text-[20px] font-semibold text-[#30283D] group-hover:text-[#6941A5] transition-colors mb-2 leading-snug">
                  {guide.title}
                </h2>

                <p className="text-[14.5px] text-[#514B5D] line-clamp-3 leading-relaxed mb-4 font-[450]">
                  {guide.excerpt}
                </p>
              </div>

              <div className="pt-3 border-t border-[#E7E0EE] flex items-center justify-between text-[13.5px] text-[#6941A5] font-semibold group-hover:text-[#29243A]">
                <span>Read Full Guide (مکمل مضمون)</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          </Link>
        ))}
      </div>

      {filteredGuides.length === 0 && (
        <div className="text-center py-12 bg-white rounded-2xl border border-[#EEE9F1] my-6">
          <BookOpen className="w-10 h-10 text-[#77717E] mx-auto mb-3" />
          <h3 className="text-sm font-bold text-[#29243A]">No articles found</h3>
          <p className="text-xs text-[#77717E] mt-1">Try clearing your search query or selecting a different category.</p>
        </div>
      )}

      {/* Bottom CTA Banner */}
      <div className="rounded-2xl sm:rounded-3xl bg-gradient-to-br from-[#F7F3FA] via-white to-[#FEF8E8] border border-[#E9DFF2] p-6 sm:p-10 text-center sm:text-left relative overflow-hidden shadow-sm">
        <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-6 sm:gap-8">
          <div className="max-w-2xl text-center sm:text-left">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold mb-3">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Dignified Halal Matchmaking</span>
            </span>
            <h2 className="text-xl sm:text-2xl md:text-3xl font-serif font-bold text-[#29243A] mb-2">
              Ready to Find Your Compatible Life Partner?
            </h2>
            <p className="text-xs sm:text-sm text-[#77717E] leading-relaxed">
              RaabtaNow keeps your search private: zero public photos, hidden phone numbers, and mutual consent before sharing contacts. Create a free profile for yourself or your family today.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 shrink-0 w-full sm:w-auto">
            <Link to="/register" className="w-full sm:w-auto">
              <Button variant="primary" size="md" className="w-full font-bold">
                Create Free Profile
              </Button>
            </Link>
            <Link to="/search" className="w-full sm:w-auto">
              <Button variant="secondary" size="md" className="w-full">
                Browse Profiles
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
