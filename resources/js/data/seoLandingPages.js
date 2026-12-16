import seoLandingPagesJson from '../../data/seo-landing-pages.json';

export const seoLandingPages = seoLandingPagesJson;

export const cityLandingPages = seoLandingPages.filter((p) => p.group === 'city');
export const overseasLandingPages = seoLandingPages.filter((p) => p.group === 'overseas');
export const categoryLandingPages = seoLandingPages.filter((p) => p.group === 'category');

export function getLandingPageBySlug(slug) {
  return seoLandingPages.find((p) => p.slug === slug) || null;
}

const CITY_SLUG_MAP = {
  Karachi: 'rishta-in-karachi',
  Lahore: 'rishta-in-lahore',
  Islamabad: 'rishta-in-islamabad',
  Rawalpindi: 'rishta-in-rawalpindi',
  Faisalabad: 'rishta-in-faisalabad',
  Multan: 'rishta-in-multan',
  Peshawar: 'rishta-in-peshawar',
  Hyderabad: 'rishta-in-hyderabad',
};

const PROFESSION_SLUG_MAP = {
  'Medical / Healthcare': 'doctor-rishta-pakistan',
  Engineering: 'engineer-rishta-pakistan',
};

const SECT_SLUG_MAP = {
  Sunni: 'sunni-rishta-pakistan',
  Shia: 'shia-rishta-pakistan',
};

export function getCityLandingSlug(city) {
  return city ? CITY_SLUG_MAP[city] || null : null;
}

export function getProfessionLandingSlug(profession) {
  return profession ? PROFESSION_SLUG_MAP[profession] || null : null;
}

export function getSectLandingSlug(sect) {
  return sect ? SECT_SLUG_MAP[sect] || null : null;
}
