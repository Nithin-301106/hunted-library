(function (global) {
  'use strict';

  const ITEM_DEFS = {
    flashlight: { id: 'flashlight', name: 'Flashlight', icon: '🔦', desc: 'Cuts through the midnight dark. Press LIGHT to toggle.', stackable: false },
    battery: { id: 'battery', name: 'Battery Cell', icon: '🔋', desc: 'Restores +45% flashlight battery when used.', stackable: true },
    bell: { id: 'bell', name: 'Brass Bell', icon: '🔔', desc: 'Throw with LURE to distract the ghost away from you.', stackable: true },
    medkit: { id: 'medkit', name: 'First-Aid Kit', icon: '🩹', desc: 'Restores 1 heart of health.', stackable: true },
    storage_key: { id: 'storage_key', name: 'Storage Room Key', icon: '🗝️', desc: 'Unlocks the Old Book Storage Room.', stackable: false },
    basement_key: { id: 'basement_key', name: 'Basement Iron Key', icon: '🗝️', desc: 'Unlocks the Restricted Wing Basement Hatch.', stackable: false },
    office_key: { id: 'office_key', name: "Librarian's Key", icon: '🔑', desc: "Unlocks the Librarian's Office upstairs.", stackable: false },
    exit_key: { id: 'exit_key', name: 'Emergency Exit Key', icon: '🗝️', desc: 'Master key for the Emergency Exit Mechanism.', stackable: false }
  };

  class InventoryManager {
    constructor() {
      this.reset();
    }

    reset() {
      this.items = {}; // id -> count
      this.books = []; // [{ id, title }]
      this.notes = []; // [{ id, title, text }]
      this.runes = []; // symbol ids discovered
    }

    addItem(id, count) {
      const amt = count || 1;
      const def = ITEM_DEFS[id];
      if (!def) return;
      if (def.stackable) {
        this.items[id] = (this.items[id] || 0) + amt;
      } else {
        this.items[id] = 1;
      }
    }

    hasItem(id) {
      return (this.items[id] || 0) > 0;
    }

    getCount(id) {
      return this.items[id] || 0;
    }

    consumeItem(id, count) {
      const amt = count || 1;
      if (!this.items[id] || this.items[id] < amt) return false;
      this.items[id] -= amt;
      if (this.items[id] <= 0) delete this.items[id];
      return true;
    }

    addBook(bookObj) {
      if (!this.books.some((b) => b.id === bookObj.id)) {
        this.books.push({ id: bookObj.id, title: bookObj.title });
      }
    }

    addNote(noteObj) {
      if (!this.notes.some((n) => n.id === noteObj.id)) {
        this.notes.push({ id: noteObj.id, title: noteObj.title, text: noteObj.text });
      }
    }

    addRune(runeId) {
      if (!this.runes.includes(runeId)) {
        this.runes.push(runeId);
      }
    }

    getAllDisplayItems() {
      const list = [];
      Object.keys(this.items).forEach((id) => {
        const def = ITEM_DEFS[id];
        if (def) {
          list.push(Object.assign({}, def, { count: this.items[id] }));
        }
      });
      this.books.forEach((b) => {
        list.push({
          id: b.id,
          name: b.title,
          icon: '📕',
          desc: 'One of the 5 Ancient Books bound to the library curse.',
          count: 1,
          isBook: true
        });
      });
      return list;
    }

    serialize() {
      return {
        items: Object.assign({}, this.items),
        books: this.books.slice(),
        notes: this.notes.slice(),
        runes: this.runes.slice()
      };
    }

    restore(data) {
      this.reset();
      if (!data) return;
      this.items = Object.assign({}, data.items || {});
      this.books = Array.isArray(data.books) ? data.books.slice() : [];
      this.notes = Array.isArray(data.notes) ? data.notes.slice() : [];
      this.runes = Array.isArray(data.runes) ? data.runes.slice() : [];
    }
  }

  global.HL = global.HL || {};
  global.HL.ITEM_DEFS = ITEM_DEFS;
  global.HL.InventoryManager = InventoryManager;
})(window);
