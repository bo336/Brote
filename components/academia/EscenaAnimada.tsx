import type { ReactNode } from 'react';
import type { Escena } from '@/lib/academia/escenas';
import { cn } from '@/lib/utils/cn';

/**
 * Dibujos chicos que se mueven, para acompañar una idea sin explicarla con más
 * texto. Son SVG con animaciones de CSS (`.esc-*` en globals.css): pesan poco,
 * no necesitan JavaScript y con "reducir movimiento" quedan quietos.
 */
export function EscenaAnimada({ escena, color, className }: { escena: Escena; color: string; className?: string }) {
  return (
    <div className={cn('overflow-hidden rounded-card', className)} style={{ backgroundColor: `${color}24` }} aria-hidden>
      <svg viewBox="0 0 320 160" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
        {DIBUJOS[escena](color)}
      </svg>
    </div>
  );
}

const TINTA = '#17362A';
const CREMA = '#FFF8E8';
const AGUA = '#3BA9DB';
const VERDE = '#2FA66A';
const SOL = '#FFB23E';
const CORAL = '#F0705A';
const MADERA = '#8A6246';

const d = (s: number) => ({ animationDelay: `${s}s` });

function Suelo({ c = VERDE }: { c?: string }) {
  return <path d="M0 136 C70 124 150 130 210 134 S300 138 320 130 V160 H0 Z" fill={c} opacity={0.55} />;
}
function Nube({ x, y, s = 1, lento = false }: { x: number; y: number; s?: number; lento?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className="esc-deriva" style={lento ? { animationDuration: '9s' } : undefined}>
        <path d="M-32 12 a14 14 0 0 1 6 -26 a20 20 0 0 1 36 -6 a16 16 0 0 1 22 32 Z" fill={CREMA} />
      </g>
    </g>
  );
}
function Hoja({ x, y, r, c = VERDE, s = 1 }: { x: number; y: number; r: number; c?: string; s?: number }) {
  return <path transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} d="M0 0 C10 -16 26 -18 34 -14 C32 -2 18 8 0 0 Z" fill={c} />;
}
function Casa({ x, y, c }: { x: number; y: number; c: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-26} y={-34} width={52} height={40} rx={3} fill={CREMA} />
      <path d="M-34 -32 L0 -60 L34 -32 Z" fill={c} strokeLinejoin="round" />
      <rect x={-17} y={-24} width={13} height={13} rx={2} fill={SOL} className="esc-parpadea" />
      <rect x={5} y={-20} width={13} height={26} rx={2} fill={TINTA} opacity={0.75} />
    </g>
  );
}

const DIBUJOS: Record<Escena, (color: string) => ReactNode> = {
  canilla: () => (
    <>
      <path d="M92 44 H164 a18 18 0 0 1 18 18 V74 H162 V66 H92 Z" fill={TINTA} />
      <rect x={82} y={34} width={14} height={42} rx={4} fill={TINTA} />
      <rect x={118} y={24} width={28} height={9} rx={4.5} fill={CORAL} />
      <rect x={128} y={30} width={8} height={16} fill={TINTA} />
      {[0, 0.5, 1].map((s) => (
        <path key={s} d="M172 82 c7 9 7 16 0 17 c-7 -1 -7 -8 0 -17 Z" fill={AGUA} className="esc-gota" style={d(s)} />
      ))}
      <path d="M146 116 H198 L192 150 H152 Z" fill={CREMA} />
      <path d="M149 130 H195 L192 150 H152 Z" fill={AGUA} className="esc-llena" />
    </>
  ),
  lluvia: () => (
    <>
      <Nube x={120} y={44} s={1.2} />
      <Nube x={220} y={36} lento />
      {[84, 108, 132, 156, 196, 220, 244].map((x, i) => (
        <path key={x} d={`M${x} 66 l-4 13`} stroke={AGUA} strokeWidth={4} strokeLinecap="round" className="esc-gota" style={d((i * 0.37) % 1.4)} />
      ))}
      <path d="M0 138 C60 126 110 146 170 136 S280 128 320 138 V160 H0 Z" fill={AGUA} className="esc-ola" />
    </>
  ),
  mar: () => (
    <>
      <circle cx={256} cy={36} r={18} fill={SOL} className="esc-late" />
      <path d="M-20 78 q20 -14 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 V170 H-20 Z" fill={AGUA} className="esc-ola" />
      <g className="esc-nada">
        <path d="M100 112 C116 96 142 98 152 112 C142 126 116 128 100 112 Z" fill={SOL} />
        <path d="M104 112 L86 101 V123 Z" fill={SOL} />
        <circle cx={140} cy={109} r={2.6} fill={TINTA} />
      </g>
      <g className="esc-nada" style={{ animationDelay: '-3s', animationDuration: '9s' }}>
        <path d="M210 138 C220 129 236 130 242 138 C236 146 220 147 210 138 Z" fill={CORAL} />
        <path d="M212 138 L200 131 V145 Z" fill={CORAL} />
      </g>
    </>
  ),
  sol: () => (
    <>
      <g className="esc-gira" style={{ animationDuration: '22s' }}>
        {Array.from({ length: 8 }, (_, i) => (
          <rect key={i} x={87} y={10} width={6} height={13} rx={3} fill={SOL} transform={`rotate(${i * 45} 90 50)`} />
        ))}
      </g>
      <circle cx={90} cy={50} r={21} fill={SOL} />
      <Suelo />
      <path d="M176 78 H270 L290 128 H156 Z" fill={TINTA} />
      <path d="M207 78 L196 128 M239 78 L250 128 M168 102 H279" stroke={AGUA} strokeWidth={2.5} />
      <path d="M176 78 H270 L290 128 H156 Z" fill={SOL} className="esc-brillo" />
      <rect x={218} y={128} width={10} height={14} fill={TINTA} />
    </>
  ),
  molino: () => (
    <>
      <Nube x={68} y={40} lento />
      <Suelo />
      {[
        { x: 200, y: 58, s: 1 },
        { x: 112, y: 82, s: 0.66 },
      ].map((m) => (
        <g key={m.x} transform={`translate(${m.x} ${m.y}) scale(${m.s})`}>
          <path d="M-4 0 H4 L7 82 H-7 Z" fill={CREMA} />
          <g className="esc-gira" style={{ animationDuration: '4s' }}>
            {/* Invisible y centrado: hace que el giro sea alrededor del eje. */}
            <circle r={50} fill="transparent" />
            {[0, 120, 240].map((a) => (
              <path key={a} d="M-3 0 C-8 -20 -3 -42 1 -50 C5 -34 5 -14 3 0 Z" fill={CREMA} stroke={TINTA} strokeOpacity={0.15} transform={`rotate(${a})`} />
            ))}
          </g>
          <circle r={5} fill={TINTA} />
        </g>
      ))}
    </>
  ),
  lampara: () => (
    <>
      <circle cx={160} cy={68} r={56} fill={SOL} className="esc-halo" />
      <path d="M160 26 a36 36 0 0 1 21 65 c-5 4 -6 8 -6 13 h-30 c0 -5 -1 -9 -6 -13 a36 36 0 0 1 21 -65 Z" fill={SOL} />
      <path d="M148 80 l8 -14 h8 l8 14" fill="none" stroke={CREMA} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" className="esc-parpadea" />
      <rect x={146} y={107} width={28} height={7} rx={3.5} fill={TINTA} />
      <rect x={149} y={117} width={22} height={7} rx={3.5} fill={TINTA} />
      {[-1, 1].map((l) => (
        <path key={l} d={`M${160 + l * 74} 48 l${l * -9} 17 h${l * 12} l${l * -9} 17`} fill="none" stroke={TINTA} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" className="esc-late" />
      ))}
    </>
  ),
  humo: () => (
    <>
      <Suelo c="#9BA79F" />
      <rect x={96} y={92} width={118} height={48} rx={3} fill={TINTA} />
      <path d="M118 48 H138 L142 94 H114 Z" fill={CORAL} />
      <path d="M170 60 H188 L192 94 H166 Z" fill={CORAL} />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <circle cx={128} cy={40} r={12} fill="#8C978F" className="esc-humo" style={d(i)} />
          <circle cx={179} cy={52} r={10} fill="#8C978F" className="esc-humo" style={d(i + 0.5)} />
        </g>
      ))}
      {[112, 138, 164, 188].map((x, i) => (
        <rect key={x} x={x} y={108} width={14} height={12} rx={2} fill={SOL} className="esc-parpadea" style={d(i * 0.4)} />
      ))}
    </>
  ),
  tachos: () => (
    <>
      {[
        { x: 76, c: VERDE, s: 0 },
        { x: 160, c: AGUA, s: 0.6 },
        { x: 244, c: TINTA, s: 1.2 },
      ].map((b, i) => (
        <g key={b.x}>
          <g className="esc-tira" style={d(b.s)}>
            {i === 0 ? <path d={`M${b.x - 12} 44 a12 12 0 0 0 24 0 Z`} fill={CORAL} /> : null}
            {i === 1 ? <path d={`M${b.x - 6} 28 h12 v7 l4 6 v18 h-20 v-18 l4 -6 Z`} fill={CREMA} /> : null}
            {i === 2 ? <path d={`M${b.x - 13} 36 l12 -7 l13 6 l-2 15 l-15 6 l-9 -9 Z`} fill={SOL} /> : null}
          </g>
          <path d={`M${b.x - 27} 88 H${b.x + 27} L${b.x + 21} 146 H${b.x - 21} Z`} fill={b.c} />
          <rect x={b.x - 31} y={81} width={62} height={9} rx={4.5} fill={b.c} />
          <circle cx={b.x} cy={117} r={10} fill="none" stroke={CREMA} strokeWidth={4} strokeDasharray="15 6" className="esc-gira" />
        </g>
      ))}
    </>
  ),
  brote: () => (
    <>
      <path d="M0 122 C80 112 240 112 320 122 V160 H0 Z" fill={MADERA} />
      <g className="esc-crece">
        <path d="M160 122 C160 96 158 76 162 52" stroke={VERDE} strokeWidth={6} strokeLinecap="round" fill="none" />
        <g className="esc-ondea">
          <Hoja x={161} y={82} r={0} />
          <Hoja x={160} y={92} r={-150} s={0.9} />
          <Hoja x={162} y={56} r={-28} s={1.1} />
          <Hoja x={162} y={58} r={-122} />
        </g>
      </g>
      <path d="M92 140 q8 -7 16 0 t16 0" stroke={CORAL} strokeWidth={5} fill="none" strokeLinecap="round" className="esc-repta" />
      <circle cx={238} cy={38} r={16} fill={SOL} className="esc-late" />
    </>
  ),
  arbol: () => (
    <>
      <Suelo />
      {[
        { x: 160, y: 136, s: 1 },
        { x: 78, y: 138, s: 0.62 },
        { x: 246, y: 138, s: 0.7 },
      ].map((a, i) => (
        <g key={a.x} transform={`translate(${a.x} ${a.y}) scale(${a.s})`}>
          <path d="M-7 0 C-5 -24 -5 -34 -4 -50 H4 C5 -34 5 -24 7 0 Z" fill={MADERA} />
          <g className="esc-ondea" style={d(i * -0.8)}>
            <circle cx={-22} cy={-62} r={24} fill={VERDE} />
            <circle cx={22} cy={-62} r={24} fill={VERDE} />
            <circle cx={0} cy={-84} r={30} fill="#3DBB7C" />
          </g>
        </g>
      ))}
      {[128, 176, 206].map((x, i) => (
        <path key={x} d={`M${x} 70 c6 -5 11 -4 13 0 c-3 5 -9 5 -13 0 Z`} fill={SOL} className="esc-hoja" style={d(i * 1.1)} />
      ))}
    </>
  ),
  ave: () => (
    <>
      <Nube x={248} y={40} lento />
      <Suelo />
      <g className="esc-flota">
        <path d="M112 78 C122 54 162 52 184 74 L210 68 L194 88 C174 104 130 104 112 78 Z" fill={AGUA} />
        <path d="M114 78 L98 82 L114 87 Z" fill={SOL} />
        <circle cx={127} cy={75} r={3} fill={TINTA} />
        <path d="M142 78 C150 48 174 36 186 34 C188 54 178 78 160 86 Z" fill={TINTA} opacity={0.85} className="esc-ala" />
      </g>
      <g className="esc-flota" style={{ animationDelay: '-1.4s', animationDuration: '2.6s' }}>
        <path d="M58 58 C46 42 38 54 46 62 C38 72 50 80 58 66 C66 80 78 72 70 62 C78 54 70 42 58 58 Z" fill={CORAL} className="esc-late" />
        <rect x={56.5} y={52} width={3} height={20} rx={1.5} fill={TINTA} />
      </g>
    </>
  ),
  plato: () => (
    <>
      <ellipse cx={160} cy={124} rx={92} ry={20} fill={CREMA} />
      <ellipse cx={160} cy={120} rx={64} ry={12} fill={TINTA} opacity={0.08} />
      <g className="esc-salta">
        <circle cx={132} cy={102} r={17} fill={CORAL} />
        <path d="M132 86 l-7 -6 m7 6 l7 -6" stroke={VERDE} strokeWidth={4} strokeLinecap="round" />
      </g>
      <g className="esc-salta" style={d(0.25)}>
        <path d="M168 114 L186 60 C200 62 204 72 200 82 Z" fill="#FF8A3D" />
        <Hoja x={193} y={62} r={-70} s={0.7} />
        <Hoja x={193} y={62} r={-30} s={0.7} />
      </g>
      <g className="esc-salta" style={d(0.5)}>
        <circle cx={160} cy={96} r={12} fill={VERDE} />
        <circle cx={150} cy={105} r={10} fill="#3DBB7C" />
        <circle cx={168} cy={106} r={10} fill="#3DBB7C" />
      </g>
      {[142, 160, 178].map((x, i) => (
        <path key={x} d={`M${x} 60 q6 -8 0 -16 t0 -16`} stroke={CREMA} strokeWidth={4} fill="none" strokeLinecap="round" className="esc-humo" style={d(i * 0.7)} />
      ))}
    </>
  ),
  bici: () => (
    <>
      <Nube x={76} y={36} />
      <Nube x={250} y={48} s={0.8} lento />
      <rect x={0} y={134} width={320} height={26} fill={TINTA} opacity={0.75} />
      <path d="M-40 147 H360" stroke={CREMA} strokeWidth={4} strokeDasharray="24 20" className="esc-camino" />
      <g className="esc-traquetea">
        {[118, 202].map((x) => (
          <g key={x} className="esc-gira" style={{ animationDuration: '1.8s' }}>
            <circle cx={x} cy={108} r={26} fill="none" stroke={TINTA} strokeWidth={6} />
            <path d={`M${x - 24} 108 H${x + 24} M${x} 84 V132`} stroke={TINTA} strokeWidth={2} />
          </g>
        ))}
        <path d="M118 108 L144 74 H190 L160 108 Z M144 74 L160 108 M202 108 L186 62 H200" fill="none" stroke={CORAL} strokeWidth={6} strokeLinejoin="round" strokeLinecap="round" />
        <path d="M134 68 H154" stroke={TINTA} strokeWidth={7} strokeLinecap="round" />
      </g>
    </>
  ),
  casa: (c) => (
    <>
      <Nube x={72} y={34} lento />
      <Suelo />
      <Casa x={88} y={134} c={CORAL} />
      <Casa x={232} y={134} c={AGUA} />
      <g transform="translate(160 134) scale(1.35)">
        <Casa x={0} y={0} c={c} />
      </g>
    </>
  ),
  gente: () => (
    <>
      <Suelo />
      {[
        { x: 82, c: CORAL, p: '#D9A17B', s: 0 },
        { x: 134, c: AGUA, p: '#8D5A3C', s: 0.3 },
        { x: 186, c: SOL, p: '#F0C6A0', s: 0.6 },
        { x: 238, c: VERDE, p: '#B97F58', s: 0.9 },
      ].map((g) => (
        <g key={g.x} className="esc-salta" style={d(g.s)}>
          <path d={`M${g.x - 20} 142 V108 a20 20 0 0 1 40 0 V142 Z`} fill={g.c} />
          <circle cx={g.x} cy={74} r={15} fill={g.p} />
          <path d={`M${g.x - 5} 78 q5 5 10 0`} stroke={TINTA} strokeWidth={2} fill="none" strokeLinecap="round" />
        </g>
      ))}
      <path d="M160 26 C148 10 134 22 142 32 L160 46 L178 32 C186 22 172 10 160 26 Z" fill={CORAL} className="esc-late" />
    </>
  ),
  pantalla: (c) => (
    <>
      <rect x={122} y={16} width={76} height={130} rx={12} fill={TINTA} />
      <rect x={129} y={27} width={62} height={106} rx={5} fill={CREMA} />
      {[0, 1, 2].map((i) => (
        <rect key={i} x={137} y={39 + i * 28} width={46} height={20} rx={5} fill={[c, AGUA, SOL][i]} className="esc-salta" style={d(i * 0.3)} />
      ))}
      {[0, 1, 2].map((i) => (
        <g key={i} fill="none" stroke={c} strokeWidth={5} strokeLinecap="round" className="esc-parpadea" style={d(i * 0.3)}>
          <path d={`M${216 + i * 14} ${66 - i * 8} q${10 + i * 4} ${14 + i * 8} 0 ${28 + i * 16}`} />
          <path d={`M${104 - i * 14} ${66 - i * 8} q${-10 - i * 4} ${14 + i * 8} 0 ${28 + i * 16}`} />
        </g>
      ))}
    </>
  ),
  datos: (c) => (
    <>
      <path d="M72 136 H248" stroke={TINTA} strokeWidth={5} strokeLinecap="round" />
      {[
        { x: 88, h: 34, f: AGUA },
        { x: 128, h: 56, f: SOL },
        { x: 168, h: 78, f: CORAL },
        { x: 208, h: 100, f: c },
      ].map((b, i) => (
        <rect key={b.x} x={b.x} y={133 - b.h} width={28} height={b.h} rx={5} fill={b.f} className="esc-crece" style={d(i * 0.18)} />
      ))}
      <g className="esc-flota">
        <circle cx={118} cy={48} r={20} fill={CREMA} fillOpacity={0.65} stroke={TINTA} strokeWidth={6} />
        <path d="M133 63 L150 80" stroke={TINTA} strokeWidth={8} strokeLinecap="round" />
      </g>
    </>
  ),
  planeta: () => (
    <>
      {[[52, 34], [92, 118], [262, 48], [236, 126], [284, 96], [34, 84]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={3.5} fill={SOL} className="esc-parpadea" style={d(i * 0.35)} />
      ))}
      <g className="esc-flota">
        <circle cx={160} cy={80} r={52} fill={AGUA} />
        <path d="M122 54 C138 34 164 34 168 46 C172 60 150 60 146 74 C142 88 124 80 112 84 C108 72 114 62 122 54 Z" fill={VERDE} />
        <path d="M176 74 C196 66 210 76 210 88 C206 108 190 122 180 122 C174 108 164 94 176 74 Z" fill={VERDE} />
        <circle cx={144} cy={86} r={4} fill={TINTA} />
        <circle cx={172} cy={86} r={4} fill={TINTA} />
        <path d="M150 98 q8 8 16 0" stroke={TINTA} strokeWidth={4} fill="none" strokeLinecap="round" />
      </g>
      <g className="esc-gira" style={{ animationDuration: '14s' }}>
        <circle cx={160} cy={80} r={72} fill="none" stroke={CREMA} strokeWidth={3} strokeDasharray="5 13" />
        <circle cx={232} cy={80} r={7} fill={CREMA} />
        {/* Contrapeso invisible: el giro queda centrado en el planeta. */}
        <circle cx={88} cy={80} r={7} fill="transparent" />
      </g>
    </>
  ),
  bolsa: (c) => (
    <>
      <g className="esc-ondea" style={{ transformOrigin: 'center bottom' }}>
        <path d="M136 62 C136 32 184 32 184 62" fill="none" stroke={TINTA} strokeWidth={6} strokeLinecap="round" />
        <path d="M112 58 H208 L216 142 H104 Z" fill={c} />
        <path d="M160 116 C140 104 144 84 160 78 C176 84 180 104 160 116 Z" fill={CREMA} />
        <path d="M160 126 V92" stroke={CREMA} strokeWidth={4} strokeLinecap="round" />
      </g>
      <g className="esc-flota">
        <path d="M232 52 l26 -8 l16 26 l-26 16 Z" fill={SOL} />
        <circle cx={240} cy={57} r={3.5} fill={TINTA} />
      </g>
    </>
  ),
};
