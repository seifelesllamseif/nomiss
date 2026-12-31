import { Button } from "@/components/ui/button"
import { Globe } from "@/icons"
import { Check } from "lucide-react"
import { cn } from "@/lib/utils"
import { unfolds } from "@/motion"
import { useState } from "react"
import { siAlgolia, siAndroid, siAngular, siAnthropic, siApollographql, siApple, siAstro, siAuth0, siBetterauth, siBetterstack, siBiome, siBitbucket, siBrowserslist, siBun, siBunnydotnet, siCaddy, siClaude, siClerk, siCloudflare, siCloudinary, siCodeberg, siCoderabbit, siContentful, siCypress, siDart, siDatadog, siDeno, siDevdotto, siDevelopmentcontainers, siDiagramsdotnet, siDigitalocean, siDjango, siDocker, siDotnet, siDrizzle, siElasticsearch, siEslint, siExcalidraw, siExpo, siFastapi, siFigma, siFirebase, siFlask, siFlutter, siForgejo, siFramer, siGitea, siGithub, siGithubactions, siGithubpages, siGitlab, siGo, siGoogle, siGoogleanalytics, siGooglechrome, siGooglecloud, siGooglemaps, siGrafana, siGraphql, siHetzner, siHuggingface, siI18next, siInstatus, siJavascript, siJest, siKotlin, siKubernetes, siLangchain, siLaravel, siLeaflet, siLemonsqueezy, siLighthouse, siLinux, siLivekit, siMailchimp, siMapbox, siMarkdown, siMeilisearch, siMermaid, siMixpanel, siModelcontextprotocol, siMongodb, siMysql, siNeon, siNetlify, siNextdotjs, siNginx, siNodedotjs, siNpm, siNuxt, siOllama, siOwasp, siPaddle, siPaypal, siPlausibleanalytics, siPenpot, siPhp, siPlanetscale, siPnpm, siPostgresql, siPosthog, siPrettier, siPrisma, siPusher, siPwa, siPython, siRabbitmq, siRadixui, siReact, siReacthookform, siReactquery, siRedis, siRedux, siRemix, siRender, siResend, siRevenuecat, siRollbar, siRuby, siRubyonrails, siRuff, siRust, siSafari, siSanity, siScalar, siSentry, siShadcnui, siShopify, siSketch, siSocketdotio, siSqlite, siStorybook, siStrapi, siStripe, siSupabase, siSvelte, siSwift, siTailwindcss, siTelegram, siTerraform, siThreedotjs, siTrpc, siTurborepo, siTypescript, siUmami, siUpptime, siUpstash, siUptimekuma, siVercel, siVite, siVitest, siVuedotjs, siWhatsapp, siWikipedia, siWordpress, siXcode, siYarn, siZod, type SimpleIcon } from "simple-icons"

const ICONS: SimpleIcon[] = [siAlgolia, siAndroid, siAngular, siAnthropic, siApollographql, siApple, siAstro, siAuth0, siBetterauth, siBetterstack, siBiome, siBitbucket, siBrowserslist, siBun, siBunnydotnet, siCaddy, siClaude, siClerk, siCloudflare, siCloudinary, siCodeberg, siCoderabbit, siContentful, siCypress, siDart, siDatadog, siDeno, siDevdotto, siDevelopmentcontainers, siDiagramsdotnet, siDigitalocean, siDjango, siDocker, siDotnet, siDrizzle, siElasticsearch, siEslint, siExcalidraw, siExpo, siFastapi, siFigma, siFirebase, siFlask, siFlutter, siForgejo, siFramer, siGitea, siGithub, siGithubactions, siGithubpages, siGitlab, siGo, siGoogle, siGoogleanalytics, siGooglechrome, siGooglecloud, siGooglemaps, siGrafana, siGraphql, siHetzner, siHuggingface, siI18next, siInstatus, siJavascript, siJest, siKotlin, siKubernetes, siLangchain, siLaravel, siLeaflet, siLemonsqueezy, siLighthouse, siLinux, siLivekit, siMailchimp, siMapbox, siMarkdown, siMeilisearch, siMermaid, siMixpanel, siModelcontextprotocol, siMongodb, siMysql, siNeon, siNetlify, siNextdotjs, siNginx, siNodedotjs, siNpm, siNuxt, siOllama, siOwasp, siPaddle, siPaypal, siPlausibleanalytics, siPenpot, siPhp, siPlanetscale, siPnpm, siPostgresql, siPosthog, siPrettier, siPrisma, siPusher, siPwa, siPython, siRabbitmq, siRadixui, siReact, siReacthookform, siReactquery, siRedis, siRedux, siRemix, siRender, siResend, siRevenuecat, siRollbar, siRuby, siRubyonrails, siRuff, siRust, siSafari, siSanity, siScalar, siSentry, siShadcnui, siShopify, siSketch, siSocketdotio, siSqlite, siStorybook, siStrapi, siStripe, siSupabase, siSvelte, siSwift, siTailwindcss, siTelegram, siTerraform, siThreedotjs, siTrpc, siTurborepo, siTypescript, siUmami, siUpptime, siUpstash, siUptimekuma, siVercel, siVite, siVitest, siVuedotjs, siWhatsapp, siWikipedia, siWordpress, siXcode, siYarn, siZod]

const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "")
const ALIAS: Record<string, string> = { drawio: "diagramsdotnet", mcp: "modelcontextprotocol", mcpinspector: "modelcontextprotocol", plausible: "plausibleanalytics", chrome: "googlechrome", tailwind: "tailwindcss", shadcn: "shadcnui", radix: "radixui", postgres: "postgresql", node: "nodedotjs", vue: "vuedotjs", tanstackquery: "reactquery", bunny: "bunnydotnet", bunnycdn: "bunnydotnet", rails: "rubyonrails", golang: "go", ga4: "googleanalytics", socketio: "socketdotio", threejs: "threedotjs" }
const BY = new Map<string, SimpleIcon>()
for (const i of ICONS) { BY.set(i.slug, i); BY.set(key(i.title), i) }
export const find = (name: string) => BY.get(ALIAS[key(name)] ?? key(name))

function tone(hex: string) {
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  const l = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return l < 0.2 || l > 0.85 ? undefined : `#${hex}`
}

export const Logo = ({ icon, className }: { icon: SimpleIcon; className: string }) => (
  <svg viewBox={import.meta.env.DEV ? "0 0 24 24" : "0 0 120 120"} aria-hidden className={cn("shrink-0 fill-current", className)} style={{ color: tone(icon.hex) }}><path d={icon.path} /></svg>
)

/** Where each is at home: by the first part of its address, or by the name before it. */
const SITES = new Map(`algolia.com android=developer.android.com angular.dev anthropic.com apollographql.com apple=developer.apple.com astro.build auth0.com axum=docs.rs/axum betterauth=better-auth.com betterstack.com biome=biomejs.dev bun.sh bunnydotnet=bunny.net caddy=caddyserver.com claude.ai clerk.com cloudflare.com cloudinary.com contentful.com convex.dev cypress.io dart.dev datadog=datadoghq.com deno.com digitalocean.com django=djangoproject.com docker.com dotnet=dotnet.microsoft.com drizzle=orm.drizzle.team elasticsearch=elastic.co electron=electronjs.org eslint.org expo.dev express=expressjs.com fastapi=fastapi.tiangolo.com fastify.dev figma.com firebase=firebase.google.com flask=flask.palletsprojects.com flutter.dev framer.com github.com githubactions=github.com/features/actions gitlab.com go.dev googleanalytics=analytics.google.com googlecloud=cloud.google.com grafana.com graphql.org hetzner.com hono.dev huggingface.co i18next.com java=dev.java jest=jestjs.io kotlin=kotlinlang.org kubernetes.io langchain.com laravel.com lemonsqueezy.com mailchimp.com mapbox.com meilisearch.com modelcontextprotocol.io mongodb.com mysql.com neon.com netlify.com nextdotjs=nextjs.org nginx.org nodedotjs=nodejs.org npm=npmjs.com nuxt.com ollama.com openai.com paddle.com paypal=developer.paypal.com php.net planetscale.com plausibleanalytics=plausible.io playwright.dev pnpm.io postgresql.org posthog.com prettier.io prisma.io python.org rabbitmq.com radixui=radix-ui.com railway.com react.dev reacthookform=react-hook-form.com reactnative.dev reactquery=tanstack.com/query redis.io redux=redux.js.org remix.run render.com resend.com revenuecat.com ruby=ruby-lang.org rubyonrails.org ruff=docs.astral.sh/ruff rust=rust-lang.org sanity.io sentry.io shadcnui=ui.shadcn.com shopify=shopify.dev socketdotio=socket.io spring.io sqlite.org storybook=storybook.js.org strapi.io stripe.com supabase.com svelte.dev swift.org tailwindcss.com tauri=tauri.app terraform=developer.hashicorp.com/terraform threedotjs=threejs.org tokio.rs trpc.io turborepo.dev typescript=typescriptlang.org upstash.com vercel.com vite.dev vitest.dev vuedotjs=vuejs.org wordpress.org xcode=developer.apple.com/xcode zod.dev`.split(" ").map((s) => { const [name, site = name] = s.split("="); return [name.split(".")[0], `https://${site}`] }))
/** What opens somebody's site: its icon tips its hat. */
const HAT = "transition-[scale,rotate] duration-300 ease-swing motion-reduce:transition-none"

export function Stack({ names }: { names: string[] }) {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2 text-[15px]">
      {names.map((name) => {
        const icon = find(name), site = SITES.get(icon?.slug ?? key(name)), look = "inline-flex items-center gap-2"
        const it = <>{icon && <Logo icon={icon} className={cn("size-4", HAT, "group-hover/site:-rotate-12 group-hover/site:scale-125")} />}{name}</>
        return <li key={name} className={look}>{site ? <a href={site} target="_blank" rel="noreferrer" className={cn(look, "group/site rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50")}>{it}</a> : it}</li>
      })}
    </ul>
  )
}

export function StackIcons({ names, max = 8 }: { names: string[]; max?: number }) {
  const icons = names.map(find).filter((i): i is SimpleIcon => !!i).slice(0, max)
  const rest = names.length - icons.length
  return (
    <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
      {icons.map((i) => <Logo key={i.slug} icon={i} className="size-3.5" />)}
      {rest > 0 && <span className="text-xs leading-none text-muted-foreground">+{rest}</span>}
    </span>
  )
}

/** Whose site a tool lives on, for one with no icon of its own. */
const HOSTS: [RegExp, string][] = [[/github\.com$/, "github"], [/anthropic\.com$/, "anthropic"], [/(^|\.)(google|web\.dev|abseil)(\.\w+)?$/, "google"], [/gitlab\.com$/, "gitlab"], [/cloudflare\.com$/, "cloudflare"], [/wikipedia\.org$/, "wikipedia"], [/dev\.to$/, "devdotto"], [/developer\.chrome\.com$/, "googlechrome"]]
const words = (s: string) => s.split(" ")
/** The icon of the tool by its name, whole or its first words, or else of the site it is on. */
const toolIcon = (name: string, url: string) => {
  const host = URL.canParse(url) ? new URL(url).hostname : ""
  return find(name) ?? find(words(name).slice(0, 2).join(" ")) ?? find(words(name)[0]) ?? BY.get(HOSTS.find(([at]) => at.test(host))?.[1] ?? "")
}

const inHtml = (html: string) => [...new DOMParser().parseFromString(html, "text/html").querySelectorAll("li")]
const nameIn = (li: Element) => li.querySelector("b")?.textContent ?? ""
export const toolNames = (html = "") => inHtml(html).map(nameIn)
const isIn = (stack: string[], tool: string) => stack.some((name) => { const [a, b] = [name.toLowerCase(), tool.toLowerCase()]; return a === b || a.startsWith(`${b} `) || b.startsWith(`${a} `) })

const FEW = 5
const ToolIcon = ({ li, className }: { li: Element; className?: string }) => {
  const icon = toolIcon(nameIn(li), li.querySelector("a")?.href ?? "")
  return icon ? <Logo icon={icon} className={cn("size-4", className)} /> : <Globe aria-hidden className={cn("size-4 shrink-0 text-muted-foreground", className)} />
}
/** The icons of a step's tools, in a row. */
export const ToolIcons = ({ html }: { html: string }) => <span className="mt-1.5 flex flex-wrap gap-2">{inHtml(html).map((li) => <ToolIcon key={nameIn(li)} li={li} />)}</span>

/** The entry with its name as the link, and not once more at its end. Its links leave the map open. */
function named(li: Element) {
  const it = li.cloneNode(true) as Element, name = it.querySelector("b"), link = [...it.querySelectorAll("a")].at(-1)
  if (name && link) { name.before(link); link.replaceChildren(name) }
  for (const a of it.querySelectorAll("a")) { a.target = "_blank"; a.rel = "noreferrer" }
  return it.innerHTML
}

/** The catalog's tools for a step, each with its icon in the place of a bullet, those of the project's stack first. `html` is the list as the server writes it. */
export function Tools({ html, stack, className }: { html: string; stack: string[]; className?: string }) {
  const [all, setAll] = useState(false)
  const items = inHtml(html).map((li) => ({ li, used: isIn(stack, nameIn(li)) })).sort((a, b) => +b.used - +a.used)
  return (
    <div className="grid justify-items-start gap-3">
      <ul ref={unfolds} className="-my-1.5 grid grid-cols-1">
        {(all ? items : items.slice(0, FEW)).map(({ li, used }) => (
          <li key={nameIn(li)} ref={unfolds} className="group/site flex gap-3 py-1.5">
            <a href={li.querySelector("a")?.href} target="_blank" rel="noreferrer" tabIndex={-1} aria-hidden className="mt-1.5 h-fit"><ToolIcon li={li} className={cn(HAT, "group-has-[a:hover]/site:-rotate-12 group-has-[a:hover]/site:scale-125")} /></a>
            <div className="min-w-0 flex-1">
              <div className={className} dangerouslySetInnerHTML={{ __html: named(li) }} />
              {used && <p className="flex items-center gap-1.5 text-sm leading-6 font-medium text-success"><Check aria-hidden className="size-4" />In your stack</p>}
            </div>
          </li>
        ))}
      </ul>
      {items.length > FEW && <Button variant="outline" size="sm" aria-expanded={all} onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show all ${items.length}`}</Button>}
    </div>
  )
}
