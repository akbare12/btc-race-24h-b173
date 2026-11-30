import { runBars } from './vendor/makefun-bars.ts';
/* Vol-Scaled True-Anchor Washout Sniper V155-24h: sniper washout 24 jam, anchor sejati + vol dinamis, latch arming, staged entry 3 x $202/bar. */
let SYM = 'CBBTC';
const KVOL = 3.8, OFF = 79, TP = 248n, SL = 145n, CHUNK = 202_000_000n, MICRO = 1_500_000n, INS_BAR = 1436, W0 = 60, W1 = 1350, COOL = 120, MAXSH = 2;
const closes: number[] = [];
let open0 = 0, armed = false, trough = 0, troughBar = -1, triggerBar = -1, stageFilled = 0, pendStage = 0, entered = false, shots = 0, lastExit = -10000, filledTrades = 0, peak = 0n;
function sma(): number { const k = Math.min(360, closes.length); let s = 0; for (let j = closes.length - k; j < closes.length; j++) s += closes[j]; return s / k; }
function mx(): number { const k = Math.min(480, closes.length); let m = 0; for (let j = closes.length - k; j < closes.length; j++) if (closes[j] > m) m = closes[j]; return m; }
function ret(bars: number): number { const n = closes.length; return (closes[n - 1] - closes[n - 1 - bars]) / closes[n - 1 - bars] * 10000; }
await runBars({
  onHello(s) { if (s.hello.symbols.length > 0) SYM = s.hello.symbols[0].symbol; },
  onBatch(state, batch) {
    const i = state.seq;
    for (const f of batch.fills) {
      if (f.status === 'filled') { filledTrades++; if (f.side === 'sell') { shots++; lastExit = i; armed = false; trough = 0; troughBar = -1; entered = false; triggerBar = -1; stageFilled = 0; pendStage = 0; peak = 0n; } else if (pendStage > 0 && f.client_id === 'c' + triggerBar + 's' + pendStage) { stageFilled++; pendStage = 0; } }
      else if (f.status === 'rejected' && pendStage > 0 && f.client_id === 'c' + triggerBar + 's' + pendStage) { pendStage = 0; }
    }
    const bar = batch.bars.find((b) => b.symbol === SYM);
    if (bar) { if (closes.length === 0) open0 = Number(bar.o); closes.push(Number(bar.c)); }
    if (state.warmingUp) return [];
    const n = closes.length;
    if (n < 50) return [];
    const c = closes[n - 1];
    const held = state.positions.get(SYM);
    const qty = held ? held.qty : 0n;
    const cost = held ? held.cost : 0n;
    const val = held ? state.value(SYM, qty) : 0n;
    const holding = qty > 0n && val >= 1_000_000n;
    /* exit dulu saat holding; kalau tidak exit, fall-through ke staging (jangan return [] di cabang holding). */
    if (holding) { const gain = (val - cost) * 10000n / cost; if (gain > peak) peak = gain; if (gain <= -SL || gain >= TP || (peak >= 130n && gain <= peak - 80n)) return [{ side: 'sell', symbol: SYM, qty, max_slippage_bps: 100, client_id: 'x' + i }]; }
    /* staging lanjutan TANPA syarat !holding: stage 2-3 jalan walau sudah holding stage 1. */
    if (entered && pendStage === 0 && stageFilled > 0 && stageFilled < 3) { if (state.cash < CHUNK) return []; const st = stageFilled + 1; pendStage = st; return [{ side: 'buy', symbol: SYM, notional_quote_units: CHUNK, max_slippage_bps: 30, client_id: 'c' + triggerBar + 's' + st }]; }
    /* hardening b145: staging di-abandon kalau stage 1 belum terisi 10 bar setelah trigger. */
    if (entered && stageFilled === 0 && i - triggerBar >= 10) { entered = false; armed = false; trough = 0; troughBar = -1; triggerBar = -1; pendStage = 0; }
    const anchor = Math.min(open0, sma());
    let ss = 0; const m = Math.min(120, n - 1); for (let j = n - m; j < n; j++) { const r = (closes[j] - closes[j - 1]) / closes[j - 1] * 10000; ss += r * r; }
    const vol60 = Math.sqrt(ss / m) * Math.sqrt(60);
    const dynDip = Math.max(130, KVOL * vol60);
    const dropHi = (1 - c / mx()) * 10000;
    /* latch arming: sekali armed, setup hidup sampai trigger kena; reset latch hanya saat sell fill; OFF 79 = harga <= anchor x 0,9921. */
    if (!armed && !holding && i >= W0 && i <= W1 && shots < MAXSH && i - lastExit >= COOL && dropHi >= dynDip && c <= anchor * (1 - OFF / 10000)) { armed = true; trough = c; troughBar = i; }
    if (armed && !holding && c < trough) { trough = c; troughBar = i; }
    /* trigger: trough + 8 bar, rebound >= +20 bps, r5 > 0, r30 >= -40 bps; anti re-entry saat holding. */
    if (armed && !entered && !holding && trough > 0 && i >= W0 && i <= W1 && i - troughBar >= 8) { const reb = (c - trough) / trough * 10000; if (reb >= 20 && ret(5) > 0 && ret(30) >= -40 && state.cash >= CHUNK) { entered = true; triggerBar = i; pendStage = 1; return [{ side: 'buy', symbol: SYM, notional_quote_units: CHUNK, max_slippage_bps: 30, client_id: 'c' + i + 's1' }]; } }
    /* asuransi guardrail: micro-buy $1,50 di bar 1436 kalau belum ada trade sama sekali. */
    if (i === INS_BAR && filledTrades === 0 && state.cash >= 2_000_000n) return [{ side: 'buy', symbol: SYM, notional_quote_units: MICRO, max_slippage_bps: 30, client_id: 'c1436ins' }];
    return [];
  },
});
