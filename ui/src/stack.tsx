import { Button } from "@/components/ui/button"
import { Globe } from "@/icons"
import { Check } from "lucide-react"
import { cn } from "@/lib/utils"
import { useState } from "react"
import { siAlgolia, siAndroid, siAngular, siAnthropic, siApollographql, siApple, siAstro, siAuth0, siBetterauth, siBetterstack, siBiome, siBitbucket, siBrowserslist, siBun, siBunnydotnet, siCaddy, siClaude, siClerk, siCloudflare, siCloudinary, siCodeberg, siCoderabbit, siContentful, siCypress, siDart, siDatadog, siDeno, siDevdotto, siDevelopmentcontainers, siDiagramsdotnet, siDigitalocean, siDjango, siDocker, siDotnet, siDrizzle, siElasticsearch, siEslint, siExcalidraw, siExpo, siFastapi, siFigma, siFirebase, siFlask, siFlutter, siForgejo, siFramer, siGitea, siGithub, siGithubactions, siGithubpages, siGitlab, siGo, siGoogle, siGoogleanalytics, siGooglechrome, siGooglecloud, siGooglemaps, siGrafana, siGraphql, siHetzner, siHuggingface, siI18next, siInstatus, siJavascript, siJest, siKotlin, siKubernetes, siLangchain, siLaravel, siLeaflet, siLemonsqueezy, siLighthouse, siLinux, siLivekit, siMailchimp, siMapbox, siMarkdown, siMeilisearch, siMermaid, siMixpanel, siModelcontextprotocol, siMongodb, siMysql, siNeon, siNetlify, siNextdotjs, siNginx, siNodedotjs, siNpm, siNuxt, siOllama, siOwasp, siPaddle, siPaypal, siPlausibleanalytics, siPenpot, siPhp, siPlanetscale, siPnpm, siPostgresql, siPosthog, siPrettier, siPrisma, siPusher, siPwa, siPython, siRabbitmq, siRadixui, siReact, siReacthookform, siReactquery, siRedis, siRedux, siRemix, siRender, siResend, siRevenuecat, siRollbar, siRuby, siRubyonrails, siRuff, siRust, siSafari, siSanity, siScalar, siSentry, siShadcnui, siShopify, siSketch, siSocketdotio, siSqlite, siStorybook, siStrapi, siStripe, siSupabase, siSvelte, siSwift, siTailwindcss, siTelegram, siTerraform, siThreedotjs, siTrpc, siTurborepo, siTypescript, siUmami, siUpptime, siUpstash, siUptimekuma, siVercel, siVite, siVitest, siVuedotjs, siWhatsapp, siWikipedia, siWordpress, siXcode, siYarn, siZod, type SimpleIcon } from "simple-icons"

const ICONS: SimpleIcon[] = [siAlgolia, siAndroid, siAngular, siAnthropic, siApollographql, siApple, siAstro, siAuth0, siBetterauth, siBetterstack, siBiome, siBitbucket, siBrowserslist, siBun, siBunnydotnet, siCaddy, siClaude, siClerk, siCloudflare, siCloudinary, siCodeberg, siCoderabbit, siContentful, siCypress, siDart, siDatadog, siDeno, siDevdotto, siDevelopmentcontainers, siDiagramsdotnet, siDigitalocean, siDjango, siDocker, siDotnet, siDrizzle, siElasticsearch, siEslint, siExcalidraw, siExpo, siFastapi, siFigma, siFirebase, siFlask, siFlutter, siForgejo, siFramer, siGitea, siGithub, siGithubactions, siGithubpages, siGitlab, siGo, siGoogle, siGoogleanalytics, siGooglechrome, siGooglecloud, siGooglemaps, siGrafana, siGraphql, siHetzner, siHuggingface, siI18next, siInstatus, siJavascript, siJest, siKotlin, siKubernetes, siLangchain, siLaravel, siLeaflet, siLemonsqueezy, siLighthouse, siLinux, siLivekit, siMailchimp, siMapbox, siMarkdown, siMeilisearch, siMermaid, siMixpanel, siModelcontextprotocol, siMongodb, siMysql, siNeon, siNetlify, siNextdotjs, siNginx, siNodedotjs, siNpm, siNuxt, siOllama, siOwasp, siPaddle, siPaypal, siPlausibleanalytics, siPenpot, siPhp, siPlanetscale, siPnpm, siPostgresql, siPosthog, siPrettier, siPrisma, siPusher, siPwa, siPython, siRabbitmq, siRadixui, siReact, siReacthookform, siReactquery, siRedis, siRedux, siRemix, siRender, siResend, siRevenuecat, siRollbar, siRuby, siRubyonrails, siRuff, siRust, siSafari, siSanity, siScalar, siSentry, siShadcnui, siShopify, siSketch, siSocketdotio, siSqlite, siStorybook, siStrapi, siStripe, siSupabase, siSvelte, siSwift, siTailwindcss, siTelegram, siTerraform, siThreedotjs, siTrpc, siTurborepo, siTypescript, siUmami, siUpptime, siUpstash, siUptimekuma, siVercel, siVite, siVitest, siVuedotjs, siWhatsapp, siWikipedia, siWordpress, siXcode, siYarn, siZod]

const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "")
const ALIAS: Record<string, string> = { drawio: "diagramsdotnet", mcp: "modelcontextprotocol", mcpinspector: "modelcontextprotocol", plausible: "plausibleanalytics", chrome: "googlechrome", tailwind: "tailwindcss", shadcn: "shadcnui", radix: "radixui", postgres: "postgresql", node: "nodedotjs", vue: "vuedotjs", tanstackquery: "reactquery", bunny: "bunnydotnet", bunnycdn: "bunnydotnet", rails: "rubyonrails", golang: "go", ga4: "googleanalytics", socketio: "socketdotio", threejs: "threedotjs" }
const BY = new Map<string, SimpleIcon>()
for (const i of ICONS) { BY.set(i.slug, i); BY.set(key(i.title), i) }
const find = (name: string) => BY.get(ALIAS[key(name)] ?? key(name))

function tone(hex: string) {
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  const l = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return l < 0.2 || l > 0.85 ? undefined : `#${hex}`
}

const Logo = ({ icon, className }: { icon: SimpleIcon; className: string }) => (
  <svg viewBox={import.meta.env.DEV ? "0 0 24 24" : "0 0 240 240"} aria-hidden className={cn("shrink-0 fill-current", className)} style={{ color: tone(icon.hex) }}><path d={icon.path} /></svg>
)

export function Stack({ names }: { names: string[] }) {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2">
      {names.map((name) => {
        const i = find(name)
        return (
          <li key={name} className="inline-flex items-center gap-2 text-[15px]">
            {i && <Logo icon={i} className="size-4" />}
            {name}
          </li>
        )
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

/** The catalog's tools for a step, each with its icon in the place of a bullet, those of the project's stack first. `html` is the list as the server writes it. */
export function Tools({ html, stack, className }: { html: string; stack: string[]; className?: string }) {
  const [all, setAll] = useState(false)
  const items = inHtml(html).map((li) => ({ li, used: isIn(stack, nameIn(li)) })).sort((a, b) => +b.used - +a.used)
  return (
    <div className="grid justify-items-start gap-3">
      <ul className="grid gap-3">
        {(all ? items : items.slice(0, FEW)).map(({ li, used }) => (
          <li key={nameIn(li)} className="flex gap-3">
            <ToolIcon li={li} className="mt-1" />
            <div className="min-w-0 flex-1">
              <div className={className} dangerouslySetInnerHTML={{ __html: li.innerHTML }} />
              {used && <p className="flex items-center gap-1.5 text-sm leading-6 font-medium text-success"><Check aria-hidden className="size-4" />In your stack</p>}
            </div>
          </li>
        ))}
      </ul>
      {items.length > FEW && <Button variant="outline" size="sm" aria-expanded={all} onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show all ${items.length}`}</Button>}
    </div>
  )
}
