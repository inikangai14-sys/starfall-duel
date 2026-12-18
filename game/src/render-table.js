// render-table.js — draws the whole table from game state.
// Cards carry a huge value, a shape glyph, the suit name and an energy cost,
// so a contact-sheet thumbnail still tells you exactly what is in each hand.

import { SUITS, counters } from './deck.js';

const $ = (id) => document.getElementById(id);

export function cardEl(card, opts = {}) {
  const el = document.createElement('div');
  el.className = `card ${card.suit}` + (opts.mini ? ' mini' : '');
  el.dataset.id = card.id;
  el.title = `${card.name} — ${SUITS[card.suit].label} ${card.value}, costs ${card.cost} energy`;
  el.innerHTML =
    `<div class="top"><div class="value">${card.value}</div>` +
    `<div class="cost" title="energy cost">⚡${card.cost}</div></div>` +
    `<div class="glyph">${SUITS[card.suit].glyph}</div>` +
    `<div class="cname">${card.name}</div>` +
    `<div class="suitline">${SUITS[card.suit].glyph} ${SUITS[card.suit].label}</div>` +
    (opts.key ? `<div class="key">${opts.key}</div>` : '');
  return el;
}

function renderHand(el, hand, optsFor, decorate) {
  el.innerHTML = '';
  hand.forEach((card, i) => {
    const node = cardEl(card, optsFor(card, i));
    decorate(node, card, i);
    el.appendChild(node);
  });
}

export function render(state, onPlay) {
  // Hands
  renderHand($('foehand'), state.foeHand, () => ({}), (node, card) => {
    if (state.foePlan[0] === card) node.classList.add('intended');
  });
  renderHand($('yourhand'), state.hand, (card, i) => ({ key: i + 1 }), (node, card) => {
    const playable = state.phase === 'player' && card.cost <= state.energy;
    node.classList.toggle('playable', playable);
    node.classList.toggle('unaffordable', state.phase === 'player' && card.cost > state.energy);
    if (playable && counters(card, state.foeShield)) node.classList.add('counter');
    node.tabIndex = playable ? 0 : -1;
    node.setAttribute('role', 'button');
    node.setAttribute('aria-label', `Play ${card.name}, ${SUITS[card.suit].label} ${card.value}, cost ${card.cost}`);
    node.addEventListener('click', () => onPlay(card, node));
    node.addEventListener('keydown', (e) => { if (e.key === 'Enter') onPlay(card, node); });
  });

  // Centre pile: cards played this round, newest last.
  const played = $('played');
  played.innerHTML = '';
  if (!state.played.length) {
    played.innerHTML = '<div style="color:#8fa0e0;font-style:italic;font-size:17px">✦ the duelling circle ✦</div>';
  } else {
    for (const card of state.played.slice(-3)) played.appendChild(cardEl(card, { mini: true }));
  }

  // Bars, shields, energy, score.
  const setHp = (fill, num, hp) => { $(fill).style.width = Math.max(0, hp / 30 * 100) + '%'; $(num).textContent = Math.max(0, hp); };
  setHp('foehp', 'foehpnum', state.foeHp);
  setHp('yourhp', 'yourhpnum', state.hp);
  $('foeshield').textContent = state.foeShield ? `🛡 ${SUITS[state.foeShield].glyph} ${SUITS[state.foeShield].label} shield` : '';
  $('yourshield').textContent = state.shield ? `🛡 ${SUITS[state.shield].glyph} ${SUITS[state.shield].label} shield` : '';
  $('deckcount').textContent = state.deck.length;
  $('score').textContent = state.score;
  $('turn').textContent = state.turn;
  $('orbs').innerHTML = [0, 1, 2].map((i) =>
    `<span class="orb ${i < state.energy ? 'on' : ''}" style="display:inline-block;vertical-align:middle"></span>`).join(' ');
  $('endturn').disabled = state.phase !== 'player';
  $('log').innerHTML = state.log;
}
