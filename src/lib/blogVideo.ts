export type BlogVideo = { url: string; duration: string; embedUrl?: string };

const marker = /^ {0,3}\[Видео,\s*(\d{1,3}:[0-5]\d)\]\(([^\s()<>]+)\)[ \t]*$/u;

function videoSource(url: string): Omit<BlogVideo, "duration"> | null {
  if (url.includes("\\")) return null;
  if (!(/^\/(?!\/)/.test(url) || /^https:\/\//i.test(url))) return null;
  try {
    const parsed = new URL(url, "https://kordev.team");
    if (parsed.username || parsed.password) return null;
    if (parsed.origin === "https://rutube.ru" && !parsed.search && !parsed.hash) {
      const id = /^\/video\/([a-f0-9]{32})\/?$/i.exec(parsed.pathname)?.[1]?.toLowerCase();
      if (id) return { url: `https://rutube.ru/video/${id}/`, embedUrl: `https://rutube.ru/play/embed/${id}/` };
    }
    return /\.(mp4|webm)$/i.test(parsed.pathname) ? { url } : null;
  } catch {
    return null;
  }
}

// Only an explicit standalone video block opts into the article player.
export function extractBlogVideo(markdown: string): { video: BlogVideo | null; markdown: string } {
  const lines = markdown.split(/\r?\n/);
  let fence: string | undefined;
  for (let i = 0; i < lines.length; i++) {
    const delimiter = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(lines[i]);
    if (delimiter) {
      if (!fence) fence = delimiter[1];
      else if (delimiter[1][0] === fence[0] && delimiter[1].length >= fence.length && !delimiter[2].trim()) fence = undefined;
      continue;
    }
    if (fence || lines[i - 1]?.trim() || lines[i + 1]?.trim()) continue;
    const match = marker.exec(lines[i]);
    const source = match ? videoSource(match[2]) : null;
    if (!match || !source) continue;
    return {
      video: { ...source, duration: match[1] },
      markdown: [...lines.slice(0, i), ...lines.slice(i + 1)].join("\n").trim(),
    };
  }
  return { video: null, markdown };
}
