// Dua kit audio tambahan: Tech UI dan Cinematic. Struktur kit sama dengan
// enam kit lama di studio.js (slots, previewSfx, ambience, desc).

export const SOUND_KIT_EXTRA_ORDER = ['techui', 'cinematic', 'elegan'];

export const SOUND_MOTION_KITS_EXTRA = {
  techui: {
    id: 'techui',
    label: 'Tech UI',
    fullName: 'Tech UI / Digital',
    desc: 'Blip digital, ketukan kaca, swipe tipis, konfirmasi lembut',
    previewSfx: 'tech_blip',
    ambience: { hp: 150, lp: 900, gain: 0.027 },
    slots: {
      hookClick: ['tech_blip', 'glass_tick'],
      bubblePop: ['glass_tick', 'tech_blip'],
      textAppear: ['tech_blip', 'thin_swipe'],
      transWhip: ['thin_swipe', 'tech_blip'],
      transFlip: ['thin_swipe', 'glass_tick'],
      transSoft: ['glass_tick', 'soft_confirm', 'soft_tap'],
      strikeWipe: ['thin_swipe', 'glass_tick'],
      balanceSettle: ['soft_confirm', 'glass_tick'],
      counterTick: ['glass_tick', 'tech_blip'],
      counterLock: ['soft_confirm', 'glass_tick'],
      barTick: ['glass_tick', 'tech_blip'],
      barLand: ['soft_confirm', 'tech_blip'],
      stampLead: ['thin_swipe', 'tech_blip'],
      stampSlam: ['soft_confirm', 'glass_tick'],
      ctaLock: ['soft_confirm', 'tech_blip']
    }
  },
  cinematic: {
    id: 'cinematic',
    label: 'Cinematic',
    fullName: 'Cinematic / Trailer',
    desc: 'Sub-boom pendek, riser, reverse swell, impact di stempel CTA',
    previewSfx: 'sub_boom',
    ambience: { hp: 42, lp: 380, gain: 0.03 },
    slots: {
      hookClick: ['soft_confirm', 'sub_boom'],
      bubblePop: ['soft_confirm', 'sub_boom'],
      textAppear: ['soft_confirm', 'sub_boom'],
      transWhip: ['riser_swell', 'reverse_swell'],
      transFlip: ['riser_swell', 'reverse_swell'],
      transSoft: ['soft_confirm', 'sub_boom', 'soft_tap'],
      strikeWipe: ['soft_confirm', 'sub_boom'],
      balanceSettle: ['sub_boom', 'soft_confirm'],
      counterTick: ['soft_confirm', 'sub_boom'],
      counterLock: ['sub_boom', 'soft_confirm'],
      barTick: ['soft_confirm', 'sub_boom'],
      barLand: ['soft_confirm', 'sub_boom'],
      stampLead: ['riser_swell', 'reverse_swell'],
      stampSlam: ['cta_impact', 'sub_boom'],
      ctaLock: ['cta_impact', 'sub_boom']
    }
  },
  elegan: {
    id: 'elegan',
    label: 'Elegan',
    fullName: 'Elegan / Halus',
    desc: 'Ketukan kayu lembut berlapis kain, gesekan kertas halus, hembusan udara pelan, lock redam',
    previewSfx: 'elegan_wood',
    ambience: { hp: 62, lp: 480, gain: 0.036 },
    slots: {
      hookClick: ['elegan_wood', 'elegan_lock'],
      bubblePop: ['elegan_wood', 'elegan_cloth'],
      textAppear: ['elegan_cloth', 'elegan_air'],
      transWhip: ['elegan_air', 'elegan_cloth'],
      transFlip: ['elegan_air', 'elegan_cloth'],
      transSoft: ['elegan_wood', 'elegan_cloth'],
      strikeWipe: ['elegan_cloth', 'elegan_air'],
      balanceSettle: ['elegan_wood', 'elegan_lock'],
      counterTick: ['elegan_wood', 'elegan_cloth'],
      counterLock: ['elegan_lock', 'elegan_wood'],
      barTick: ['elegan_wood', 'elegan_cloth'],
      barLand: ['elegan_wood', 'elegan_cloth'],
      stampLead: ['elegan_cloth', 'elegan_air'],
      stampSlam: ['elegan_lock', 'elegan_wood'],
      ctaLock: ['elegan_lock', 'elegan_wood']
    }
  }
};
