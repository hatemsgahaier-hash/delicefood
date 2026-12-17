import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { UtensilsCrossed } from 'lucide-react';

export default function StartScreen({ onCommander }: { onCommander: () => void }) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from('restaurants')
        .select('start_page_image_url')
        .not('start_page_image_url', 'is', null)
        .order('rating', { ascending: false })
        .limit(1)
        .maybeSingle();
      setImageUrl(data?.start_page_image_url ?? null);
    })();
  }, []);

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {imageUrl ? (
        <>
          <img
            src={imageUrl}
            alt=""
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/30 to-black/50" />
        </>
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-orange-500 via-amber-500 to-orange-600" />
      )}

      <div className="relative z-10 flex flex-col items-center gap-8 px-6 text-center">
        <div className={`w-20 h-20 rounded-3xl flex items-center justify-center shadow-2xl ${imageUrl ? 'bg-white/90' : 'bg-white/20 backdrop-blur-sm'}`}>
          <UtensilsCrossed className={`w-10 h-10 ${imageUrl ? 'text-orange-500' : 'text-white'}`} />
        </div>

        <div>
          <h1 className="text-4xl sm:text-5xl font-extrabold text-white drop-shadow-2xl mb-3 tracking-tight">
            Bienvenue
          </h1>
          <p className="text-lg text-white/90 drop-shadow-lg max-w-md">
            Découvrez nos délicieux plats et commandez en quelques clics
          </p>
        </div>

        <button
          onClick={onCommander}
          className="group relative px-10 py-4 rounded-full bg-orange-500 text-white text-lg font-bold shadow-2xl hover:bg-orange-600 transition-all duration-300 hover:scale-105 active:scale-95"
        >
          <span className="flex items-center gap-2">
            Commander
            <svg
              className="w-5 h-5 group-hover:translate-x-1 transition-transform"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </span>
        </button>
      </div>
    </div>
  );
}
