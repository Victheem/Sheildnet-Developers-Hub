import React from 'react';
import { ExternalLink, PlayCircle } from 'lucide-react';
import { parseVideoEmbed } from '../../utils/mediaEmbed';

interface SmartVideoPlayerProps {
  src: string;
  poster?: string;
  title?: string;
  className?: string;
}

export const SmartVideoPlayer: React.FC<SmartVideoPlayerProps> = ({
  src,
  poster,
  title = 'Property walkthrough video',
  className = 'w-full h-full',
}) => {
  const parsed = parseVideoEmbed(src);

  if (!parsed) {
    return (
      <div className={`${className} flex flex-col items-center justify-center bg-slate-950 text-slate-400 text-xs p-4`}>
        Video link unavailable
      </div>
    );
  }

  if (parsed.kind === 'video') {
    return (
      <video
        src={parsed.safeUrl}
        poster={poster}
        controls
        playsInline
        preload="metadata"
        className={`${className} object-contain bg-black`}
      />
    );
  }

  if (parsed.embedUrl) {
    return (
      <iframe
        src={parsed.embedUrl}
        title={title}
        loading="lazy"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        className={`${className} border-0 bg-black`}
      />
    );
  }

  return (
    <div className={`${className} flex flex-col items-center justify-center bg-slate-950 text-white p-5 text-center gap-3`}>
      <PlayCircle className="w-10 h-10 text-emerald-400" />
      <div>
        <div className="text-xs font-bold">{parsed.platformLabel} Video</div>
        <div className="text-[11px] text-slate-400 mt-0.5 max-w-xs truncate">
          {parsed.safeUrl}
        </div>
      </div>
      <a
        href={parsed.safeUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
      >
        <span>Watch on {parsed.platformLabel}</span>
        <ExternalLink className="w-3.5 h-3.5" />
      </a>
    </div>
  );
};
