import React from 'react';
import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';
import Button from '../components/ui/Button';
import SectionDecorations from '../components/ui/SectionDecorations';

export default function NotFoundPage() {
  return (
    <div className="relative isolate flex flex-col items-center justify-center py-20 sm:py-24 text-center max-w-lg mx-auto px-4 overflow-hidden rounded-3xl">
      <SectionDecorations variant="faq" />
      <span className="text-6xl font-serif font-extrabold gradient-text mb-3">404</span>
      <h1 className="text-2xl font-serif font-bold text-[#29243A] mb-2">Page Not Found</h1>
      <p className="text-sm text-[#77717E] mb-8">
        The page you are looking for does not exist, has expired, or has been moved.
      </p>
      <Link to="/">
        <Button variant="primary" icon={Home} size="lg">
          Return to Home
        </Button>
      </Link>
    </div>
  );
}
