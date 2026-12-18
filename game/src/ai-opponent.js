// ai-opponent.js — Vesper, the Eclipse Dealer.
// Her hand is face-up and her plan is telegraphed, so the player's real
// decision each turn is: race her, counter her shield, or heal through it.

import { counters, previewDamage } from './deck.js';

// Pick the sequence Vesper intends to play with `energy` energy.
// Greedy by damage-per-energy, preferring a same-suit chain for combo bonus,
// and lethal-first: if any single card kills, she leads with it.
export function planTurn(hand, energy, targetShield, targetHp) {
  const affordable = hand.filter((c) => c.cost <= energy);
  if (!affordable.length) return [];

  const lethal = affordable
    .filter((c) => previewDamage(c, targetShield, null, 0) >= targetHp)
    .sort((a, b) => a.cost - b.cost)[0];
  if (lethal) return [lethal];

  let best = null;
  for (const lead of affordable) {
    const plan = [lead];
    let left = energy - lead.cost;
    let chain = 1;
    const rest = hand.filter((c) => c !== lead)
      .sort((a, b) => previewDamage(b, targetShield, lead.suit, chain) / b.cost
                    - previewDamage(a, targetShield, lead.suit, chain) / a.cost);
    for (const c of rest) {
      if (c.cost <= left) { plan.push(c); left -= c.cost; if (c.suit === lead.suit) chain++; }
    }
    const total = plan.reduce((sum, c, i) =>
      sum + previewDamage(c, targetShield, i ? plan[0].suit : null,
        plan.slice(0, i).filter((p) => p.suit === c.suit).length), 0);
    if (!best || total > best.total) best = { plan, total };
  }
  return best.plan;
}

// The shield Vesper raises for the coming player turn: the suit she holds
// most of (she guards what she hoards), star only when she is desperate.
export function chooseShield(hand, hp) {
  const counts = {};
  for (const c of hand) if (c.suit !== 'star') counts[c.suit] = (counts[c.suit] || 0) + 1;
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  if (hp <= 8 && hand.some((c) => c.suit === 'star')) return 'star';
  return top ? top[0] : 'star';
}

// One readable sentence of intent for the top bar.
export function intentText(plan, shieldSuit, shieldGlyph) {
  if (!plan.length) return `🛡 Shield ${shieldGlyph} — Vesper only guards`;
  const total = plan.reduce((s, c) => s + c.value, 0);
  return `⚔ Next: <b>${plan[0].name}</b> · ${plan.length} card${plan.length > 1 ? 's' : ''} ≈ <b>${total} dmg</b> · 🛡 ${shieldGlyph}`;
}
