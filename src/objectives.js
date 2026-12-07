/**
 * Catalog of 40 unique gameplay objectives (10 per level) across all 4 chapters.
 * Every objective defines a distinct metric condition, tangible reward, and
 * real progression consequence.
 */
export const OBJECTIVE_CATALOG = [
  // =========================================================================
  // LEVEL 1 — 1. THE SILENT WITNESS (10 objectives)
  // =========================================================================
  {
    id: "l1_watchman_memo",
    floorIndex: 0,
    title: "Read the Watchman's Memo",
    description: "Collect and read the Night Watchman's Memo in the center hall.",
    metric: "collected_note_intro",
    target: 1,
    reward: { sanity: 10, stamina: 8, label: "+10% SAN, +8% STM" },
    consequence: {
      type: "intel",
      label: "Unlocks curfew stealth dossier & steadies early pacing."
    }
  },
  {
    id: "l1_crimson_spines",
    floorIndex: 0,
    title: "Order the Crimson Spine Index",
    description: "Solve the chronological book sequence puzzle on Level 1.",
    metric: "solved_floor1_books",
    target: 1,
    reward: { sanity: 15, label: "+15% SAN" },
    consequence: {
      type: "cache_unlock",
      label: "Opens the hidden index drawer holding Lavender Salts."
    }
  },
  {
    id: "l1_search_cupboards",
    floorIndex: 0,
    title: "Scavenge the Reading Cupboards",
    description: "Search 2 wooden cupboards across The Silent Witness.",
    metric: "l1_cupboards_searched",
    target: 2,
    reward: { itemId: "battery_cell", itemName: "Battery Cell", label: "+1 Battery Cell" },
    consequence: {
      type: "supply",
      label: "Secures reserve dry cells in your satchel for deeper floors."
    }
  },
  {
    id: "l1_secret_bookcase",
    floorIndex: 0,
    title: "Uncover a False Bookcase",
    description: "Pull a Crimson Spine secret bookcase passage open.",
    metric: "l1_secret_opened",
    target: 1,
    reward: { sanity: 12, label: "+12% SAN" },
    consequence: {
      type: "shortcut",
      label: "Opens a silent stack-flanking route away from patrol sightlines."
    }
  },
  {
    id: "l1_silent_hiding",
    floorIndex: 0,
    title: "Vanish Unseen",
    description: "Slip into a locker or shadowed alcove unseen by any enemy.",
    metric: "l1_clean_hide",
    target: 1,
    reward: { sanity: 10, label: "+10% SAN" },
    consequence: {
      type: "perk_quiet",
      label: "Quiet Footsteps: Sprint noise radius reduced by 20%."
    }
  },
  {
    id: "l1_archive_key",
    floorIndex: 0,
    title: "Claim the Brass Sanctum Key",
    description: "Find and collect the Brass Sanctum Key.",
    metric: "collected_archive_key",
    target: 1,
    reward: { stamina: 25, label: "+25% STM" },
    consequence: {
      type: "key_access",
      label: "Grants access through the locked Brass-Latched Study Door."
    }
  },
  {
    id: "l1_unlock_study_door",
    floorIndex: 0,
    title: "Unlatch the Reading Study",
    description: "Unlock the Brass-Latched Study Door with its matching key.",
    metric: "unlocked_door_1",
    target: 1,
    reward: { battery: 15, label: "+15% BAT" },
    consequence: {
      type: "shortcut",
      label: "Connects the west reading stacks cleanly to the north hall."
    }
  },
  {
    id: "l1_ledger_choirs",
    floorIndex: 0,
    title: "Study Ledger of Silent Choirs",
    description: "Collect and study the first Ancient Book in your satchel.",
    metric: "studied_book_librarian",
    target: 1,
    reward: { health: 10, label: "+10% HP" },
    consequence: {
      type: "perk_sanity_1",
      label: "Sanity Ward I: Darkness dread drain reduced by 14% & records Book 1/5."
    }
  },
  {
    id: "l1_torn_pages",
    floorIndex: 0,
    title: "Assemble the Three Torn Pages",
    description: "Collect Torn Pages I, II, and III across Level 1.",
    metric: "l1_clues_count",
    target: 3,
    reward: { battery: 15, label: "+15% BAT" },
    consequence: {
      type: "gate_prereq",
      label: "Fulfills the progression gate to dial the Archive Stairwell lock."
    }
  },
  {
    id: "l1_escape_witness",
    floorIndex: 0,
    title: "Break the Brass Cipher & Descend",
    description: "Solve the Archive Brass Cipher and descend the stairwell.",
    metric: "cleared_floor_0",
    target: 1,
    reward: { health: 20, sanity: 15, label: "+20% HP, +15% SAN" },
    consequence: {
      type: "unlock_chapter",
      label: "Permanently unlocks Chapter 2: The Forbidden Archives."
    }
  },

  // =========================================================================
  // LEVEL 2 — 2. THE FORBIDDEN ARCHIVES (10 objectives)
  // =========================================================================
  {
    id: "l2_assistant_note",
    floorIndex: 1,
    title: "Recover the Assistant's Warning",
    description: "Collect the Assistant's Warning inside The Forbidden Archives.",
    metric: "collected_note_study",
    target: 1,
    reward: { sanity: 10, stamina: 15, label: "+10% SAN, +15% STM" },
    consequence: {
      type: "intel",
      label: "Logs Crawler acoustic ambush patterns into your satchel."
    }
  },
  {
    id: "l2_flooded_locker",
    floorIndex: 1,
    title: "Crack the Flooded Locker",
    description: "Solve the 4-digit Flooded Locker combination puzzle.",
    metric: "solved_floor2_locker",
    target: 1,
    reward: { battery: 20, label: "+20% BAT" },
    consequence: {
      type: "cache_unlock",
      label: "Releases emergency Lavender Salts from the rusted vault locker."
    }
  },
  {
    id: "l2_conduit_switches",
    floorIndex: 1,
    title: "Power Floodgate Conduit Switches",
    description: "Align all four brass relays on the Conduit Switch panel.",
    metric: "solved_floor2_switches",
    target: 1,
    reward: { battery: 15, label: "+15% BAT" },
    consequence: {
      type: "gate_prereq",
      label: "Energizes the Catacomb gate circuit required to exit Level 2."
    }
  },
  {
    id: "l2_bell_lure",
    floorIndex: 1,
    title: "Lure a Horror With the Bell",
    description: "Ring or drop the Library Brass Bell so a nearby enemy investigates.",
    metric: "l2_bell_lure",
    target: 1,
    reward: { sanity: 15, stamina: 20, label: "+15% SAN, +20% STM" },
    consequence: {
      type: "tactical",
      label: "Diverts Crawler and Librarian patrols away from key aisles."
    }
  },
  {
    id: "l2_study_key",
    floorIndex: 1,
    title: "Recover the Flooded Study Key",
    description: "Find and collect the Flooded Study Key.",
    metric: "collected_study_key",
    target: 1,
    reward: { health: 10, label: "+10% HP" },
    consequence: {
      type: "key_access",
      label: "Unlocks access to the Rusted Archive Door."
    }
  },
  {
    id: "l2_rusted_door",
    floorIndex: 1,
    title: "Unseal the Rusted Archive Door",
    description: "Unlock the Rusted Archive Door using the Flooded Study Key.",
    metric: "unlocked_door_2",
    target: 1,
    reward: { battery: 15, label: "+15% BAT" },
    consequence: {
      type: "shortcut",
      label: "Opens the eastern wing shortcut beside the north gallery."
    }
  },
  {
    id: "l2_rotunda_secrets",
    floorIndex: 1,
    title: "Breach Both Rotunda Secret Shelves",
    description: "Open both false bookcase secret passages on Level 2.",
    metric: "l2_secrets_opened",
    target: 2,
    reward: { itemId: "battery_cell", itemName: "Battery Cell", label: "+1 Battery Cell" },
    consequence: {
      type: "shortcut",
      label: "Creates an interior escape loop linking northern & southern wings."
    }
  },
  {
    id: "l2_bestiary_tome",
    floorIndex: 1,
    title: "Study Sub-Stacks Bestiary",
    description: "Collect and study the second Ancient Book in your satchel.",
    metric: "studied_book_crawler",
    target: 1,
    reward: { health: 10, label: "+10% HP" },
    consequence: {
      type: "perk_battery",
      label: "Battery Conservation: Flashlight drain reduced by 15% & records Book 2/5."
    }
  },
  {
    id: "l2_chained_folios",
    floorIndex: 1,
    title: "Gather All Three Study Pages",
    description: "Collect Study Pages I, II, and III across The Forbidden Archives.",
    metric: "l2_clues_count",
    target: 3,
    reward: { battery: 15, label: "+15% BAT" },
    consequence: {
      type: "gate_prereq",
      label: "Completes the cipher sequence prerequisite for the Catacomb Gate."
    }
  },
  {
    id: "l2_descend_catacombs",
    floorIndex: 1,
    title: "Crack Forbidden Cipher & Descend",
    description: "Solve the Forbidden Archive Cipher and enter Below the Dead.",
    metric: "cleared_floor_1",
    target: 1,
    reward: { health: 20, sanity: 15, label: "+20% HP, +15% SAN" },
    consequence: {
      type: "unlock_chapter",
      label: "Permanently unlocks Chapter 3: Below the Dead."
    }
  },

  // =========================================================================
  // LEVEL 3 — 3. BELOW THE DEAD (10 objectives)
  // =========================================================================
  {
    id: "l3_scholar_margin",
    floorIndex: 2,
    title: "Collect the Scholar's Margin",
    description: "Collect the Scholar's Torn Margin inside the crypt stacks.",
    metric: "collected_note_forbidden",
    target: 1,
    reward: { sanity: 12, label: "+12% SAN" },
    consequence: {
      type: "intel",
      label: "Logs The Forgotten Student's light-recoil vulnerability."
    }
  },
  {
    id: "l3_uv_mural",
    floorIndex: 2,
    title: "Attune the Nocturnal UV Mural",
    description: "Reveal all dusty stone plates and align the three nocturnal sigils.",
    metric: "solved_floor3_symbols",
    target: 1,
    reward: { sanity: 18, label: "+18% SAN" },
    consequence: {
      type: "gate_prereq",
      label: "Lifts the Ossuary ward prerequisite gating Level 3's exit lock."
    }
  },
  {
    id: "l3_diary_decode",
    floorIndex: 2,
    title: "Decode the Encrypted Diary",
    description: "Reverse the Caesar +3 shift on the Scholar's encrypted diary clasp.",
    metric: "solved_floor3_diary",
    target: 1,
    reward: { battery: 15, label: "+15% BAT" },
    consequence: {
      type: "cache_unlock",
      label: "Springs open the diary lock holding an emergency Battery Cell."
    }
  },
  {
    id: "l3_beam_recoil",
    floorIndex: 2,
    title: "Pin the Forgotten Student in Light",
    description: "Catch The Forgotten Student inside your active flashlight beam.",
    metric: "l3_student_flinched",
    target: 1,
    reward: { sanity: 18, label: "+18% SAN" },
    consequence: {
      type: "perk_sanity_2",
      label: "Sanity Ward II: Further reduces spectral sanity drain by 14%."
    }
  },
  {
    id: "l3_forbidden_key",
    floorIndex: 2,
    title: "Claim the Forbidden Ward Key",
    description: "Find and collect the Forbidden Ward Key.",
    metric: "collected_forbidden_key",
    target: 1,
    reward: { battery: 12, label: "+12% BAT" },
    consequence: {
      type: "key_access",
      label: "Unlocks access to the sealed Ossuary Iron Door."
    }
  },
  {
    id: "l3_iron_door",
    floorIndex: 2,
    title: "Open the Ossuary Iron Door",
    description: "Unlock the Ossuary Iron Door using the Forbidden Ward Key.",
    metric: "unlocked_door_3",
    target: 1,
    reward: { itemId: "lavender_salts", itemName: "Lavender Salts", label: "+1 Lavender Salts" },
    consequence: {
      type: "shortcut",
      label: "Connects the southeastern crypt loop for clean pursuit breaks."
    }
  },
  {
    id: "l3_tactical_door",
    floorIndex: 2,
    title: "Barricade Sight With Oak",
    description: "Close an interior wooden door while a horror stalks within 240px.",
    metric: "l3_tactical_door_shut",
    target: 1,
    reward: { stamina: 25, label: "+25% STM" },
    consequence: {
      type: "perk_stamina",
      label: "Swift Stride: Sprint stamina drain reduced by 15%."
    }
  },
  {
    id: "l3_scholar_diary_book",
    floorIndex: 2,
    title: "Study Forgotten Scholar Diary",
    description: "Collect and study the third Ancient Book in your satchel.",
    metric: "studied_book_student",
    target: 1,
    reward: { health: 12, label: "+12% HP" },
    consequence: {
      type: "tome_mastery",
      label: "Records Ancient Book 3/5 & reinforces spectral resistance."
    }
  },
  {
    id: "l3_crypt_folios",
    floorIndex: 2,
    title: "Recover Both Crypt Folios",
    description: "Collect Forbidden Folios I and II beneath the dead.",
    metric: "l3_clues_count",
    target: 2,
    reward: { battery: 15, label: "+15% BAT" },
    consequence: {
      type: "gate_prereq",
      label: "Completes the cipher digits required to unseal the Ossuary Gate."
    }
  },
  {
    id: "l3_unlock_sanctum",
    floorIndex: 2,
    title: "Unseal Ossuary & Reach Last Page",
    description: "Solve the Ossuary Index Lock and step into The Last Page.",
    metric: "cleared_floor_2",
    target: 1,
    reward: { health: 20, sanity: 15, label: "+20% HP, +15% SAN" },
    consequence: {
      type: "unlock_chapter",
      label: "Permanently unlocks Chapter 4: The Last Page."
    }
  },

  // =========================================================================
  // LEVEL 4 — 4. THE LAST PAGE (10 objectives)
  // =========================================================================
  {
    id: "l4_curator_entry",
    floorIndex: 3,
    title: "Read the Curator's Final Entry",
    description: "Collect the Curator's Final Entry inside the Obsidian Sanctum.",
    metric: "collected_note_archive",
    target: 1,
    reward: { sanity: 15, label: "+15% SAN" },
    consequence: {
      type: "intel",
      label: "Alerts you to The Archive Keeper shattering closed oak doors."
    }
  },
  {
    id: "l4_ward_circuit",
    floorIndex: 3,
    title: "Override Keeper's Ward Circuit",
    description: "Power all four breaker lamps on the Keeper's Ward Circuit.",
    metric: "solved_floor4_switches",
    target: 1,
    reward: { battery: 25, label: "+25% BAT" },
    consequence: {
      type: "gate_prereq",
      label: "Disables the Vault Gate breaker lock gating the Final Exit Seal."
    }
  },
  {
    id: "l4_vault_key",
    floorIndex: 3,
    title: "Seize the Iron Vault Key",
    description: "Find and collect the Iron Vault Key.",
    metric: "collected_vault_key",
    target: 1,
    reward: { health: 15, label: "+15% HP" },
    consequence: {
      type: "key_access",
      label: "Grants access through the Keeper's Brass Gate."
    }
  },
  {
    id: "l4_brass_gate",
    floorIndex: 3,
    title: "Unlock Keeper's Brass Gate",
    description: "Unlock the Keeper's Brass Gate with the Iron Vault Key.",
    metric: "unlocked_door_4",
    target: 1,
    reward: { itemId: "lavender_salts", itemName: "Lavender Salts", label: "+1 Lavender Salts" },
    consequence: {
      type: "shortcut",
      label: "Opens a critical northeastern bypass away from Keeper patrols."
    }
  },
  {
    id: "l4_survive_shatter",
    floorIndex: 3,
    title: "Outmaneuver a Splintered Door",
    description: "Witness The Archive Keeper smash an oak door and keep moving.",
    metric: "l4_keeper_broke_door",
    target: 1,
    reward: { stamina: 25, sanity: 15, label: "+25% STM, +15% SAN" },
    consequence: {
      type: "tactical",
      label: "Steel Nerves: Adrenaline surge refills sprint stamina in crisis."
    }
  },
  {
    id: "l4_iron_lantern_codex",
    floorIndex: 3,
    title: "Study Codex of Iron Lanterns",
    description: "Collect and study the fourth Ancient Book in your satchel.",
    metric: "studied_book_keeper",
    target: 1,
    reward: { health: 15, label: "+15% HP" },
    consequence: {
      type: "tome_mastery",
      label: "Records Ancient Book 4/5 & fortifies resistance to Keeper dread."
    }
  },
  {
    id: "l4_architect_grimoire",
    floorIndex: 3,
    title: "Study Architect's Obsidian Grimoire",
    description: "Collect and study the fifth Ancient Book in the northwest gallery.",
    metric: "studied_book_architect",
    target: 1,
    reward: { health: 15, label: "+15% HP" },
    consequence: {
      type: "tome_mastery",
      label: "Completes 5/5 Forbidden Volumes & unlocks the True Ending."
    }
  },
  {
    id: "l4_ashen_tablet",
    floorIndex: 3,
    title: "Claim the Ashen Rune Tablet",
    description: "Recover the Ashen Rune Tablet from the north vault gallery.",
    metric: "collected_rune_tablet",
    target: 1,
    reward: { battery: 20, label: "+20% BAT" },
    consequence: {
      type: "gate_prereq",
      label: "Satisfies the final relic requirement for the Courtyard Exit Seal."
    }
  },
  {
    id: "l4_use_salts_crisis",
    floorIndex: 3,
    title: "Steady Nerves Inside the Vault",
    description: "Use Lavender Salts from your satchel while surviving Level 4.",
    metric: "l4_used_salts",
    target: 1,
    reward: { battery: 15, label: "+15% BAT" },
    consequence: {
      type: "tactical",
      label: "Clears low-sanity distortion ahead of the final seal."
    }
  },
  {
    id: "l4_break_final_seal",
    floorIndex: 3,
    title: "Shatter the Final Exit Seal & Escape",
    description: "Break the Final Courtyard Exit Seal and step out into the rain.",
    metric: "cleared_floor_3",
    target: 1,
    reward: { health: 100, sanity: 100, label: "Campaign Victory" },
    consequence: {
      type: "master_completion",
      label: "Ends the midnight curfew curse across all four interconnected wings."
    }
  }
];

/**
 * Tracks live progress, rewards, progression consequences, and local persistence
 * for all 40 gameplay objectives across the four library levels.
 */
export class ObjectiveSystem {
  constructor(lifetimeSavedIds = []) {
    this.progress = new Map();
    this.completedIds = new Set();
    this.lifetimeIds = new Set(Array.isArray(lifetimeSavedIds) ? lifetimeSavedIds : []);
  }

  recordEvent(metric, value = 1, { setMax = false, onComplete = null } = {}) {
    if (!metric) return [];
    const prev = this.progress.get(metric) || 0;
    const next = setMax ? Math.max(prev, value) : prev + value;
    this.progress.set(metric, next);

    const newlyCompleted = [];
    for (const def of OBJECTIVE_CATALOG) {
      if (def.metric !== metric) continue;
      if (this.completedIds.has(def.id)) continue;
      if (next >= def.target) {
        this.completedIds.add(def.id);
        this.lifetimeIds.add(def.id);
        newlyCompleted.push(def);
        if (onComplete) onComplete(def);
      }
    }
    return newlyCompleted;
  }

  getMetricValue(metric) {
    return this.progress.get(metric) || 0;
  }

  isCompleted(id) {
    return this.completedIds.has(id);
  }

  isPersisted(id) {
    return this.completedIds.has(id) || this.lifetimeIds.has(id);
  }

  getForFloor(floorIndex) {
    return OBJECTIVE_CATALOG.filter((o) => o.floorIndex === floorIndex).map((o) => {
      const done = this.completedIds.has(o.id);
      const savedPreviously = this.lifetimeIds.has(o.id);
      const val = done ? o.target : Math.min(o.target, this.getMetricValue(o.metric));
      return {
        ...o,
        current: val,
        completed: done,
        savedLocally: done || savedPreviously
      };
    });
  }

  getFloorStats(floorIndex, useLifetime = false) {
    const list = OBJECTIVE_CATALOG.filter((o) => o.floorIndex === floorIndex);
    const done = list.filter((o) =>
      useLifetime ? this.isPersisted(o.id) : this.isCompleted(o.id)
    ).length;
    return { done, total: list.length };
  }

  getOverallStats(useLifetime = true) {
    const done = OBJECTIVE_CATALOG.filter((o) =>
      useLifetime ? this.isPersisted(o.id) : this.isCompleted(o.id)
    ).length;
    return { done, total: OBJECTIVE_CATALOG.length };
  }

  getModifiers() {
    const sanityLevel =
      (this.isCompleted("l1_ledger_choirs") ? 1 : 0) +
      (this.isCompleted("l3_beam_recoil") ? 1 : 0);
    return {
      quietFootsteps: this.isCompleted("l1_silent_hiding"),
      batteryEfficiency: this.isCompleted("l2_bestiary_tome"),
      staminaEfficiency: this.isCompleted("l3_tactical_door"),
      sanityShieldLevel: sanityLevel
    };
  }

  clearRun() {
    this.progress.clear();
    this.completedIds.clear();
  }

  serialize() {
    return {
      progress: Array.from(this.progress.entries()),
      completedIds: Array.from(this.completedIds)
    };
  }

  deserialize(data, lifetimeSavedIds = []) {
    this.progress.clear();
    this.completedIds.clear();
    if (Array.isArray(lifetimeSavedIds)) {
      for (const id of lifetimeSavedIds) {
        this.lifetimeIds.add(id);
      }
    }
    if (Array.isArray(data?.progress)) {
      for (const entry of data.progress) {
        if (Array.isArray(entry) && entry.length === 2) {
          this.progress.set(entry[0], Number(entry[1]) || 0);
        }
      }
    }
    if (Array.isArray(data?.completedIds)) {
      for (const id of data.completedIds) {
        this.completedIds.add(id);
        this.lifetimeIds.add(id);
      }
    }
  }
}
