// main.js — Starfall Duel game flow.
// You vs Vesper: both hands face-up, her intent telegraphed, 3 energy a turn.
// Decisions: counter her shield (+3), chain one suit (combo +2/+4…),
// pair equal values to heal, and end on a suit that shields you back.

import { SUITS, buildDeck, makeRng, counters, previewDamage } from './deck.js';
import { planTurn, chooseShield, intentText } from './ai-opponent.js';
import { render, cardEl } from './render-table.js';
import { startStarfield, floatText, banner, shake, flyToCentre, starShower } from './animations.js';
import { sfx } from './audio.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');
const sleep = (ms) => new Promise((r) => setTimeout(r, shot ? 0 : ms));

let rng, state;

function freshState() {
  rng = makeRng(seed);
  const deck = buildDeck(rng);
  const draw = (n) => deck.splice(0, n);
  const s = {
    deck, discard: [], hand: draw(5), foeHand: draw(5), played: [],
    hp: 30, foeHp: 30, energy: 3, turn: 1, score: 0,
    shield: null, foeShield: null, foePlan: [],
    chainSuit: null, chainCount: 0, lastValue: null,
    phase: 'title', log: 'The stars are dealt. Your move, duelist.',
    stats: { dealt: 0, combos: 0, counters: 0, healed: 0 },
  };
  s.foeShield = chooseShield(s.foeHand, s.foeHp);
  s.foePlan = planTurn(s.foeHand, 3, s.shield, s.hp);
  return s;
}

function refreshIntent() {
  state.foePlan = planTurn(state.foeHand, 3, state.shield, state.hp);
  $('intent').innerHTML = intentText(state.foePlan, state.foeShield,
    `${SUITS[state.foeShield].glyph} ${SUITS[state.foeShield].label}`);
}

function drawUp(hand) {
  while (hand.length < 5) {
    if (!state.deck.length) {
      state.deck = state.discard.splice(0);
      for (let i = state.deck.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [state.deck[i], state.deck[j]] = [state.deck[j], state.deck[i]];
      }
      if (!state.deck.length) break;
    }
    hand.push(state.deck.pop());
  }
}

function dealDamage(target, amount, anchorId) {
  if (target === 'foe') { state.foeHp -= amount; state.stats.dealt += amount; state.score += amount * 10; }
  else state.hp -= amount;
  floatText($(anchorId), `-${amount} ♥`);
  shake($(anchorId));
  sfx.hit(amount >= 8);
}

async function playCard(card, node, byFoe) {
  const hand = byFoe ? state.foeHand : state.hand;
  const idx = hand.indexOf(card);
  if (idx < 0) return;
  if (!byFoe) {
    if (state.phase !== 'player') return;
    if (card.cost > state.energy) {
      sfx.denied();
      state.log = `⚡ Not enough energy for <b>${card.name}</b> — it costs ${card.cost}.`;
      render(state, onPlay);
      return;
    }
    state.energy -= card.cost;
  }
  hand.splice(idx, 1);
  await flyToCentre(node || document.querySelector(`[data-id="${card.id}"]`));
  state.played.push(card);
  sfx.play();

  const targetShield = byFoe ? state.shield : state.foeShield;
  const isCounter = counters(card, targetShield);
  const chained = state.chainSuit === card.suit && state.chainCount > 0;
  const dmg = previewDamage(card, targetShield, state.chainSuit, state.chainCount);
  if (state.chainSuit === card.suit) state.chainCount++; else { state.chainSuit = card.suit; state.chainCount = 1; }

  dealDamage(byFoe ? 'you' : 'foe', dmg, byFoe ? 'yourbar' : 'foebar');
  if (isCounter) {
    sfx.counter();
    if (!byFoe) state.stats.counters++;
    floatText($(byFoe ? 'yourbar' : 'foebar'), 'COUNTER +3!', 'combo');
    banner('COUNTER +3!');
  }
  if (chained) {
    sfx.combo(state.chainCount);
    if (!byFoe) { state.stats.combos++; state.score += 25 * state.chainCount; }
    floatText($('center'), `COMBO ×${state.chainCount}!`, 'combo');
    banner(`${SUITS[card.suit].glyph} COMBO ×${state.chainCount}!`);
  }
  // Pair of equal values in one turn: resonance heals the player of the pair.
  if (state.lastValue === card.value) {
    const heal = 4;
    if (byFoe) state.foeHp = Math.min(30, state.foeHp + heal);
    else { state.hp = Math.min(30, state.hp + heal); state.stats.healed += heal; state.score += 30; }
    sfx.heal();
    floatText($(byFoe ? 'foebar' : 'yourbar'), `+${heal} ♥ resonance`, 'heal');
    state.lastValue = null;
  } else state.lastValue = card.value;

  if (!byFoe) state.shield = card.suit; // your last suit guards you
  state.log = `${byFoe ? '🌒 Vesper plays' : '☀️ You play'} <b>${card.name}</b> ` +
    `${SUITS[card.suit].glyph}${card.value} for <b>${dmg} damage</b>` +
    (isCounter ? ' (counter!)' : '') + (chained ? ' (combo!)' : '') + '.';
  refreshIntent();
  render(state, onPlay);
  checkEnd();
}

function onPlay(card, node) { playCard(card, node, false); }

function checkEnd() {
  if (state.phase === 'over') return true;
  if (state.foeHp <= 0) return endGame(true);
  if (state.hp <= 0) return endGame(false);
  return false;
}

function endGame(won) {
  state.phase = 'over';
  if (won) state.score += state.hp * 15 + Math.max(0, 12 - state.turn) * 40;
  $('endtitle').textContent = won ? '★ VICTORY ★' : 'ECLIPSED…';
  $('endtitle').className = won ? '' : 'lose';
  $('endsub').textContent = won
    ? 'Vesper bows beneath a sky full of falling stars. The duel is yours.'
    : 'Vesper gathers your stars into her eclipse. Shuffle up and read her hand again.';
  $('endstats').innerHTML =
    `★ score <b>${state.score}</b> · turns <b>${state.turn}</b> · damage <b>${state.stats.dealt}</b>` +
    ` · counters <b>${state.stats.counters}</b> · combos <b>${state.stats.combos}</b>`;
  fillFan($('endfan'));
  render(state, onPlay);
  setTimeout(() => {
    $('endscreen').classList.add('on');
    if (won) { sfx.win(); starShower(); } else sfx.lose();
  }, shot ? 0 : 650);
  return true;
}

async function endTurn() {
  if (state.phase !== 'player') return;
  state.phase = 'foe';
  state.discard.push(...state.played.splice(0));
  state.chainSuit = null; state.chainCount = 0; state.lastValue = null;
  state.log = '🌒 Vesper smiles and reaches for her cards…';
  sfx.turn();
  render(state, onPlay);
  await sleep(650);

  let energy = 3;
  const plan = planTurn(state.foeHand, energy, state.shield, state.hp);
  for (const card of plan) {
    if (state.phase === 'over') return;
    if (card.cost > energy || !state.foeHand.includes(card)) continue;
    energy -= card.cost;
    await playCard(card, document.querySelector(`#foehand [data-id="${card.id}"]`), true);
    await sleep(620);
  }
  if (checkEnd()) return;

  // New round.
  state.turn++;
  state.energy = 3;
  state.discard.push(...state.played.splice(0));
  state.chainSuit = null; state.chainCount = 0; state.lastValue = null;
  drawUp(state.hand); drawUp(state.foeHand);
  state.foeShield = chooseShield(state.foeHand, state.foeHp);
  state.phase = 'player';
  state.log = `✦ Turn ${state.turn}. Vesper shields ${SUITS[state.foeShield].glyph} ` +
    `<b>${SUITS[state.foeShield].label}</b> — counter it, chain a suit, or heal.`;
  sfx.deal();
  refreshIntent();
  render(state, onPlay);
}

function fillFan(el) {
  const show = [
    { id: 901, suit: 'ember', value: 8, cost: 3, name: 'Sunfall Phoenix' },
    { id: 902, suit: 'tide', value: 6, cost: 3, name: 'Abyss Leviathan' },
    { id: 903, suit: 'star', value: 7, cost: 3, name: 'Supernova' },
    { id: 904, suit: 'grove', value: 6, cost: 3, name: 'Verdant Colossus' },
    { id: 905, suit: 'ember', value: 5, cost: 2, name: 'Pyre Herald' },
  ];
  el.innerHTML = '';
  for (const c of show) el.appendChild(cardEl(c));
}

function start() {
  state = freshState();
  state.phase = 'player';
  $('title').classList.remove('on');
  $('endscreen').classList.remove('on');
  sfx.deal();
  refreshIntent();
  render(state, onPlay);
}

// Screenshot staging: real game state, arranged mid-duel / at the screens.
function stageShot() {
  state = freshState();
  if (shot === 'title') {
    state.phase = 'title';
    fillFan($('titlefan'));
    $('title').classList.add('on');
    refreshIntent(); render(state, onPlay);
    return;
  }
  state.phase = 'player';
  state.turn = 4; state.hp = 19; state.foeHp = 16; state.energy = 2; state.score = 340;
  state.stats = { dealt: 26, combos: 2, counters: 2, healed: 4 };
  // A readable, decision-rich board: counter card glowing in your hand.
  state.hand = [
    { id: 101, suit: 'ember', value: 6, cost: 3, name: 'Magma Titan' },
    { id: 102, suit: 'tide', value: 5, cost: 2, name: 'Moonlit Kraken' },
    { id: 103, suit: 'tide', value: 3, cost: 1, name: 'Tide Runner' },
    { id: 104, suit: 'grove', value: 4, cost: 2, name: 'Bramble Knight' },
    { id: 105, suit: 'star', value: 4, cost: 2, name: 'Comet Rider' },
  ];
  state.foeHand = [
    { id: 201, suit: 'grove', value: 8, cost: 3, name: 'Worldroot Ancient' },
    { id: 202, suit: 'ember', value: 4, cost: 2, name: 'Forge Serpent' },
    { id: 203, suit: 'tide', value: 2, cost: 1, name: 'Puddle Sprite' },
    { id: 204, suit: 'grove', value: 3, cost: 1, name: 'Thorn Dryad' },
    { id: 205, suit: 'star', value: 5, cost: 3, name: 'Nova Oracle' },
  ];
  state.played = [
    { id: 301, suit: 'tide', value: 4, cost: 2, name: 'Reef Guardian' },
    { id: 302, suit: 'tide', value: 2, cost: 1, name: 'Puddle Sprite' },
  ];
  state.chainSuit = 'tide'; state.chainCount = 2; state.lastValue = 2;
  state.shield = 'tide'; state.foeShield = 'ember'; // tide ● counters ember ▲
  state.log = '☀️ You play <b>Puddle Sprite</b> ●2 — <b>COMBO ×2!</b> Tide ● counters her Ember ▲ shield: strike again for <b>+3</b>.';
  refreshIntent();
  render(state, onPlay);
  if (shot === 'cover') banner('● COMBO ×2!');
  if (shot === 'win') { state.foeHp = 0; endGame(true); }
  if (shot === 'loss') { state.hp = 0; endGame(false); }
}

// ---- boot + input (keyboard and mouse) ----
startStarfield($('stars'));
state = freshState();
if (shot) stageShot();
else {
  fillFan($('titlefan'));
  $('title').classList.add('on');
  refreshIntent();
  render(state, onPlay);
}
$('start').addEventListener('click', start);
$('again').addEventListener('click', start);
$('endturn').addEventListener('click', endTurn);
addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && state.phase === 'title') start();
  else if ((e.key === 'r' || e.key === 'R') && state.phase === 'over') start();
  else if (e.key === 'm' || e.key === 'M') {
    const muted = sfx.toggleMute();
    state.log = muted ? '🔇 Sound off.' : '🔊 Sound on.';
    render(state, onPlay);
  } else if ((e.key === ' ' || e.key === 'e' || e.key === 'E') && state.phase === 'player') {
    e.preventDefault(); endTurn();
  } else if (/^[1-5]$/.test(e.key) && state.phase === 'player') {
    const card = state.hand[Number(e.key) - 1];
    if (card) playCard(card, document.querySelector(`#yourhand [data-id="${card.id}"]`), false);
  }
});

// Playtest hook: lets a headless run assert real game behaviour.
window.__starfall = { get state() { return state; }, start, endTurn, playCard };
