export const ITEM_CATALOG = {
  battery_cell: {
    id: "battery_cell",
    name: "Battery Cell",
    description: "Restores 45% flashlight battery when used.",
    usable: true,
    droppable: true
  },
  brass_bell: {
    id: "brass_bell",
    name: "Library Brass Bell",
    description: "Drop from Bag to make a loud metallic clatter (350px) and lure enemies to its location.",
    usable: false,
    droppable: true
  },
  torn_page_1: {
    id: "torn_page_1",
    name: "Torn Page I",
    description: "First digit of the Archive Lock: 'THREE candles burned before the altar.' (Digit 1 = 3)",
    usable: false,
    droppable: true
  },
  torn_page_2: {
    id: "torn_page_2",
    name: "Torn Page II",
    description: "Middle digits of the Archive Lock: 'SEVEN bells tolled, then ONE bell cracked.' (Digits 2-3 = 7, 1)",
    usable: false,
    droppable: true
  },
  torn_page_3: {
    id: "torn_page_3",
    name: "Torn Page III",
    description: "Final digit of the Archive Lock: 'NINE steps lead beneath the choir.' (Digit 4 = 9)",
    usable: false,
    droppable: true
  },
  study_page_1: {
    id: "study_page_1",
    name: "Chained Folio I",
    description: "Sunken Lockbox clue: 'FOUR lanterns swung above TWO cracked desks.' (Digits 1-2 = 4, 2)",
    usable: false,
    droppable: true
  },
  study_page_2: {
    id: "study_page_2",
    name: "Chained Folio II",
    description: "Sunken Lockbox clue: 'EIGHT bells tolled in the flooded nave.' (Digit 3 = 8)",
    usable: false,
    droppable: true
  },
  study_page_3: {
    id: "study_page_3",
    name: "Chained Folio III",
    description: "Sunken Lockbox clue: 'SIX chains bind the sunken study door.' (Digit 4 = 6)",
    usable: false,
    droppable: true
  },
  archive_page_1: {
    id: "archive_page_1",
    name: "Vault Cipher I",
    description: "Vault Stairwell clue: 'SIX shadows crept past ZERO lit lamps.' (Digits 1-2 = 6, 0)",
    usable: false,
    droppable: true
  },
  archive_page_2: {
    id: "archive_page_2",
    name: "Vault Cipher II",
    description: "Vault Stairwell clue: 'FIVE scratches carved beside TWO iron doors.' (Digits 3-4 = 5, 2)",
    usable: false,
    droppable: true
  },
  rune_tablet: {
    id: "rune_tablet",
    name: "Ashen Rune Tablet",
    description: "Inscribed order for the Exit Seal: IGNIS -> UMBRA -> AQUA -> AETHER.",
    usable: false,
    droppable: true
  }
};

/**
 * Manages player items, clues, and consumables.
 */
export class InventorySystem {
  constructor() {
    this.items = new Map();
  }

  addItem(id, qty = 1) {
    if (!ITEM_CATALOG[id] || qty <= 0) return false;
    const current = this.items.get(id) || 0;
    this.items.set(id, current + qty);
    return true;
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

  getAll() {
    const list = [];
    for (const [id, quantity] of this.items.entries()) {
      const def = ITEM_CATALOG[id];
      if (def) {
        list.push({ ...def, quantity });
      }
    }
    return list;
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
  }

  serialize() {
    return Array.from(this.items.entries());
  }

  deserialize(entries) {
    this.items.clear();
    if (!Array.isArray(entries)) return;
    for (const entry of entries) {
      if (Array.isArray(entry) && entry.length === 2 && ITEM_CATALOG[entry[0]]) {
        this.items.set(entry[0], Math.max(1, Number(entry[1]) || 1));
      }
    }
  }
}
