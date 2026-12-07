export const KEY_IDS = ["archive_key", "study_key", "forbidden_key", "vault_key"];
export const ANCIENT_BOOK_IDS = [
  "book_librarian",
  "book_crawler",
  "book_student",
  "book_keeper",
  "book_architect"
];
export const TOTAL_ANCIENT_BOOKS = ANCIENT_BOOK_IDS.length;
export const TOTAL_KEYS = KEY_IDS.length;

export const ITEM_CATEGORIES = [
  { id: "all", label: "All" },
  { id: "key", label: "Keys" },
  { id: "note", label: "Notes" },
  { id: "book", label: "Books" },
  { id: "puzzle", label: "Puzzle" },
  { id: "consumable", label: "Gear" }
];

export const ITEM_CATALOG = {
  // === CONSUMABLES & GEAR ===
  battery_cell: {
    id: "battery_cell",
    name: "Battery Cell",
    category: "consumable",
    icon: "battery",
    description: "Copper-zinc cell restoring +45% flashlight battery when used.",
    inspectText:
      "A heavy dry-cell battery scavenged from the night watchman's lantern kit. Insert it when your beam gutters in the dark.",
    usable: true,
    useLabel: "Use (+45% BAT)",
    droppable: true
  },
  lavender_salts: {
    id: "lavender_salts",
    name: "Lavender Salts",
    category: "consumable",
    icon: "vial",
    description: "Smelling salts bottled by the apothecary. Calms fear (+22% SAN).",
    inspectText:
      "Dried lavender steeped in ammonia spirits. Inhaling the sharp scent steadies trembling hands and clears spectral whispers (+22% Sanity).",
    usable: true,
    useLabel: "Inhale (+22% SAN)",
    droppable: true
  },

  // === KEYS ===
  archive_key: {
    id: "archive_key",
    name: "Brass Sanctum Key",
    category: "key",
    icon: "key",
    description: "Unlocks brass-latched interior doors in the Whispering Reading Room.",
    inspectText:
      "A heavy tarnish-spotted brass key stamped with 'WING I'. Use it beside a brass-latched oak door to open a silent shortcut.",
    usable: true,
    useLabel: "Unlock Door",
    droppable: false
  },
  study_key: {
    id: "study_key",
    name: "Flooded Study Key",
    category: "key",
    icon: "key",
    description: "Unlocks rusted wing doors inside the Sunken Study Wing.",
    inspectText:
      "Cold verdigris clings to the teeth of this iron key. Use it near a rusted study door to force the swollen latch.",
    usable: true,
    useLabel: "Unlock Door",
    droppable: false
  },
  forbidden_key: {
    id: "forbidden_key",
    name: "Forbidden Ward Key",
    category: "key",
    icon: "key",
    description: "Unlocks iron-bound doors inside the Forbidden Archives.",
    inspectText:
      "A soot-darkened skeleton key etched with 'WING III'. Stand beside an iron-bound archive door and use it to slip past guarded corridors.",
    usable: true,
    useLabel: "Unlock Door",
    droppable: false
  },
  vault_key: {
    id: "vault_key",
    name: "Iron Vault Key",
    category: "key",
    icon: "key",
    description: "Unlocks the Keeper's brass gate in The Obsidian Vault.",
    inspectText:
      "Forged from black crucible iron with three squared wards. Stand before the Keeper's gate and use it to unlock the north corridor.",
    usable: true,
    useLabel: "Unlock Door",
    droppable: false
  },

  // === PUZZLE OBJECTS & TACTICAL RELICS ===
  brass_bell: {
    id: "brass_bell",
    name: "Library Brass Bell",
    category: "puzzle",
    icon: "bell",
    description: "Ring to lure nearby enemies (360px sound), or drop as a floor decoy.",
    inspectText:
      "A high-pitched desk bell from the return counter. Ringing or dropping it sends echoes down the stacks, drawing The Crawler and patrols away from your path.",
    usable: true,
    useLabel: "Ring Bell",
    droppable: true
  },
  torn_page_1: {
    id: "torn_page_1",
    name: "Torn Page I",
    category: "puzzle",
    icon: "page",
    description: "Archive Lock clue (Digit 1 = 3): 'THREE candles burned before the altar.'",
    inspectText:
      "Torn Ledger — Floor 1 (Archive Lock)\n\n\"THREE candles burned before the altar, though the wax ran red as ink.\"\n\nCipher Position 1: 3",
    usable: true,
    useLabel: "Check Lock",
    droppable: true
  },
  torn_page_2: {
    id: "torn_page_2",
    name: "Torn Page II",
    category: "puzzle",
    icon: "page",
    description: "Archive Lock clue (Digits 2-3 = 7, 1): 'SEVEN bells tolled, ONE cracked.'",
    inspectText:
      "Torn Ledger — Floor 1 (Archive Lock)\n\n\"SEVEN bells tolled at curfew; only ONE brass tongue cracked in the frost.\"\n\nCipher Positions 2 & 3: 7, 1",
    usable: true,
    useLabel: "Check Lock",
    droppable: true
  },
  torn_page_3: {
    id: "torn_page_3",
    name: "Torn Page III",
    category: "puzzle",
    icon: "page",
    description: "Archive Lock clue (Digit 4 = 9): 'NINE steps lead beneath the choir.'",
    inspectText:
      "Torn Ledger — Floor 1 (Archive Lock)\n\n\"NINE stone steps descend beneath the empty choir loft.\"\n\nCipher Position 4: 9",
    usable: true,
    useLabel: "Check Lock",
    droppable: true
  },
  study_page_1: {
    id: "study_page_1",
    name: "Chained Folio I",
    category: "puzzle",
    icon: "page",
    description: "Study Lock clue (Digits 1-2 = 4, 2): 'FOUR lanterns above TWO desks.'",
    inspectText:
      "Chained Folio Fragment — Floor 2\n\n\"FOUR lanterns swung above TWO cracked oak desks.\"\n\nCipher Positions 1 & 2: 4, 2",
    usable: true,
    useLabel: "Check Lock",
    droppable: true
  },
  study_page_2: {
    id: "study_page_2",
    name: "Chained Folio II",
    category: "puzzle",
    icon: "page",
    description: "Study Lock clue (Digit 3 = 8): 'EIGHT bells tolled in the flooded nave.'",
    inspectText:
      "Chained Folio Fragment — Floor 2\n\n\"EIGHT solemn bells echoed across the flooded nave.\"\n\nCipher Position 3: 8",
    usable: true,
    useLabel: "Check Lock",
    droppable: true
  },
  study_page_3: {
    id: "study_page_3",
    name: "Chained Folio III",
    category: "puzzle",
    icon: "page",
    description: "Study Lock clue (Digit 4 = 6): 'SIX chains bind the sunken door.'",
    inspectText:
      "Chained Folio Fragment — Floor 2\n\n\"SIX rusted chains bind the sunken study stairwell.\"\n\nCipher Position 4: 6",
    usable: true,
    useLabel: "Check Lock",
    droppable: true
  },
  archive_page_1: {
    id: "archive_page_1",
    name: "Vault Cipher I",
    category: "puzzle",
    icon: "page",
    description: "Vault Lock clue (Digits 1-2 = 6, 0): 'SIX shadows past ZERO lamps.'",
    inspectText:
      "Forbidden Index Slip — Floor 3\n\n\"SIX shadows crept softly past ZERO lit lamps.\"\n\nCipher Positions 1 & 2: 6, 0",
    usable: true,
    useLabel: "Check Lock",
    droppable: true
  },
  archive_page_2: {
    id: "archive_page_2",
    name: "Vault Cipher II",
    category: "puzzle",
    icon: "page",
    description: "Vault Lock clue (Digits 3-4 = 5, 2): 'FIVE scratches by TWO iron doors.'",
    inspectText:
      "Forbidden Index Slip — Floor 3\n\n\"FIVE claw marks beside TWO cold iron doors.\"\n\nCipher Positions 3 & 4: 5, 2",
    usable: true,
    useLabel: "Check Lock",
    droppable: true
  },
  rune_tablet: {
    id: "rune_tablet",
    name: "Ashen Rune Tablet",
    category: "puzzle",
    icon: "rune",
    description: "Exit Seal order: IGNIS -> UMBRA -> AQUA -> AETHER.",
    inspectText:
      "Obsidian Exit Seal Inscription — Floor 4\n\nStrike the four elemental wards in strict order:\n1. IGNIS (Ember)\n2. UMBRA (Shadow)\n3. AQUA (Tide)\n4. AETHER (Breath)",
    usable: true,
    useLabel: "Check Seal",
    droppable: true
  },

  // === COLLECTIBLE LORE NOTES ===
  note_intro: {
    id: "note_intro",
    name: "Watchman's Memo",
    category: "note",
    icon: "note",
    description: "Curfew memo warning of the Faceless Librarian and alcoves.",
    inspectText:
      "Night Watchman's Memo\n\nIf you are trapped after the curfew chime, do not sprint down the main aisle.\n\nThe Faceless Librarian hunts by light and footstep. Slip into the shadowed alcoves (marked with blue curtains) or lockers when your heartbeat rises.",
    usable: true,
    useLabel: "Read Note",
    droppable: false
  },
  note_study: {
    id: "note_study",
    name: "Assistant's Warning",
    category: "note",
    icon: "note",
    description: "Field note describing The Crawler's acute hearing and sudden lunges.",
    inspectText:
      "Assistant's Warning\n\nSomething low skitters along the reading carpets. Its eyes are weak, yet it hears every dropped bell and hasty step from across the wing.\n\nMove softly and watch its sudden lunges.",
    usable: true,
    useLabel: "Read Note",
    droppable: false
  },
  note_forbidden: {
    id: "note_forbidden",
    name: "Scholar's Margin",
    category: "note",
    icon: "note",
    description: "Torn note revealing how The Forgotten Student reacts to light.",
    inspectText:
      "Scholar's Torn Margin\n\nThe Forgotten Student drifts silently through the gloom. Direct flashlight beams force him to recoil, yet in darkness he closes distance between breaths.",
    usable: true,
    useLabel: "Read Note",
    droppable: false
  },
  note_archive: {
    id: "note_archive",
    name: "Curator's Entry",
    category: "note",
    icon: "note",
    description: "Final entry warning of The Archive Keeper smashing oak doors.",
    inspectText:
      "Curator's Final Entry\n\nThe Archive Keeper's burning lantern cuts wide through the stacks, and closed oak doors splinter before him.\n\nSeize the Ashen Rune Tablet from the north gallery, unseal the Courtyard Gate, and escape into the rain.",
    usable: true,
    useLabel: "Read Note",
    droppable: false
  },

  // === ANCIENT BOOKS ===
  book_librarian: {
    id: "book_librarian",
    name: "Ledger of Silent Choirs",
    category: "book",
    icon: "book",
    sanityBonus: 18,
    description: "Ancient crimson ledger. Study (+18% SAN once) for Librarian survival lore.",
    inspectText:
      "Ledger of Silent Choirs (c. 1841)\n\n\"She remembers every footfall that ever bruised these flagstones. Close wooden doors behind you to sever her gaze, or slip quietly into a shadowed alcove before she sees you enter.\"",
    usable: true,
    useLabel: "Study Tome",
    droppable: false
  },
  book_crawler: {
    id: "book_crawler",
    name: "Sub-Stacks Bestiary",
    category: "book",
    icon: "book",
    sanityBonus: 18,
    description: "Leather-bound tract. Study (+18% SAN once) to learn The Crawler's weakness.",
    inspectText:
      "Bestiary of the Sub-Stacks (Unindexed)\n\n\"Blind to distant shadows, the Crawler hunts almost wholly by ear. Toss or ring a brass bell down a side aisle, then walk—never run—while it snaps after the echo.\"",
    usable: true,
    useLabel: "Study Tome",
    droppable: false
  },
  book_student: {
    id: "book_student",
    name: "Forgotten Scholar Diary",
    category: "book",
    icon: "book",
    sanityBonus: 20,
    description: "Scorched journal. Study (+20% SAN once) on countering The Forgotten Student.",
    inspectText:
      "Diary of the Forgotten Scholar\n\n\"The candle-flame stung his pale eyes and pinned him in place. Yet the moment my wick failed, I heard his coat brush behind me twice as fast. Keep your beam trained on him if you must pass.\"",
    usable: true,
    useLabel: "Study Tome",
    droppable: false
  },
  book_keeper: {
    id: "book_keeper",
    name: "Codex of Iron Lanterns",
    category: "book",
    icon: "book",
    sanityBonus: 22,
    description: "Heavy iron-clasped codex. Study (+22% SAN once) on surviving the Vault.",
    inspectText:
      "Codex of the Iron Lantern (Vault Edition)\n\n\"Do not trust wooden latches when the Keeper's red brazier rounds the corner—his shoulder splinters oak like dry reed. Only brick masonry and silent lockers truly conceal you.\"",
    usable: true,
    useLabel: "Study Tome",
    droppable: false
  },
  book_architect: {
    id: "book_architect",
    name: "Architect's Obsidian Grimoire",
    category: "book",
    icon: "book",
    sanityBonus: 25,
    description: "The fifth forbidden volume. Study (+25% SAN once) for the Library's true design.",
    inspectText:
      "The Architect's Obsidian Grimoire (Sealed Copy V)\n\n\"Four wings bind the curfew curse—Reading Room, Study, Archives, and Obsidian Vault. Those who gather all five volumes and break the elemental seal walk free beneath the rain.\"",
    usable: true,
    useLabel: "Study Tome",
    droppable: false
  }
};

/**
 * Manages player items, keys, notes, ancient books, puzzle relics, and consumables.
 */
export class InventorySystem {
  constructor() {
    this.items = new Map();
    this.studiedBooks = new Set();
    this.collectedBooks = new Set();
    this.collectedKeys = new Set();
    this.recentlyCollectedId = null;
  }

  addItem(id, qty = 1) {
    const def = ITEM_CATALOG[id];
    if (!def || qty <= 0) return false;
    const current = this.items.get(id) || 0;
    this.items.set(id, current + qty);
    this.recentlyCollectedId = id;
    if (def.category === "book") {
      this.collectedBooks.add(id);
    } else if (def.category === "key") {
      this.collectedKeys.add(id);
    }
    return true;
  }

  getCollectedBooksCount() {
    return this.collectedBooks.size;
  }

  getCollectedKeysCount() {
    return this.collectedKeys.size;
  }

  clearRecentlyCollected() {
    this.recentlyCollectedId = null;
  }

  removeItem(id, qty = 1) {
    const current = this.items.get(id) || 0;
    if (current < qty) return false;
    const next = current - qty;
    if (next <= 0) {
      this.items.delete(id);
    } else {
      this.items.set(id, next);
    }
    return true;
  }

  hasItem(id, qty = 1) {
    return (this.items.get(id) || 0) >= qty;
  }

  getCount(id) {
    return this.items.get(id) || 0;
  }

  isBookStudied(id) {
    return this.studiedBooks.has(id);
  }

  markBookStudied(id) {
    if (this.studiedBooks.has(id)) return false;
    this.studiedBooks.add(id);
    return true;
  }

  getAll(category = "all") {
    const list = [];
    for (const [id, quantity] of this.items.entries()) {
      const def = ITEM_CATALOG[id];
      if (!def) continue;
      if (category !== "all" && def.category !== category) continue;
      list.push({
        ...def,
        quantity,
        studied: def.category === "book" ? this.studiedBooks.has(id) : false
      });
    }
    return list;
  }

  getCountByCategory(category = "all") {
    let total = 0;
    for (const [id, qty] of this.items.entries()) {
      const def = ITEM_CATALOG[id];
      if (!def) continue;
      if (category !== "all" && def.category !== category) continue;
      total += qty;
    }
    return total;
  }

  getTotalCount() {
    let total = 0;
    for (const qty of this.items.values()) {
      total += qty;
    }
    return total;
  }

  clear() {
    this.items.clear();
    this.studiedBooks.clear();
    this.collectedBooks.clear();
    this.collectedKeys.clear();
    this.recentlyCollectedId = null;
  }

  serialize() {
    return {
      entries: Array.from(this.items.entries()),
      studiedBooks: Array.from(this.studiedBooks),
      collectedBooks: Array.from(this.collectedBooks),
      collectedKeys: Array.from(this.collectedKeys)
    };
  }

  deserialize(data) {
    this.items.clear();
    this.studiedBooks.clear();
    this.collectedBooks.clear();
    this.collectedKeys.clear();
    this.recentlyCollectedId = null;
    const entries = Array.isArray(data) ? data : data?.entries;
    if (Array.isArray(entries)) {
      for (const entry of entries) {
        if (Array.isArray(entry) && entry.length === 2 && ITEM_CATALOG[entry[0]]) {
          this.items.set(entry[0], Math.max(1, Number(entry[1]) || 1));
          const def = ITEM_CATALOG[entry[0]];
          if (def.category === "book") this.collectedBooks.add(entry[0]);
          if (def.category === "key") this.collectedKeys.add(entry[0]);
        }
      }
    }
    if (Array.isArray(data?.studiedBooks)) {
      for (const id of data.studiedBooks) {
        if (ITEM_CATALOG[id]) this.studiedBooks.add(id);
      }
    }
    if (Array.isArray(data?.collectedBooks)) {
      for (const id of data.collectedBooks) {
        if (ITEM_CATALOG[id]) this.collectedBooks.add(id);
      }
    }
    if (Array.isArray(data?.collectedKeys)) {
      for (const id of data.collectedKeys) {
        if (ITEM_CATALOG[id]) this.collectedKeys.add(id);
      }
    }
  }
}
