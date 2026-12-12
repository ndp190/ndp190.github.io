import type { FileNode } from "@/types/files";

type Project = { slug: string; title: string; desc: string; started: string; url?: string; ongoing?: boolean };

// Project start dates, not the date an entry was added to the portfolio.
export const projects: readonly Project[] = [
  {
    slug: "nguyen-talk",
    title: "Nguyen talk - podcast landing page",
    desc: "A landing page for a podcast series featuring career discussions and interviews.",
    started: "2022-06-29",
    url: "https://nguyentalk.com/",
  },
  {
    slug: "cokie",
    title: "Cokie typo fashion ecommerce",
    desc: "An ecommerce web application where users can browse various products and make purchases.",
    started: "2022-12-12",
    url: "https://cokie.store/",
  },
  {
    slug: "running",
    title: "How to train your Nikk",
    desc: "A personal running journal for training plans and workout charts. Sign-in required.",
    started: "2026-12-01",
    url: "https://running.nikkdev.com/",
  },
  {
    slug: "hermes-agent",
    title: "Hermes Agent",
    desc: "A self-hosted AI assistant for my homelab. Work in progress.",
    started: "2026-12-08",
    ongoing: true,
  },
  {
    slug: "print-dashboard",
    title: "Print dashboard",
    desc: "A read-only dashboard for my Bambu Lab X2D, with live status and recent prints.",
    started: "2026-12-12",
    url: "https://print.nikkdev.com/",
  },
];

export function projectFolder(): FileNode {
  const path = "terminal/project";
  const children = projects.map(({ slug, title, desc, started, url, ongoing }) => {
    const content = [`# ${title}`, desc, url].filter(Boolean).join("\n\n");
    return {
      name: slug,
      path: `${path}/${slug}`,
      isDirectory: false,
      content,
      size: new TextEncoder().encode(url ?? content).length,
      timestamp: Date.parse(started),
      linkTarget: url,
      ongoing,
    };
  });
  return { name: "project", path, isDirectory: true, children, timestamp: children.at(-1)?.timestamp };
}
