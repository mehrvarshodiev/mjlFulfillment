import { createServer } from "vite";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const origin = "https://mjlfulfillment.vercel.app";
const languages = ["", "en", "zh", "ky", "kk", "uz", "tg"];
const pages = ["", "services", "china", "about", "contacts", "app", "login", "userprofile"];
const routes = languages.flatMap((language) =>
  pages.map((page) => {
    const prefix = language ? `/${language}` : "";
    if (!page) return prefix ? `${prefix}/` : "/";
    return `${prefix}/${page}`;
  })
);

function escapeAttribute(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function renderHeadElement(element) {
  const attributes = Object.entries(element.props)
    .map(([name, value]) => `${name}="${escapeAttribute(value)}"`)
    .join(" ");
  return `<${element.type} ${attributes}>`;
}

function outputFileForRoute(route) {
  if (route === "/") return path.resolve("dist/index.html");
  const segments = route.split("/").filter(Boolean);
  return path.resolve("dist", ...segments, "index.html");
}

const template = await readFile(path.resolve("dist/index.html"), "utf8");
const vite = await createServer({
  configFile: path.resolve("vite.config.ts"),
  server: { middlewareMode: true },
  appType: "custom",
  logLevel: "error"
});

try {
  const { prerender } = await vite.ssrLoadModule("/src/prerender.tsx");
  for (const route of routes) {
    const result = await prerender({ url: new URL(route, origin).toString() });
    const tags = [...result.head.elements].map(renderHeadElement).join("\n    ");
  const jsonLd = (result.head.structuredData ?? []).map(({ id, data }) =>
    `<script id="${escapeAttribute(id)}" type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\\\u003c")}</script>`
  ).join("\n    ");
    const html = template
      .replace('<html lang="ru">', `<html lang="${escapeAttribute(result.head.lang)}">`)
      .replace(/<title>.*?<\/title>/s, "<title>" + escapeAttribute(result.head.title) + "</title>")
      .replace('<div id="root"></div>', `<div id="root">${result.html}</div>`)
      .replace("</head>", `    ${tags}\n    ${jsonLd}\n  </head>`);
    const output = outputFileForRoute(route);
    await mkdir(path.dirname(output), { recursive: true });
    await writeFile(output, html, "utf8");
  }
  process.stdout.write("Prerendered " + routes.length + " static pages (RU, EN, ZH, KY, KK, UZ, TG).");
} finally {
  await vite.close();
}
