import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Clock, ArrowRight, Search, CheckCircle2, ChevronRight } from 'lucide-react';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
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
    <div className="max-w-6xl mx-auto space-y-8 sm:space-y-12 pb-12 pt-2 sm:pt-4">
      <SEOHead
        title="Marriage Guides & Pakistani Rishta Tips | RaabtaNow"
        description="Expert guides on Pakistani matrimonial meetings, rishta biodata creation, joint family questions, and Islamic Nikah guidelines on RaabtaNow."
        canonicalPath="/guides"
      />

      {/* Breadcrumb Navigation */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs sm:text-sm text-slate-400 px-1">
        <Link to="/" className="hover:text-magenta-400 transition-colors">Home</Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-600 shrink-0" />
        <span className="text-slate-300 font-medium">Marriage Guides & Advice (رہنمائی)</span>
      </nav>

      {/* Header Hero */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-magenta-500/10 border border-magenta-500/30 text-magenta-300 text-xs sm:text-sm font-semibold">
          <BookOpen className="w-4 h-4 text-magenta-400 shrink-0" />
          <span>RaabtaNow Knowledge Hub • رشتہ رہنمائی و مشورے</span>
        </div>
        <h1 className="text-2xl sm:text-4xl md:text-5xl font-serif font-extrabold text-white tracking-tight">
          Pakistani Marriage Guides & Rishta Advice
        </h1>
        <p className="text-slate-300 text-sm sm:text-base md:text-lg leading-relaxed">
          Practical, respectful, and culturally informed advice to help you and your family navigate the rishta process with confidence, dignity, and peace of mind.
        </p>

        {/* Search Bar */}
        <div className="relative w-full max-w-lg mx-auto pt-2">
          <Search className="w-4 h-4 sm:w-5 sm:h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search questions, tips, biodata guides..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 sm:pl-11 pr-4 py-2.5 sm:py-3 rounded-xl bg-navy-800 border border-slate-750 text-white placeholder-slate-400 text-xs sm:text-sm focus:outline-none focus:border-magenta-500 transition-colors shadow-inner"
          />
        </div>

        {/* Category Chips */}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-medium transition-all ${
                selectedCategory === cat
                  ? 'bg-magenta-600 text-white shadow-md shadow-magenta-600/30 font-semibold'
                  : 'bg-navy-800 border border-slate-750 text-slate-400 hover:text-white hover:border-slate-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Featured / Articles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
        {filteredGuides.map((guide) => (
          <Link
            key={guide.slug}
            to={`/guides/${guide.slug}`}
            className="group block"
          >
            <div className="h-full bg-navy-800/90 hover:bg-navy-800 border border-slate-750 hover:border-magenta-500/50 rounded-2xl p-5 sm:p-6 transition-all duration-300 hover:shadow-xl hover:shadow-magenta-500/10 flex flex-col justify-between">
              <div>
                {/* Meta pill */}
                <div className="flex items-center justify-between gap-2 mb-3">
                  <Badge variant="magenta" size="sm" className="font-medium">
                    {guide.category}
                  </Badge>
                  <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs text-slate-400">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    {guide.readTime}
                  </span>
                </div>

                {/* Urdu Subtitle */}
                <div className="text-right mb-2">
                  <span className="text-xs sm:text-sm font-urdu text-amber-300 leading-relaxed block font-medium" dir="rtl">
                    {guide.urduTitle}
                  </span>
                </div>

                {/* English Title */}
                <h2 className="text-base sm:text-lg font-bold text-white group-hover:text-magenta-300 transition-colors mb-2 leading-snug">
                  {guide.title}
                </h2>

                {/* Excerpt */}
                <p className="text-xs sm:text-sm text-slate-400 line-clamp-3 leading-relaxed mb-4">
                  {guide.excerpt}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-750/70 flex items-center justify-between text-xs text-magenta-400 font-semibold group-hover:text-magenta-300">
                <span>Read Full Guide (مکمل مضمون)</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          </Link>
        ))}
      </div>

      {filteredGuides.length === 0 && (
        <div className="text-center py-12 bg-navy-800/60 rounded-2xl border border-slate-750 my-6">
          <BookOpen className="w-10 h-10 text-slate-500 mx-auto mb-3" />
          <h3 className="text-sm font-semibold text-white">No articles found</h3>
          <p className="text-xs text-slate-400 mt-1">Try clearing your search query or selecting a different category.</p>
        </div>
      )}

      {/* Bottom CTA Banner */}
      <div className="rounded-2xl sm:rounded-3xl bg-gradient-to-r from-magenta-900/40 via-purple-900/30 to-navy-900 border border-magenta-500/30 p-6 sm:p-10 text-center sm:text-left relative overflow-hidden shadow-2xl">
        <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-6 sm:gap-8">
          <div className="max-w-2xl text-center sm:text-left">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold mb-3">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              Dignified Halal Matchmaking
            </span>
            <h2 className="text-xl sm:text-2xl md:text-3xl font-serif font-bold text-white mb-2">
              Ready to Find Your Compatible Life Partner?
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              RaabtaNow keeps your search private: zero public photos, hidden phone numbers, and mutual consent before sharing contacts. Create a free profile for yourself or your family today.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 shrink-0 w-full sm:w-auto">
            <Link to="/register" className="w-full sm:w-auto">
              <Button variant="primary" size="md" className="w-full font-bold shadow-lg shadow-magenta-600/30">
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
