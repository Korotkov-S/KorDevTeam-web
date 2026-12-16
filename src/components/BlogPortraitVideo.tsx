import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Play } from "lucide-react";
import type { BlogVideo } from "../lib/blogVideo";

export function BlogPortraitVideo({ video, poster, title, orientation }: {
  video: BlogVideo;
  poster?: string;
  title: string;
  orientation?: "landscape";
}) {
  const player = useRef<HTMLVideoElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [opened, setOpened] = useState(false);
  const [failed, setFailed] = useState(false);

  function play() {
    flushSync(() => setOpened(true));
    if (video.embedUrl) {
      frame.current?.focus();
      return;
    }
    player.current?.focus();
    void player.current?.play().catch(() => {});
  }

  const landscape = orientation === "landscape";
  const ratio = landscape ? "aspect-video" : "aspect-[9/16]";
  return (
    <div className={landscape ? "w-full max-w-[70ch]" : "mx-auto w-full max-w-[320px] self-start lg:col-start-1 lg:row-span-2 lg:row-start-1"}>
      {opened ? (video.embedUrl ? (
        <iframe
          ref={frame}
          src={`${video.embedUrl}?autoplay=true`}
          title={title}
          allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className={`${ratio} w-full rounded-[1.5rem] bg-black`}
        />
      ) : (
        <video
          ref={player}
          src={video.url}
          poster={poster || undefined}
          aria-label={title}
          controls
          playsInline
          preload="none"
          onError={() => setFailed(true)}
          className={`${ratio} w-full rounded-[1.5rem] bg-black object-contain`}
        />
      )) : (
        <button
          type="button"
          onClick={play}
          aria-label="Смотреть видео"
          className={`relative isolate flex ${ratio} w-full cursor-pointer items-center justify-center overflow-hidden rounded-[1.5rem] bg-neutral-900 text-white outline-offset-4 focus-visible:outline-2 focus-visible:outline-[var(--public-blue)]`}
        >
          {poster ? <img src={poster} alt="" className="absolute inset-0 -z-10 size-full object-cover" /> : null}
          <span className="flex size-16 items-center justify-center rounded-full bg-black/75">
            <Play className="ml-0.5 size-7 fill-current" aria-hidden="true" />
          </span>
          <span className="absolute bottom-4 right-4 rounded-full bg-black/80 px-3 py-1 text-sm tabular-nums">{video.duration}</span>
        </button>
      )}
      {failed ? <p role="status" className="mt-3 text-sm">Видео временно недоступно.</p> : null}
      {video.embedUrl ? (
        <a className="mt-3 inline-block text-sm font-medium text-[var(--public-blue)] underline underline-offset-4" href={video.url}>
          Открыть на RUTUBE
        </a>
      ) : <noscript><a href={video.url}>Открыть видео</a></noscript>}
    </div>
  );
}
