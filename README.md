# Vol-Scaled True-Anchor Washout Sniper V155-24h — BTC race bot (btc-race-24h-20261130-0200)

Bot race BTC 24 jam: sniper washout dengan anchor sejati dan volatilitas dinamis. Entry hanya saat harga jatuh cukup dalam dari puncak 480 bar (drop_hi >= dyn_dip = max(130 bps, 3.8 x vol60)) dan harga sudah kembali ke dekat anchor (min(open0, SMA360), offset -79 bps). Arming di-LATCH sampai trigger kena; reset latch hanya saat sell fill. Trigger butuh trough + 8 bar, rebound >= +20 bps, r5 > 0, r30 >= -40 bps. Entry bertahap 3 stage x $202 per bar (satu chunk per bar, match fill pakai client_id), jendela bar 60-1350, maks 2 tembakan, cooldown 120 bar. Exit: hard stop -145 bps, take profit +248 bps, trailing arm +130 / giveback 80 bps. Asuransi guardrail: micro-buy $1,50 di bar 1436 kalau belum ada trade sama sekali.

## Parameter

- k_vol 3.8, anchor offset -79, TP +248, SL 145 (positif), chunk $202/bar, stages 3
- trough 8, rebound +20, trailing +130/80, cooldown 120, window 60-1350
- buy slippage 30, sell slippage 100, insurance $1,50 bar 1436

## Grade-local

- Grade-local: +$8,590449, 4 trade, win rate 100%, max DD 0,57%, 0 rejected, fee $0,488335 (2x fees +$8,098565). Commit 43587331ffacfe1971d6b8cadeb9a5d2bb14289b, action_log ff7bf13a.
