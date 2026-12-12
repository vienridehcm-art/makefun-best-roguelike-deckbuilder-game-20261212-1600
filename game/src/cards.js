// cards.js — all 90 cards: 36 shared + 18 per hero. Effects are data; engine.js plays them.
// fx keys: dmg hits block draw energy poison burn weak vuln str dex heal gold self
//          regen thorns aoe exhaust ethereal tgt, power:{...per-turn / permanent}
const C = (id, name, cls, type, rarity, cost, icon, fx) => ({ id, name, cls, type, rarity, cost, icon, fx });

export const CARDS = [
  // ---- shared archive cards (36) ----
  C('ledger-strike','Ledger Strike','any','attack','common',1,'⚔',{dmg:6}),
  C('guarded-page','Guarded Page','any','skill','common',1,'🛡',{block:5}),
  C('quick-quill','Quick Quill','any','attack','common',0,'✒',{dmg:3,draw:1}),
  C('heavy-tome','Heavy Tome','any','attack','common',2,'📕',{dmg:14}),
  C('ink-shield','Ink Shield','any','skill','common',1,'◈',{block:7}),
  C('margin-note','Margin Note','any','skill','common',0,'✎',{draw:2,exhaust:1}),
  C('paper-cut','Paper Cut','any','attack','common',0,'✂',{dmg:4}),
  C('binding-chains','Binding Chains','any','skill','common',1,'⛓',{weak:2,tgt:1}),
  C('exposed-draft','Exposed Draft','any','skill','common',1,'◎',{vuln:2,tgt:1}),
  C('ember-ink','Ember Ink','any','attack','common',1,'♨',{dmg:5,burn:3}),
  C('venom-footnote','Venom Footnote','any','attack','common',1,'☣',{dmg:4,poison:3}),
  C('second-reading','Second Reading','any','skill','common',1,'↻',{draw:2}),
  C('deep-breath','Deep Breath','any','skill','uncommon',0,'○',{energy:1,exhaust:1}),
  C('iron-bookmark','Iron Bookmark','any','skill','uncommon',2,'▮',{block:14}),
  C('twin-strokes','Twin Strokes','any','attack','common',1,'⚔⚔',{dmg:4,hits:2}),
  C('sweeping-prose','Sweeping Prose','any','attack','common',1,'≋',{dmg:5,aoe:1}),
  C('focused-mind','Focused Mind','any','power','uncommon',1,'✊',{power:{str:2}}),
  C('stone-skin','Stone Skin','any','power','uncommon',1,'◆',{power:{dex:2}}),
  C('regenerating-script','Regenerating Script','any','power','uncommon',1,'✚',{power:{regen:3}}),
  C('thorn-margins','Thorn Margins','any','power','uncommon',1,'✸',{power:{thorns:3}}),
  C('burning-appendix','Burning Appendix','any','power','uncommon',2,'♨',{power:{burnAll:2}}),
  C('candlelit-study','Candlelit Study','any','power','rare',2,'☼',{power:{drawTurn:1}}),
  C('blood-price','Blood Price','any','skill','rare',0,'♥',{self:3,energy:2,draw:1,exhaust:1}),
  C('golden-clause','Golden Clause','any','skill','uncommon',1,'$',{gold:25,exhaust:1}),
  C('healing-verse','Healing Verse','any','skill','uncommon',1,'✚',{heal:6,exhaust:1}),
  C('shatter-spine','Shatter Spine','any','attack','uncommon',2,'✦',{dmg:10,vuln:2}),
  C('venom-chapter','Venom Chapter','any','attack','uncommon',2,'☣',{dmg:8,poison:6}),
  C('flame-chapter','Flame Chapter','any','attack','uncommon',2,'♨',{dmg:9,burn:6}),
  C('perfect-parry','Perfect Parry','any','skill','uncommon',1,'🛡',{block:6,draw:1}),
  C('desperate-slash','Desperate Slash','any','attack','common',1,'⚔',{dmg:9,self:2}),
  C('echoing-blow','Echoing Blow','any','attack','uncommon',2,'))',{dmg:7,hits:2}),
  C('archive-slam','Archive Slam','any','attack','rare',3,'⬢',{dmg:24}),
  C('vault-of-pages','Vault of Pages','any','skill','rare',3,'▦',{block:22,draw:2}),
  C('final-edit','Final Edit','any','attack','rare',3,'✎',{dmg:18,draw:2,exhaust:1}),
  C('phoenix-draft','Phoenix Draft','any','power','rare',2,'♆',{power:{phoenix:1}}),
  C('clockwork-heart','Clockwork Heart','any','power','rare',2,'⚙',{power:{energyTurn:1}}),
  // ---- Sera, Ember Alchemist (18) ----
  C('ember-jab','Ember Jab','ember','attack','common',1,'♨',{dmg:7,burn:2}),
  C('cinder-guard','Cinder Guard','ember','skill','common',1,'🛡',{block:7}),
  C('stoke-flames','Stoke Flames','ember','power','common',1,'✊',{power:{str:2}}),
  C('cinder-comet','Cinder Comet','ember','attack','uncommon',2,'☄',{dmg:16,burn:4}),
  C('ashen-veil','Ashen Veil','ember','skill','uncommon',1,'≋',{block:8,weak:1,aoe:1}),
  C('kindling','Kindling','ember','skill','common',0,'✦',{self:2,energy:1,exhaust:1}),
  C('pyre-dance','Pyre Dance','ember','attack','uncommon',1,'♨♨',{dmg:4,hits:3}),
  C('molten-armor','Molten Armor','ember','power','uncommon',2,'⬢',{block:10,power:{thorns:4}}),
  C('furnace-heart','Furnace Heart','ember','power','rare',2,'♥',{power:{str:3}}),
  C('wildfire','Wildfire','ember','attack','rare',2,'♨',{dmg:8,burn:3,aoe:1}),
  C('smoldering-hex','Smoldering Hex','ember','skill','common',1,'♨',{burn:8,tgt:1}),
  C('ember-step','Ember Step','ember','skill','common',0,'➤',{block:4,draw:1}),
  C('dragons-margin','Dragon’s Margin','ember','attack','rare',3,'🐉',{dmg:28,burn:6}),
  C('reignite','Reignite','ember','skill','uncommon',1,'✚',{heal:4,str:1,exhaust:1}),
  C('ash-storm','Ash Storm','ember','attack','uncommon',2,'≋',{dmg:6,weak:1,aoe:1}),
  C('coal-skin','Coal Skin','ember','skill','uncommon',2,'◆',{block:16}),
  C('spark-chain','Spark Chain','ember','attack','common',1,'⚡',{dmg:5,hits:2}),
  C('immolation','Immolation','ember','power','rare',1,'☼',{power:{burnAll:3}}),
  // ---- Maren, Tide Oracle (18) ----
  C('tide-slash','Tide Slash','tide','attack','common',1,'≈',{dmg:9,draw:1}),
  C('wave-guard','Wave Guard','tide','skill','common',1,'🛡',{block:9}),
  C('undertow','Undertow','tide','skill','common',1,'▽',{weak:3,draw:1,tgt:1}),
  C('brine-dart','Brine Dart','tide','attack','common',0,'➤',{dmg:3,poison:2}),
  C('deep-current','Deep Current','tide','power','rare',2,'≈',{power:{drawTurn:1}}),
  C('moonlit-pool','Moonlit Pool','tide','skill','uncommon',1,'☾',{heal:8,exhaust:1}),
  C('riptide','Riptide','tide','attack','uncommon',2,'≈',{dmg:12,draw:2}),
  C('foam-shield','Foam Shield','tide','skill','common',0,'○',{block:5}),
  C('drowning-verse','Drowning Verse','tide','attack','uncommon',2,'▽',{dmg:10,weak:2}),
  C('salt-ward','Salt Ward','tide','power','uncommon',1,'◆',{power:{dex:2}}),
  C('ebb-and-flow','Ebb and Flow','tide','skill','rare',2,'↻',{block:8,energy:1}),
  C('pearl-insight','Pearl Insight','tide','skill','common',0,'●',{draw:2,ethereal:1}),
  C('tsunami-page','Tsunami Page','tide','attack','rare',3,'≋',{dmg:14,aoe:1}),
  C('venom-tide','Venom Tide','tide','attack','common',1,'☣',{dmg:5,poison:5}),
  C('still-water','Still Water','tide','power','uncommon',1,'✚',{power:{regen:4}}),
  C('mirror-lake','Mirror Lake','tide','skill','uncommon',2,'◈',{block:12,draw:2}),
  C('sirens-call','Siren’s Call','tide','skill','uncommon',1,'◎',{vuln:3,tgt:1}),
  C('abyssal-maw','Abyssal Maw','tide','attack','rare',3,'⬢',{dmg:30,exhaust:1}),
  // ---- Bram, Thorn Warden (18) ----
  C('thorn-jab','Thorn Jab','thorn','attack','common',1,'✸',{dmg:6,poison:2}),
  C('bark-guard','Bark Guard','thorn','skill','common',1,'🛡',{block:8}),
  C('root-snare','Root Snare','thorn','skill','common',1,'⛓',{weak:2,vuln:1,tgt:1}),
  C('seed-bomb','Seed Bomb','thorn','attack','common',1,'✦',{dmg:7,aoe:1}),
  C('photosynthesis','Photosynthesis','thorn','power','uncommon',1,'☼',{power:{regen:4}}),
  C('bramble-coat','Bramble Coat','thorn','power','common',1,'✸',{power:{thorns:5}}),
  C('venom-bloom','Venom Bloom','thorn','attack','uncommon',2,'❀',{dmg:8,poison:8}),
  C('healing-sap','Healing Sap','thorn','skill','common',1,'✚',{heal:7,exhaust:1}),
  C('vine-lash','Vine Lash','thorn','attack','common',1,'≋',{dmg:5,hits:2,poison:1}),
  C('ancient-oak','Ancient Oak','thorn','skill','rare',3,'♣',{block:24,heal:5}),
  C('spore-cloud','Spore Cloud','thorn','skill','common',1,'☣',{poison:4,aoe:1}),
  C('thorn-volley','Thorn Volley','thorn','attack','uncommon',2,'✸✸',{dmg:4,hits:4}),
  C('grow-stronger','Grow Stronger','thorn','power','uncommon',1,'✊',{power:{str:2,dex:1}}),
  C('briar-maze','Briar Maze','thorn','skill','uncommon',2,'▦',{block:14,weak:1,aoe:1}),
  C('death-blossom','Death Blossom','thorn','attack','rare',3,'❀',{dmg:20,poison:10}),
  C('second-spring','Second Spring','thorn','skill','rare',2,'✚',{heal:14,exhaust:1}),
  C('ironwood-strike','Ironwood Strike','thorn','attack','uncommon',2,'⚔',{dmg:15,block:6}),
  C('world-tree','World Tree','thorn','power','rare',3,'♣',{power:{regen:6,thorns:4,str:2}}),
];
export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

// Upgraded (+) numbers: damage/block grow by half, statuses +1, cost-3 cards get cheaper.
export function upgradedFx(card) {
  const fx = JSON.parse(JSON.stringify(card.fx));
  if (fx.dmg) fx.dmg += Math.max(2, Math.ceil(fx.dmg / 2));
  if (fx.block) fx.block += Math.max(2, Math.ceil(fx.block / 2));
  for (const k of ['poison','burn','weak','vuln','str','dex','heal','regen','thorns']) if (fx[k]) fx[k] += 1;
  if (fx.power) for (const k of Object.keys(fx.power)) if (k !== 'phoenix') fx.power[k] += 1;
  return fx;
}
export function cardFx(inst) { const c = CARD_BY_ID[inst.id]; return inst.up ? upgradedFx(c) : c.fx; }
export function cardCost(inst) { const c = CARD_BY_ID[inst.id]; return inst.up && c.cost >= 3 ? c.cost - 1 : c.cost; }
export function cardName(inst) { return CARD_BY_ID[inst.id].name + (inst.up ? '+' : ''); }
export function needsTarget(inst) {
  const fx = cardFx(inst);
  if (fx.aoe) return false;
  return !!(fx.tgt || fx.dmg || fx.poison || fx.burn);
}
export function describeFx(fx) {
  const parts = [];
  if (fx.dmg) parts.push(`Deal ${fx.dmg}${fx.hits > 1 ? `×${fx.hits}` : ''} damage${fx.aoe ? ' to ALL' : ''}.`);
  if (fx.block) parts.push(`Gain ${fx.block} Block.`);
  if (fx.poison) parts.push(`Apply ${fx.poison} Poison${fx.aoe ? ' to ALL' : ''}.`);
  if (fx.burn) parts.push(`Apply ${fx.burn} Burn${fx.aoe ? ' to ALL' : ''}.`);
  if (fx.weak) parts.push(`Apply ${fx.weak} Weak${fx.aoe ? ' to ALL' : ''}.`);
  if (fx.vuln) parts.push(`Apply ${fx.vuln} Vulnerable.`);
  if (fx.str) parts.push(`Gain ${fx.str} Strength.`);
  if (fx.dex) parts.push(`Gain ${fx.dex} Dexterity.`);
  if (fx.draw) parts.push(`Draw ${fx.draw}.`);
  if (fx.energy) parts.push(`Gain ${fx.energy} Energy.`);
  if (fx.heal) parts.push(`Heal ${fx.heal}.`);
  if (fx.gold) parts.push(`Gain ${fx.gold} gold.`);
  if (fx.self) parts.push(`Lose ${fx.self} HP.`);
  if (fx.power) {
    const p = fx.power;
    if (p.str) parts.push(`+${p.str} Strength.`);
    if (p.dex) parts.push(`+${p.dex} Dexterity.`);
    if (p.regen) parts.push(`Regen ${p.regen}/turn.`);
    if (p.thorns) parts.push(`Thorns ${p.thorns}.`);
    if (p.burnAll) parts.push(`Burn ALL foes ${p.burnAll}/turn.`);
    if (p.drawTurn) parts.push(`Draw +${p.drawTurn}/turn.`);
    if (p.energyTurn) parts.push(`+${p.energyTurn} Energy/turn.`);
    if (p.phoenix) parts.push('Revive once at 30% HP.');
  }
  if (fx.ethereal) parts.push('Ethereal.');
  if (fx.exhaust) parts.push('Exhaust.');
  return parts.join(' ');
}
export function describeCard(inst) { return describeFx(cardFx(inst)); }
export const RARITY_COLOR = { common: '#b8c4d4', uncommon: '#3cc8ff', rare: '#ffd94d' };
export const TYPE_COLOR = { attack: '#ff6b5a', skill: '#3cc8ff', power: '#c89bff' };
