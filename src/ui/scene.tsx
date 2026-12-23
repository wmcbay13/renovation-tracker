import { createContext, useContext, useId, type ReactNode } from 'react'
import { FINISHES, lightness, startLook, type Pattern } from '../data/rooms'
import { SLOTS, type Parts, type Room, type Slot } from '../types'

const SIZE: Record<Pattern, [number, number]> = {
  plain: [10, 10], planks: [90, 28], herringbone: [24, 24], tile: [22, 22], subway: [28, 20], marble: [120, 80], speckle: [30, 30], brick: [30, 20],
  siding: [40, 11], beadboard: [9, 20], shingle: [22, 18], pavers: [64, 40], weave: [6, 6], grain: [80, 24], brushed: [40, 6],
}
function lines(p: Pattern): ReactNode {
  switch (p) {
    case 'planks': return <path d="M0 0H90M0 14H90M30 0V14M72 14V28M6 6h16M44 9h30M12 21h40M78 24h8" />
    case 'herringbone': return <path d="M0 12 12 0 24 12M0 24 12 12 24 24M12 0V24M0 0V24" />
    case 'tile': return <path d="M0 0H22M0 0V22" />
    case 'subway': return <path d="M0 0H28M0 10H28M0 0V10M14 10V20" />
    case 'brick': return <path strokeWidth="1.6" d="M0 0H30M0 10H30M0 0V10M15 10V20" />
    case 'siding': return <path d="M0 10.5H40" strokeWidth="1.5" />
    case 'beadboard': return <path d="M.5 0V20" />
    case 'shingle': return <path d="M0 0H22M0 9H22M0 0V9M11 9V18" />
    case 'pavers': return <path strokeWidth="1.5" d="M0 0H64M0 20H64M0 0V20M40 0V20M22 20V40M54 20V40" />
    case 'weave': return <path strokeWidth=".6" d="M0 3H3M3 0V3M3 6H6M6 3V6" />
    case 'grain': return <path strokeWidth=".7" d="M0 5q20-4 40 0t40 0M0 12q20 3 40 0t40 0M0 19q20-3 40 0t40 0" />
    case 'brushed': return <path strokeWidth=".5" d="M0 1H26M10 3H40M0 5H18" />
    case 'marble': return <path strokeWidth=".9" d="M0 20q30 6 44 24t76 20M52 0q4 22 26 32t42 6M10 80q12-20 34-24" fill="none" />
    case 'speckle': return <path strokeWidth="1.8" strokeLinecap="round" d="M4 5h.1M17 3h.1M25 11h.1M9 15h.1M19 19h.1M3 25h.1M13 27h.1M27 26h.1" />
    default: return null
  }
}

const Ctx = createContext<{ id: string; parts: Parts; picked?: Slot; onPick?: (s: Slot) => void } | null>(null)
/** One surface: everything inside takes that slot's color and finish. */
function S({ s, children }: { s: Slot; children: ReactNode }) {
  const { id, parts, picked, onPick } = useContext(Ctx)!
  const plain = (FINISHES[parts[s].finish]?.pattern ?? 'plain') === 'plain'
  return <g fill={plain ? parts[s].hex : `url(#${id}${s})`} data-slot={onPick ? s : undefined} className={picked === s ? 'picked' : undefined} onClick={onPick && (() => onPick(s))}>{children}</g>
}

/** A drawn room whose surfaces take any color and finish. With onPick, tapping a surface chooses it. */
export function RoomScene({ room, parts = startLook(room), picked, onPick, label, fill }: {
  room: Room; parts?: Parts; picked?: Slot; onPick?: (s: Slot) => void; label?: string; fill?: boolean
}) {
  const id = 'r' + useId().replace(/\W/g, '')
  return (
    <Ctx value={{ id, parts, picked, onPick }}><svg className="scene" viewBox="0 0 400 260" preserveAspectRatio={fill ? 'xMidYMid slice' : undefined} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <defs>
        {SLOTS.map((s) => {
          const p = FINISHES[parts[s].finish]?.pattern ?? 'plain'
          if (p === 'plain') return null
          const [w, h] = SIZE[p]
          return <pattern key={s} id={id + s} width={w} height={h} patternUnits="userSpaceOnUse"><rect width={w} height={h} fill={parts[s].hex} /><g fill="none" stroke={lightness(parts[s].hex) < 0.35 ? '#fff' : '#000'} strokeOpacity={p === 'weave' || p === 'brushed' || p === 'marble' ? 0.18 : 0.24}>{lines(p)}</g></pattern>
        })}
        <linearGradient id={id + 'shade'} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".16" /><stop offset="1" stopColor="#000" stopOpacity=".12" /></linearGradient>
        <linearGradient id={id + 'sky'} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#a9cfe6" /><stop offset="1" stopColor="#e6f1f3" /></linearGradient>
      </defs>
      {SCENES[room](`url(#${id}sky)`)}
      <rect width="400" height="260" fill={`url(#${id}shade)`} pointerEvents="none" />
    </svg></Ctx>
  )
}

const Shell = () => (
  <><S s="wall"><rect width="400" height="192" /></S><S s="floor"><rect y="190" width="400" height="70" /></S><S s="trim"><rect y="181" width="400" height="10" /></S><path d="M0 181H400M0 191H400" stroke="#0002" /></>
)
const Window = ({ x, y, w, h, sky }: { x: number; y: number; w: number; h: number; sky: string }) => (
  <><S s="trim"><rect x={x - 6} y={y - 6} width={w + 12} height={h + 12} rx="2" /></S><rect x={x} y={y} width={w} height={h} fill={sky} /><S s="trim"><path d={`M${x + w / 2 - 2} ${y}h4v${h}h-4zM${x} ${y + h / 2 - 2}h${w}v4h-${w}z`} /></S></>
)
const Plant = ({ x, y, k = 1 }: { x: number; y: number; k?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`} fill="#5f8a5a" pointerEvents="none"><path d="M0 0Q-24-14-20-40-2-28 0 0ZM0 0Q24-14 20-40 2-28 0 0Z" /><path d="M0 0Q-9-26 0-52 9-26 0 0Z" fill="#74a06b" /></g>
)
const SCENES: Record<Room, (sky: string) => ReactNode> = {
  bath: (sky) => (
    <>
      <Shell /><Window x={225} y={28} w={62} h={66} sky={sky} />
      <S s="metal"><rect x="58" y="24" width="84" height="76" rx="40" /><rect x="34" y="42" width="9" height="28" rx="4" /><rect x="157" y="42" width="9" height="28" rx="4" /></S><rect x="63" y="29" width="74" height="66" rx="35" fill="#dbe7ea" /><path d="M78 78 112 38M92 84 124 48" stroke="#fff" strokeWidth="4" opacity=".6" />
      <path d="M32 44h13v-14h-13zM155 44h13v-14h-13z" fill="#fff4d2" />
      <S s="main"><rect x="38" y="132" width="124" height="72" rx="2" /></S><path d="M100 136V200M44 138h50v58h-50zM106 138h50v58h-50z" fill="none" stroke="#0003" strokeWidth="1.5" /><S s="metal"><rect x="86" y="160" width="4" height="16" rx="2" /><rect x="110" y="160" width="4" height="16" rx="2" /></S>
      <S s="top"><rect x="32" y="122" width="136" height="11" rx="2" /></S><path d="M74 122h52l-7-11H81z" fill="#fff" stroke="#0002" /><S s="metal"><path d="M97 112V98q0-7 8-7h7v5h-6q-4 0-4 4v12z" /></S>
      <path d="M212 142h166v22q0 38-38 38h-90q-38 0-38-38z" fill="#fdfdfb" stroke="#0003" /><rect x="206" y="136" width="178" height="9" rx="4" fill="#fff" stroke="#0003" /><S s="metal"><path d="M352 136V108h-20v7h13v21z" /><path d="M314 38h64v4h-64z" /></S>
      <S s="accent"><path d="M324 40h44v62h-44zM205 150h36v44h-36z" /><ellipse cx="190" cy="228" rx="74" ry="14" /></S><path d="M324 92h44M205 184h36" stroke="#fff8" strokeWidth="4" /><Plant x={151} y={123} k={0.5} />
    </>
  ),
  kitchen: () => (
    <>
      <Shell /><S s="trim"><rect y="72" width="400" height="58" /></S>
      <S s="main"><rect x="14" y="14" width="112" height="60" /><rect x="274" y="14" width="112" height="60" /><rect x="14" y="136" width="146" height="68" /><rect x="240" y="136" width="146" height="68" /></S>
      <path d="M20 20h47v48H20zM73 20h47v48H73zM280 20h47v48h-47zM333 20h47v48h-47zM20 154h64v45H20zM90 154h64v45H90zM246 154h64v45h-64zM316 154h64v45h-64zM20 140h64v10H20zM90 140h64v10H90zM246 140h64v10h-64zM316 140h64v10h-64z" fill="none" stroke="#0003" strokeWidth="1.4" />
      <S s="metal"><path d="M168 74h64l-14-26V0h-36v48z" /><rect x="162" y="134" width="76" height="70" rx="2" /><path d="M46 144h12v3H46zM116 144h12v3h-12zM272 144h12v3h-12zM342 144h12v3h-12zM59 52h3v12h-3zM78 52h3v12h-3zM319 52h3v12h-3zM338 52h3v12h-3zM312 126v-24q0-8 9-8t9 8v5h-5v-5q0-3-4-3t-4 3v24z" /></S>
      <rect x="170" y="152" width="60" height="38" rx="3" fill="#24262a" /><path d="M174 144h.1M186 144h.1M214 144h.1M226 144h.1" stroke="#222" strokeWidth="5" strokeLinecap="round" />
      <S s="top"><rect x="10" y="127" width="152" height="10" rx="2" /><rect x="238" y="127" width="152" height="10" rx="2" /></S>
      <S s="accent"><rect x="96" y="219" width="208" height="24" rx="4" /><path d="M28 127v-19h20v19zM184 126q16 9 32 0l-3-16h-26z" /></S><path d="M106 224h188M106 238h188" stroke="#fff7" strokeWidth="2" /><Plant x={92} y={127} k={0.55} /><path d="M366 127v-22h-14v22z" fill="#e9dcc4" />
    </>
  ),
  bed: (sky) => (
    <>
      <Shell /><Window x={30} y={30} w={66} h={82} sky={sky} />
      <S s="accent"><path d="M16 20h16v114H16zM94 20h16v114H94z" /><rect x="180" y="22" width="60" height="46" rx="2" /></S><path d="M190 60l14-20 12 14 8-9 10 15z" fill="#fff9" />
      <S s="main"><rect x="132" y="84" width="172" height="112" rx="10" /><rect x="70" y="146" width="50" height="54" rx="3" /><rect x="318" y="146" width="50" height="54" rx="3" /></S><path d="M74 170h42M322 170h42" stroke="#0003" strokeWidth="1.5" />
      <rect x="140" y="146" width="156" height="42" fill="#fffdf8" /><rect x="148" y="116" width="66" height="34" rx="9" fill="#fff" stroke="#0002" /><rect x="222" y="116" width="66" height="34" rx="9" fill="#fff" stroke="#0002" />
      <S s="top"><path d="M136 152q82-12 164 0v62H136z" /></S><path d="M136 164q82-11 164 0" fill="none" stroke="#0002" strokeWidth="2" /><S s="accent"><path d="M136 184q82-9 164 0v22H136z" /><rect x="190" y="124" width="56" height="30" rx="8" /></S>
      <S s="metal"><path d="M92 146v-26h5v26zM340 146v-26h5v26zM84 143h21v4H84zM332 143h21v4h-21zM90 164h11v3H90zM338 164h11v3h-11z" /></S><path d="M82 122h25l-6-24H88zM330 122h25l-6-24h-13z" fill="#fff0cc" stroke="#0001" /><Plant x={378} y={206} k={1.1} /><path d="M366 204h24l-4 22h-16z" fill="#d8cbb8" />
    </>
  ),
  living: (sky) => (
    <>
      <Shell /><Window x={26} y={26} w={84} h={92} sky={sky} />
      <S s="accent"><rect x="172" y="22" width="52" height="60" rx="2" /><rect x="234" y="22" width="52" height="60" rx="2" /><ellipse cx="206" cy="232" rx="160" ry="20" /></S><path d="M184 70q14-36 28 0zM246 34h28M246 46h28M246 58h20" fill="#fff9" stroke="#fff9" strokeWidth="3" /><ellipse cx="206" cy="232" rx="142" ry="15" fill="none" stroke="#fff7" strokeWidth="2" />
      <S s="main"><rect x="124" y="104" width="176" height="66" rx="14" /><rect x="108" y="130" width="32" height="70" rx="12" /><rect x="284" y="130" width="32" height="70" rx="12" /><rect x="132" y="156" width="160" height="42" rx="6" /></S><path d="M212 160V194M138 158h148" stroke="#0003" strokeWidth="2" />
      <S s="accent"><rect x="142" y="126" width="38" height="34" rx="7" transform="rotate(-8 161 143)" /><rect x="244" y="126" width="38" height="34" rx="7" transform="rotate(8 263 143)" /></S>
      <S s="metal"><path d="M118 200h6v9h-6zM300 200h6v9h-6zM352 82h4v118h-4zM340 198h28v5h-28zM166 224h4v18h-4zM246 224h4v18h-4z" /></S><path d="M332 84h44l-10-34h-24z" fill="#fff0cc" stroke="#0001" /><S s="top"><rect x="150" y="215" width="116" height="11" rx="5" /></S><Plant x={62} y={186} k={1.2} /><path d="M46 184h32l-5 26H51z" fill="#d8cbb8" />
    </>
  ),
  garage: () => (
    <>
      <S s="wall"><rect width="400" height="192" /></S><S s="floor"><rect y="190" width="400" height="70" /></S><path d="M0 191H400" stroke="#0003" />
      <rect x="110" y="6" width="80" height="6" rx="3" fill="#fffbe6" /><rect x="220" y="6" width="80" height="6" rx="3" fill="#fffbe6" />
      <S s="trim"><rect x="142" y="34" width="124" height="74" rx="3" /></S><path d="M152 44h104M152 56h104M152 68h104M152 80h104M152 92h104" stroke="#0004" strokeWidth="1.6" strokeDasharray="0.1 8" strokeLinecap="round" />
      <S s="metal"><path d="M160 48h6v34h-6zM153 44h20v8h-20zM214 46h28v6h-28z" /><path d="M14 40h5v162h-5zM118 40h5v162h-5zM14 72h109v5H14zM14 118h109v5H14zM14 164h109v5H14z" /></S>
      <S s="accent"><rect x="24" y="44" width="40" height="28" rx="3" /><rect x="70" y="48" width="42" height="24" rx="3" /><rect x="24" y="88" width="88" height="30" rx="3" /><rect x="24" y="134" width="40" height="30" rx="3" /><path d="M186 46h6v26h12v7h-18zM216 52h24l-4 22h-16zM159 80h8v18h-8z" /></S><rect x="72" y="136" width="38" height="28" rx="3" fill="#e4e0d8" /><path d="M36 58h16M82 60h18M56 102h24M36 149h16" stroke="#fff9" strokeWidth="5" />
      <S s="main"><rect x="150" y="138" width="46" height="62" /><rect x="214" y="138" width="46" height="62" /><rect x="292" y="30" width="94" height="172" rx="3" /></S><path d="M339 34V198M154 158h38M154 178h38M218 158h38M218 178h38" stroke="#0004" strokeWidth="1.6" /><S s="metal"><path d="M331 104h4v26h-4zM343 104h4v26h-4zM166 147h14v3h-14zM230 147h14v3h-14z" /></S><S s="top"><rect x="136" y="126" width="138" height="13" rx="2" /></S>
    </>
  ),
  patio: (sky) => (
    <>
      <rect width="400" height="200" fill={sky} /><rect y="150" width="400" height="50" fill="#8fae7c" /><S s="wall"><rect width="236" height="192" /></S><S s="floor"><path d="M0 188H400V260H0z" /></S>
      <S s="trim"><rect x="60" y="54" width="104" height="138" /></S><path d="M67 61h42v128H67zM115 61h42v128h-42z" fill="#cfe2e8" /><path d="M76 120l22-36M124 120l22-36" stroke="#fff" strokeWidth="4" opacity=".6" />
      <path d="M270 150q0-40 24-40t26 40zM318 152q4-56 34-56t34 56z" fill="#6f9a66" /><S s="top"><path d="M0 22 392 8v20L0 48z" /><rect x="372" y="20" width="9" height="184" /></S>
      <path d="M0 58q60 22 120 0t120-4 134-10" fill="none" stroke="#5558" /><S s="metal"><path d="M27 62h6v7h-6zM87 64h6v7h-6zM147 56h6v7h-6zM207 60h6v7h-6zM267 58h6v7h-6zM327 52h6v7h-6z" /></S><g fill="#ffe7a0"><circle cx="30" cy="73" r="5" /><circle cx="90" cy="75" r="5" /><circle cx="150" cy="67" r="5" /><circle cx="210" cy="71" r="5" /><circle cx="270" cy="69" r="5" /><circle cx="330" cy="63" r="5" /></g>
      <S s="main"><path d="M196 146h136v10H196zM196 146h9v78h-9zM323 146h9v78h-9zM196 196h136v10H196z" /><path d="M106 218h70v8h-70zM114 226h6v18h-6zM162 226h6v18h-6z" /></S><S s="accent"><rect x="207" y="184" width="114" height="14" rx="5" /><rect x="209" y="156" width="54" height="30" rx="6" /><rect x="266" y="156" width="54" height="30" rx="6" /><path d="M14 176h40l-6 38H20zM346 190h36l-5 34h-26z" /></S><Plant x={34} y={178} k={1.2} /><Plant x={364} y={192} k={0.9} />
    </>
  ),
  exterior: (sky) => (
    <>
      <rect width="400" height="260" fill={sky} /><circle cx="352" cy="38" r="17" fill="#fff3c4" /><path d="M0 178q60-40 120-14t140-6 140 8v94H0z" fill="#a9c199" /><rect y="198" width="400" height="62" fill="#8fae7c" />
      <S s="wall"><path d="M62 104h276v98H62z" /></S><S s="top"><path d="M44 108 84 58h232l40 50z" /></S><S s="wall"><path d="M132 108l68-60 68 60z" /></S><S s="top"><path d="M200 34l84 74h-20l-64-55-64 55h-20z" /></S>
      <S s="trim"><path d="M56 104h288v7H56zM172 128h56v74h-56zM86 128h52v46H86zM262 128h52v46h-52z" /><circle cx="200" cy="82" r="13" /></S><g fill="#cfe4ec"><path d="M92 134h40v34H92zM268 134h40v34h-40z" /><circle cx="200" cy="82" r="9" /></g><S s="trim"><path d="M110 134h4v34h-4zM286 134h4v34h-4zM92 149h40v4H92zM268 149h40v4h-40z" /></S>
      <S s="accent"><path d="M74 126h12v50H74zM138 126h12v50h-12zM250 126h12v50h-12zM314 126h12v50h-12zM154 190h15l-2 14h-11zM231 190h15l-2 14h-11z" /></S>
      <S s="main"><rect x="179" y="134" width="42" height="68" /></S><path d="M185 140h13v24h-13zM202 140h13v24h-13zM185 170h13v26h-13zM202 170h13v26h-13z" fill="none" stroke="#0004" /><S s="metal"><circle cx="216" cy="168" r="2.6" /><path d="M160 138h7v14h-7zM233 138h7v14h-7z" /></S>
      <S s="floor"><path d="M172 202h56l44 58H128z" /></S><Plant x={161} y={192} k={0.5} /><Plant x={238} y={192} k={0.5} /><g fill="#5f8a5a"><ellipse cx="100" cy="202" rx="32" ry="13" /><ellipse cx="300" cy="202" rx="32" ry="13" /></g>
    </>
  ),
}
