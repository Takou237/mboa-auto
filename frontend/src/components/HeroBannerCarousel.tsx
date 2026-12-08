import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';

export interface HeroBannerSlide {
  image: string;
  alt?: string;
  title?: string;
  subtitle?: string;
}

interface HeroBannerCarouselProps {
  slides: HeroBannerSlide[];
  heightClass?: string;
  maxWidthClass?: string;
  overlayClass?: string;
  children?: React.ReactNode;
}

export const SPARE_PARTS_HERO_SLIDES: HeroBannerSlide[] = [
  {
    image: 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=1600&q=80',
    alt: 'Moteurs et pièces mécaniques',
  },
  {
    image: 'https://upload.wikimedia.org/wikipedia/commons/c/c4/Ventilated_2-Piece_Floating_Disc_Curved_Drilled_%26_Slotted_Brake_Rotor.jpg',
    alt: 'Disques et plaquettes de frein',
  },
  {
    image: 'https://upload.wikimedia.org/wikipedia/commons/3/38/Toyota_Wish_Alternator_failure.jpg',
    alt: 'Alternateurs et pièces électriques',
  },
  {
    image: 'https://upload.wikimedia.org/wikipedia/commons/1/10/Clutch_disc_1.jpg',
    alt: 'Embrayage et transmission',
  },
  {
    image: 'https://upload.wikimedia.org/wikipedia/commons/3/37/Honeycomb_radiator_tubes.jpg',
    alt: 'Radiateurs et refroidissement',
  },
];

export const VEHICLE_HERO_SLIDES: Record<string, HeroBannerSlide[]> = {
  car: [
    {
      image: 'https://images.unsplash.com/photo-1511919884226-fd3cad34687c?auto=format&fit=crop&w=1600&q=80',
      alt: 'Voitures de sport et berlines',
    },
    {
      image: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1600&q=80',
      alt: 'Berlines et coupés premium',
    },
    {
      image: 'https://images.unsplash.com/photo-1502877338535-766e1452684a?auto=format&fit=crop&w=1600&q=80',
      alt: 'Véhicules disponibles au Cameroun',
    },
  ],
  moto: [
    {
      image: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=1600&q=80',
      alt: 'Motos et deux-roues',
    },
    {
      image: 'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?auto=format&fit=crop&w=1600&q=80',
      alt: 'Motos sportives et routières',
    },
    {
      image: 'https://images.unsplash.com/photo-1449426468159-d96dbf08f19f?auto=format&fit=crop&w=1600&q=80',
      alt: 'Motos et scooters urbains',
    },
  ],
  pickup: [
    {
      image: 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1600&q=80',
      alt: '4x4 et Pick-up tout-terrain',
    },
    {
      image: 'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=1600&q=80',
      alt: 'SUV et véhicules 4x4',
    },
  ],
  utility: [
    {
      image: 'https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?auto=format&fit=crop&w=1600&q=80',
      alt: 'Camions et poids lourds',
    },
    {
      image: 'https://images.unsplash.com/photo-1519003722824-194d4455a60c?auto=format&fit=crop&w=1600&q=80',
      alt: 'Utilitaires et transport',
    },
  ],
  heavy_machinery: [
    {
      image: 'https://images.unsplash.com/photo-1581094288338-2314dddb7ece?auto=format&fit=crop&w=1600&q=80',
      alt: 'Engins de chantier et BTP',
    },
    {
      image: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1600&q=80',
      alt: 'Pelles hydrauliques et engins lourds',
    },
  ],
};

export function HeroBannerCarousel({
  slides,
  heightClass = 'h-56 sm:h-64',
  maxWidthClass = 'max-w-[1140px]',
  overlayClass = 'bg-gradient-to-r from-[#121316]/85 via-[#121316]/45 to-transparent',
  children,
}: HeroBannerCarouselProps) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    setIndex(0);
  }, [slides]);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [slides.length]);

  const activeSlide = slides[index] || slides[0];

  return (
    <section className={`relative w-full overflow-hidden ${heightClass}`}>
      {slides.map((slide, idx) => (
        <div
          key={`${slide.image}-${idx}`}
          className={`absolute inset-0 transition-opacity duration-700 ${
            idx === index ? 'opacity-100' : 'pointer-events-none opacity-0'
          }`}
        >
          <img
            src={slide.image}
            alt={slide.alt || slide.title || 'MboaAuto'}
            className="h-full w-full object-cover object-center"
          />
          <div className={`absolute inset-0 ${overlayClass}`} />
        </div>
      ))}

      {children ? (
        <div className={`relative z-10 mx-auto flex h-full ${maxWidthClass} flex-col justify-center px-4 sm:px-6`}>
          {children}
        </div>
      ) : (activeSlide?.title || activeSlide?.subtitle) ? (
        <div className={`relative z-10 mx-auto flex h-full ${maxWidthClass} flex-col justify-center px-4 sm:px-6`}>
          {activeSlide.title && (
            <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
              {activeSlide.title}
            </h2>
          )}
          {activeSlide.subtitle && (
            <p className="mt-2 max-w-xl text-sm text-gray-100 sm:text-base">
              {activeSlide.subtitle}
            </p>
          )}
        </div>
      ) : null}

      {slides.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => setIndex((prev) => (prev - 1 + slides.length) % slides.length)}
            aria-label="Slide précédent"
            className="absolute left-3 top-1/2 z-20 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/40 text-white backdrop-blur-sm transition hover:border-[#FA3C00] sm:left-5 sm:h-9 sm:w-9"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setIndex((prev) => (prev + 1) % slides.length)}
            aria-label="Slide suivant"
            className="absolute right-3 top-1/2 z-20 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/40 text-white backdrop-blur-sm transition hover:border-[#FA3C00] sm:right-5 sm:h-9 sm:w-9"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <div className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5">
            {slides.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setIndex(idx)}
                aria-label={`Diapositive ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all ${
                  idx === index ? 'w-6 bg-[#FA3C00]' : 'w-1.5 bg-white/50 hover:bg-white/80'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
