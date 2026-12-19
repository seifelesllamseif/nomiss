// A step's `stack:` list, drawn with logos from Simple Icons (CC0).
// ponytail: a hand-picked set, since all 3,400 icons are about 5 MB. A name
// with no icon here still shows, as text; add its si* import to give it one.
import { cn } from "@/lib/utils"
import { siAlgolia, siAndroid, siAngular, siAnthropic, siApollographql, siApple, siAstro, siAuth0, siBetterstack, siBiome, siBun, siBunnydotnet, siCaddy, siClerk, siCloudflare, siCloudinary, siContentful, siCypress, siDart, siDatadog, siDeno, siDigitalocean, siDjango, siDocker, siDotnet, siDrizzle, siElasticsearch, siEslint, siExpo, siFastapi, siFigma, siFirebase, siFlask, siFlutter, siFramer, siGithub, siGithubactions, siGitlab, siGo, siGoogleanalytics, siGooglecloud, siGooglemaps, siGrafana, siGraphql, siHetzner, siHuggingface, siI18next, siJavascript, siJest, siKotlin, siKubernetes, siLangchain, siLaravel, siLeaflet, siLinux, siLivekit, siMailchimp, siMapbox, siMeilisearch, siMixpanel, siMongodb, siMysql, siNeon, siNetlify, siNextdotjs, siNginx, siNodedotjs, siNpm, siNuxt, siOllama, siPaypal, siPhp, siPlanetscale, siPnpm, siPosthog, siPostgresql, siPrettier, siPrisma, siPusher, siPython, siRabbitmq, siRadixui, siReact, siReacthookform, siReactquery, siRedis, siRedux, siRemix, siResend, siRuby, siRubyonrails, siRust, siSanity, siSentry, siShadcnui, siShopify, siSocketdotio, siSqlite, siStorybook, siStrapi, siStripe, siSupabase, siSvelte, siSwift, siTailwindcss, siTelegram, siTerraform, siThreedotjs, siTrpc, siTurborepo, siTypescript, siUpstash, siVercel, siVite, siVitest, siVuedotjs, siWhatsapp, siWordpress, siYarn, siZod, type SimpleIcon } from "simple-icons"

const ICONS: SimpleIcon[] = [siAlgolia, siAndroid, siAngular, siAnthropic, siApollographql, siApple, siAstro, siAuth0, siBetterstack, siBiome, siBun, siBunnydotnet, siCaddy, siClerk, siCloudflare, siCloudinary, siContentful, siCypress, siDart, siDatadog, siDeno, siDigitalocean, siDjango, siDocker, siDotnet, siDrizzle, siElasticsearch, siEslint, siExpo, siFastapi, siFigma, siFirebase, siFlask, siFlutter, siFramer, siGithub, siGithubactions, siGitlab, siGo, siGoogleanalytics, siGooglecloud, siGooglemaps, siGrafana, siGraphql, siHetzner, siHuggingface, siI18next, siJavascript, siJest, siKotlin, siKubernetes, siLangchain, siLaravel, siLeaflet, siLinux, siLivekit, siMailchimp, siMapbox, siMeilisearch, siMixpanel, siMongodb, siMysql, siNeon, siNetlify, siNextdotjs, siNginx, siNodedotjs, siNpm, siNuxt, siOllama, siPaypal, siPhp, siPlanetscale, siPnpm, siPosthog, siPostgresql, siPrettier, siPrisma, siPusher, siPython, siRabbitmq, siRadixui, siReact, siReacthookform, siReactquery, siRedis, siRedux, siRemix, siResend, siRuby, siRubyonrails, siRust, siSanity, siSentry, siShadcnui, siShopify, siSocketdotio, siSqlite, siStorybook, siStrapi, siStripe, siSupabase, siSvelte, siSwift, siTailwindcss, siTelegram, siTerraform, siThreedotjs, siTrpc, siTurborepo, siTypescript, siUpstash, siVercel, siVite, siVitest, siVuedotjs, siWhatsapp, siWordpress, siYarn, siZod]

// Names as people write them: "Next.js", "nextjs", "Tailwind", "shadcn".
const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "")
const ALIAS: Record<string, string> = { tailwind: "tailwindcss", shadcn: "shadcnui", radix: "radixui", postgres: "postgresql", node: "nodedotjs", vue: "vuedotjs", tanstackquery: "reactquery", bunny: "bunnydotnet", bunnycdn: "bunnydotnet", rails: "rubyonrails", golang: "go", ga4: "googleanalytics", socketio: "socketdotio", threejs: "threedotjs" }
const BY = new Map<string, SimpleIcon>()
for (const i of ICONS) { BY.set(i.slug, i); BY.set(key(i.title), i) }
const find = (name: string) => BY.get(ALIAS[key(name)] ?? key(name))

// Brand colour, unless it is near black or white: then the text colour, so
// Next.js or Vercel stay visible in both themes.
function tone(hex: string) {
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  const l = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return l < 0.2 || l > 0.85 ? undefined : `#${hex}`
}

const Logo = ({ icon, className }: { icon: SimpleIcon; className: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden className={cn("shrink-0 fill-current", className)} style={{ color: tone(icon.hex) }}><path d={icon.path} /></svg>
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

// Logos only, for a canvas card. Names with no logo count in the "+N".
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
