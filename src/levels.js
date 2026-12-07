(function (global) {
  'use strict';

  const T = 32; // Tile size

  function tc(tx, ty) {
    return { x: tx * T + T / 2, y: ty * T + T / 2 };
  }

  const CHAR_TO_TILE = {
    '.': 0, // Wood floor
    ',': 1, // Carpet
    's': 2, // Stone floor
    'l': 3, // Lab tile
    '#': 4, // Wall
    'B': 5, // Bookshelf
    'H': 6, // Hiding shelf
    'C': 7, // Cupboard (hide beside/inside)
    'D': 8, // Locked door
    'O': 9, // Open door
    'T': 10, // Desk / Table
    '^': 11, // Floor trap
    'X': 12, // Exit / Next Level door
    'S': 13, // Secret bookshelf
    'G': 14  // Timed gate
  };

  function parseGrid(rows) {
    const grid = [];
    const hideSpots = [];
    const traps = [];
    for (let y = 0; y < rows.length; y++) {
      const line = rows[y];
      const row = [];
      for (let x = 0; x < line.length; x++) {
        const ch = line[x];
        const tile = CHAR_TO_TILE[ch] !== undefined ? CHAR_TO_TILE[ch] : 0;
        row.push(tile);
        if (ch === 'H') {
          hideSpots.push({ tx: x, ty: y, x: x * T + T / 2, y: y * T + T / 2, kind: 'Bookshelf Alcove' });
        } else if (ch === 'C') {
          hideSpots.push({ tx: x, ty: y, x: x * T + T / 2, y: y * T + T / 2, kind: 'Supply Cupboard' });
        } else if (ch === '^') {
          traps.push({ tx: x, ty: y, x: x * T + T / 2, y: y * T + T / 2 });
        }
      }
      grid.push(row);
    }
    return { grid, width: rows[0].length, height: rows.length, hideSpots, traps };
  }

  // ==========================================================
  // LEVEL 1: THE ENTRANCE (Main Library Hall & Reception)
  // ==========================================================
  const L1_MAP = [
    '########################',
    '#,,,,..B..H....B..#....#',
    '#,,,,.............#....#',
    '#,,,,..T..........#..T.#',
    '#,,,,.....B.H.B...D....#',
    '#....#............#....#',
    '###..#..B......B..#..###',
    '#.......B......B.......#',
    '#..H..............H....X',
    '#.......B......B.......#',
    '#....B............B....#',
    '#..T....,,,,,,,,....C..#',
    '#.......,,,,,,,,.......#',
    '#..C....,,,,,,,,..B.H..#',
    '#.......,,,,,,,,.......#',
    '########################'
  ];

  // ==========================================================
  // LEVEL 2: THE FORBIDDEN SECTION (Storage & Restricted)
  // ==========================================================
  const L2_ROWS = [
    '##########################',
    '#..C..B....B..#..B...H...#',
    '#.............#..........#',
    '#..T..B.H..B..S..B...T...#',
    '#.............#..........#',
    '####D#####################',
    '#.......B.........B......#',
    '#..H....B...T.....B..C...#',
    '#........................#',
    '#..B..B......B..B.....#..#',
    '#............H........#..#',
    '#..T......s..s..s.....D..#',
    '#.........s.....s.....#..#',
    '#..C..B...s.....s..B..#..#',
    '#.........s..H..s.....#..X',
    '##########################'
  ];

  // ==========================================================
  // LEVEL 3: THE UNDERGROUND NIGHTMARE (Basement, Archives & Lab)
  // ==========================================================
  const L3_ROWS = [
    '############################',
    '#sssss..#sssssssss#llllllll#',
    '#sT..s..#s.B.H.B.s#l..T...l#',
    '#s...s..Gs.......sDl......l#',
    '#s.C.s..#s...^...s#l.B..C.l#',
    '#sssss..#ss.....ss#lllDllll#',
    '#....^.....s...s...........#',
    '#..B.H.B...s.T.s....B..H.B.#',
    '#..........s...s...........#',
    '#..C.....^.......^......C..#',
    '#sssss..B..s...s..B...sssss#',
    '#s...s.....s...s......s...s#',
    '#s.H.sssssss...ssssss.s.T.s#',
    '#s.....^..........^...s...s#',
    '#sssss....s..H..s.....ssssX#',
    '############################'
  ];

  // ==========================================================
  // LEVEL 4: THE FINAL ESCAPE (Librarian's Office & Escape Corridor)
  // ==========================================================
  const L4_ROWS = [
    '############################',
    '#,,,,...#llllllll#.........#',
    '#,,T,...Sl......l#..B.H.B..#',
    '#,,,,...#l..T...lD.........#',
    '#,,C,...#l.H....l#.........#',
    '#,,,,D############..C...T..#',
    '#.................###..###.#',
    '#..B..H..B....B............#',
    '#.............B.....B..H.B.#',
    '#..T......B.........B......#',
    '#.........B...T............#',
    '#..C..B..........B..C......#',
    '#.....B...H......B.....#####',
    '#......................D...X',
    '#..H..............H....#####',
    '############################'
  ];

  function buildLevels() {
    const g1 = parseGrid(L1_MAP);
    const g2 = parseGrid(L2_ROWS);
    const g3 = parseGrid(L3_ROWS);
    const g4 = parseGrid(L4_ROWS);

    return {
      1: {
        id: 1,
        name: 'LEVEL 1 — THE ENTRANCE',
        subtitle: 'Main Library Hall & Reception',
        difficulty: 'Easy - Medium',
        ambientDarkness: 0.78,
        batteryDrainMult: 0.85,
        grid: g1.grid,
        width: g1.width,
        height: g1.height,
        hideSpots: g1.hideSpots,
        traps: g1.traps,
        spawn: tc(11, 13),
        exitTile: { tx: 23, ty: 8 },
        exitRequires: { item: 'storage_key', booksMin: 1 },
        objectiveDefault: 'Find the Flashlight, solve the Reception Safe, grab Book #1, and unlock the East Storage Door.',
        introNote: {
          title: 'Midnight at Blackwood Library',
          text: "The heavy oak entrance slammed shut behind you.\nYour friend Maya came here hours ago and vanished.\n\nFind a flashlight near the Reception Desk, search for clues, collect the Ancient Book, and stay hidden when the ghost draws near."
        },
        interactables: [
          { id: 'l1_flashlight', kind: 'item', itemId: 'flashlight', name: 'Flashlight', icon: '🔦', tx: 3, ty: 12, spriteIdx: 0 },
          { id: 'l1_note_maya', kind: 'note', title: "Maya's Dropped Notebook", tx: 9, ty: 13, spriteIdx: 4,
            text: "Maya's handwriting is frantic:\n'Someone locked the doors! The ghost stalks the main hall.\nI found the Reception Safe code clues in this room:\n- The stopped Reception Clock\n- The 7 Altar Candles\n- The 2 Stone Lions by the desk\nMeet me in the Old Book Storage Room!'" },
          { id: 'l1_clue_clock', kind: 'note', title: 'Stopped Wall Clock', tx: 4, ty: 3, spriteIdx: 4,
            text: 'A grand brass clock frozen in place.\nBoth hands point sharply to 4.\n(First digit: 4)' },
          { id: 'l1_clue_altar', kind: 'note', title: 'Reading Table Candles', tx: 20, ty: 2, spriteIdx: 4,
            text: 'Seven cold wax candles sit arranged in a circle.\nA carved note reads: "7 flames, 2 lions keep watch."' },
          { id: 'l1_safe', kind: 'puzzle', puzzleId: 'p1_reception_safe', name: 'Reception Safe', tx: 19, ty: 13, spriteIdx: 6,
            rewards: [
              { kind: 'item', itemId: 'storage_key' },
              { kind: 'item', itemId: 'battery' },
              { kind: 'item', itemId: 'bell' }
            ] },
          { id: 'l1_book_1', kind: 'book', bookId: 'book_1', bookTitle: 'I: Tome of Shadows', tx: 21, ty: 2, spriteIdx: 2 },
          { id: 'l1_battery_1', kind: 'item', itemId: 'battery', name: 'Battery Cell', icon: '🔋', tx: 2, ty: 3, spriteIdx: 1 },
          { id: 'l1_door_office', kind: 'door', tx: 18, ty: 4, name: 'Reception Annex Door', freeOpen: true }
        ],
        ghosts: [
          {
            id: 'g1',
            x: tc(12, 7).x,
            y: tc(12, 7).y,
            patrolSpeed: 46,
            chaseSpeed: 84,
            visionRange: 145,
            hearingRange: 165,
            canAmbush: false,
            waypoints: [tc(5, 2), tc(15, 2), tc(15, 8), tc(6, 8), tc(6, 13), tc(17, 13)]
          }
        ]
      },

      2: {
        id: 2,
        name: 'LEVEL 2 — THE FORBIDDEN SECTION',
        subtitle: 'Old Book Storage & Restricted Wing',
        difficulty: 'Medium',
        ambientDarkness: 0.85,
        batteryDrainMult: 1.15,
        grid: g2.grid,
        width: g2.width,
        height: g2.height,
        hideSpots: g2.hideSpots,
        traps: g2.traps,
        spawn: tc(2, 2),
        exitTile: { tx: 25, ty: 14 },
        exitRequires: { item: 'basement_key', booksMin: 3 },
        objectiveDefault: 'Find Books #2 & #3, solve the Locker (3108), open the Secret Bookshelf, and unlock the Basement.',
        introNote: {
          title: 'The Forbidden Wing',
          text: 'The Old Book Storage smells of mildew and ozone.\nThe ghost here moves faster. Watch your flashlight battery and open the secret bookshelf to reach the Restricted Wing!'
        },
        interactables: [
          { id: 'l2_note_1', kind: 'note', title: 'Storage Shelf Ledger', tx: 5, ty: 2, spriteIdx: 4,
            text: 'Locker Password Clue (Part 1):\n"Locked away in Shelf 3, Row 1.\nFirst two digits of the locker: 31."' },
          { id: 'l2_note_2', kind: 'note', title: 'Restricted Incident Memo', tx: 12, ty: 8, spriteIdx: 4,
            text: 'Locker Password Clue (Part 2):\n"The August 8th incident sealed the restricted lockers.\nLast two digits: 08."' },
          { id: 'l2_door_mid', kind: 'door', tx: 4, ty: 5, name: 'Storage Wing Door', freeOpen: true },
          { id: 'l2_locker', kind: 'puzzle', puzzleId: 'p2_locker_code', name: '4-Digit Locker', tx: 3, ty: 12, spriteIdx: 6,
            rewards: [
              { kind: 'book', bookId: 'book_2', bookTitle: 'II: Codex of Whispers' },
              { kind: 'item', itemId: 'battery' },
              { kind: 'item', itemId: 'bell' }
            ] },
          { id: 'l2_note_seq', kind: 'note', title: 'Torn Bookmark', tx: 10, ty: 4, spriteIdx: 4,
            text: 'Carved beside the Forbidden Bookshelf:\n"Only the passing of night opens the hidden path:\n1. Dawn\n2. Dusk\n3. Eclipse\n4. Void"' },
          { id: 'l2_seq_puzzle', kind: 'puzzle', puzzleId: 'p3_book_sequence', name: 'Bookshelf Mechanism', tx: 13, ty: 3, spriteIdx: 6,
            opensTiles: [{ tx: 14, ty: 3 }] },
          { id: 'l2_rune_1', kind: 'rune', runeId: 'Eye', name: 'Etched Rune: 👁️ Eye', tx: 19, ty: 2, spriteIdx: 7 },
          { id: 'l2_rune_2', kind: 'rune', runeId: 'Flame', name: 'Etched Rune: 🔥 Flame', tx: 24, ty: 7, spriteIdx: 7 },
          { id: 'l2_rune_3', kind: 'rune', runeId: 'Crown', name: 'Etched Rune: 👑 Crown', tx: 11, ty: 13, spriteIdx: 7 },
          { id: 'l2_book_3', kind: 'book', bookId: 'book_3', bookTitle: 'III: Grimoire of Ash', tx: 22, ty: 3, spriteIdx: 2 },
          { id: 'l2_bat_1', kind: 'item', itemId: 'battery', name: 'Battery Cell', icon: '🔋', tx: 17, ty: 7, spriteIdx: 1 },
          { id: 'l2_med_1', kind: 'item', itemId: 'medkit', name: 'First-Aid Kit', icon: '🩹', tx: 7, ty: 13, spriteIdx: 5 },
          { id: 'l2_door_base', kind: 'door', tx: 22, ty: 11, name: 'Basement Vestibule Door', freeOpen: true },
          { id: 'l2_basement_seal', kind: 'puzzle', puzzleId: 'p4_basement_symbols', name: 'Basement Symbol Seal', tx: 23, ty: 12, spriteIdx: 7,
            rewards: [
              { kind: 'item', itemId: 'basement_key' },
              { kind: 'item', itemId: 'battery' }
            ] }
        ],
        ghosts: [
          {
            id: 'g2',
            x: tc(15, 8).x,
            y: tc(15, 8).y,
            patrolSpeed: 58,
            chaseSpeed: 102,
            visionRange: 170,
            hearingRange: 195,
            canAmbush: false,
            waypoints: [tc(2, 7), tc(12, 7), tc(21, 7), tc(21, 9), tc(16, 13), tc(6, 13)]
          }
        ]
      },

      3: {
        id: 3,
        name: 'LEVEL 3 — THE UNDERGROUND NIGHTMARE',
        subtitle: 'Basement, Archives & Secret Laboratory',
        difficulty: 'Hard',
        ambientDarkness: 0.91,
        batteryDrainMult: 1.35,
        grid: g3.grid,
        width: g3.width,
        height: g3.height,
        hideSpots: g3.hideSpots,
        traps: g3.traps,
        spawn: tc(2, 13),
        exitTile: { tx: 26, ty: 14 },
        exitRequires: { item: 'office_key', booksMin: 4 },
        objectiveDefault: 'Flip switches II->III->I, use the Timed Door to reach the Lab, recover Book #4 & Librarian Key.',
        introNote: {
          title: 'The Underground Archives',
          text: 'Cold damp stone stretches into pitch darkness.\nBeware floor traps (red spikes) that hurt and make loud noise!\nMultiple spirits patrol down here—and they can ambush from the shadows.'
        },
        interactables: [
          { id: 'l3_note_origin', kind: 'note', title: "Archivist's History", tx: 4, ty: 11, spriteIdx: 4,
            text: "ARCHIVES RECORD 1894:\nHead Librarian Corvus bound five ancient books in this secret laboratory to achieve immortality.\nWhen the ritual backfired, his vengeful spirit fused with the library.\n\nConduit Switch Order: II -> III -> I" },
          { id: 'l3_note_maya', kind: 'note', title: "Maya's Student ID & Clue", tx: 14, ty: 7, spriteIdx: 4,
            text: "You found Maya's cracked ID card!\nA message scratched on the back:\n'I escaped up to the Librarian's Office! Watch the Timed Gate in the north—pull the lever and sprint East!'" },
          { id: 'l3_timed_lever', kind: 'timed_lever', name: 'Timed Gate Lever (15s)', tx: 5, ty: 2, spriteIdx: 6,
            targetTile: { tx: 8, ty: 3 }, duration: 15 },
          { id: 'l3_sw_1', kind: 'switch', switchId: 'sw_1', label: 'Switch I', tx: 3, ty: 3, spriteIdx: 6 },
          { id: 'l3_sw_2', kind: 'switch', switchId: 'sw_2', label: 'Switch II', tx: 12, ty: 12, spriteIdx: 6 },
          { id: 'l3_sw_3', kind: 'switch', switchId: 'sw_3', label: 'Switch III', tx: 24, ty: 11, spriteIdx: 6 },
          { id: 'l3_lab_door_w', kind: 'door', tx: 18, ty: 3, name: 'Archive-Lab Door', requiresSwitchPuzzle: true },
          { id: 'l3_lab_door_s', kind: 'door', tx: 21, ty: 5, name: 'South Lab Hatch', requiresSwitchPuzzle: true },
          { id: 'l3_rune_1', kind: 'rune', runeId: 'Serpent', name: 'Lab Rune: 🐍 Serpent', tx: 11, ty: 4, spriteIdx: 7 },
          { id: 'l3_rune_2', kind: 'rune', runeId: 'Moon', name: 'Lab Rune: 🌙 Moon', tx: 23, ty: 7, spriteIdx: 7 },
          { id: 'l3_rune_3', kind: 'rune', runeId: 'Key', name: 'Lab Rune: 🗝️ Key', tx: 20, ty: 2, spriteIdx: 7 },
          { id: 'l3_lab_seal', kind: 'puzzle', puzzleId: 'p6_lab_seal', name: 'Laboratory Vault Seal', tx: 24, ty: 2, spriteIdx: 7,
            rewards: [
              { kind: 'book', bookId: 'book_4', bookTitle: 'IV: Chronicle of the Hollow' },
              { kind: 'item', itemId: 'office_key' },
              { kind: 'item', itemId: 'bell' }
            ] },
          { id: 'l3_bat_1', kind: 'item', itemId: 'battery', name: 'Battery Cell', icon: '🔋', tx: 10, ty: 13, spriteIdx: 1 },
          { id: 'l3_bat_2', kind: 'item', itemId: 'battery', name: 'Battery Cell', icon: '🔋', tx: 25, ty: 4, spriteIdx: 1 },
          { id: 'l3_med_1', kind: 'item', itemId: 'medkit', name: 'First-Aid Kit', icon: '🩹', tx: 16, ty: 2, spriteIdx: 5 }
        ],
        ghosts: [
          {
            id: 'g3_main',
            x: tc(14, 9).x,
            y: tc(14, 9).y,
            patrolSpeed: 64,
            chaseSpeed: 112,
            visionRange: 185,
            hearingRange: 215,
            canAmbush: true,
            ambushCooldown: 17,
            ambushPoints: [tc(6, 7), tc(15, 5), tc(21, 8), tc(17, 13)],
            waypoints: [tc(5, 7), tc(15, 7), tc(22, 7), tc(22, 13), tc(13, 13), tc(6, 12)]
          },
          {
            id: 'g3_archive',
            x: tc(13, 2).x,
            y: tc(13, 2).y,
            patrolSpeed: 54,
            chaseSpeed: 98,
            visionRange: 155,
            hearingRange: 175,
            canAmbush: false,
            waypoints: [tc(10, 2), tc(16, 2), tc(16, 5), tc(10, 5)]
          }
        ]
      },

      4: {
        id: 4,
        name: "LEVEL 4 — THE FINAL ESCAPE",
        subtitle: "Librarian's Office & Emergency Exit",
        difficulty: 'Very Hard',
        ambientDarkness: 0.93,
        batteryDrainMult: 1.4,
        grid: g4.grid,
        width: g4.width,
        height: g4.height,
        hideSpots: g4.hideSpots,
        traps: g4.traps,
        spawn: tc(2, 13),
        exitTile: { tx: 27, ty: 13 },
        exitRequires: { item: 'exit_key', booksMin: 5, puzzleSolved: 'p8_exit_mechanism' },
        objectiveDefault: "Read the Librarian's Diary, unlock the Secret Escape Room, place all 5 Books, and escape!",
        introNote: {
          title: 'The Final Floor',
          text: "You've reached the Librarian's Office.\nThe spirit is furious—its final hunt begins now.\nRead the Librarian's Secret Diary, recover the 5th Ancient Book, activate the Emergency Exit Mechanism, and run for your life!"
        },
        interactables: [
          { id: 'l4_diary', kind: 'note', title: "Librarian's Secret Diary", tx: 3, ty: 3, spriteIdx: 4,
            text: "CORVUS'S DIARY — FINAL ENTRY:\n'Maya discovered the truth and hid near the courtyard gate!\nOnly the 5th Book & Emergency Key inside the Secret Escape Room can break the lock.\n\nCombination to my Secret Escape Room:\n5 books bound,\n9 nights of silence,\n3 iron locks,\n1 soul remaining.\n(Code: 5931)'" },
          { id: 'l4_door_office', kind: 'door', tx: 5, ty: 5, name: "Librarian's Office Door", freeOpen: true },
          { id: 'l4_diary_lock', kind: 'puzzle', puzzleId: 'p7_diary_cipher', name: 'Secret Portrait Lock', tx: 7, ty: 2, spriteIdx: 6,
            opensTiles: [{ tx: 8, ty: 2 }],
            rewards: [
              { kind: 'book', bookId: 'book_5', bookTitle: 'V: Liber Umbrae' },
              { kind: 'item', itemId: 'exit_key' },
              { kind: 'item', itemId: 'bell' }
            ] },
          { id: 'l4_exit_panel', kind: 'puzzle', puzzleId: 'p8_exit_mechanism', name: 'Emergency Exit Mechanism', tx: 13, ty: 2, spriteIdx: 7,
            opensTiles: [{ tx: 17, ty: 3 }, { tx: 23, ty: 13 }] },
          { id: 'l4_bat_1', kind: 'item', itemId: 'battery', name: 'Battery Cell', icon: '🔋', tx: 21, ty: 4, spriteIdx: 1 },
          { id: 'l4_bat_2', kind: 'item', itemId: 'battery', name: 'Battery Cell', icon: '🔋', tx: 11, ty: 10, spriteIdx: 1 },
          { id: 'l4_bell_1', kind: 'item', itemId: 'bell', name: 'Brass Bell', icon: '🔔', tx: 4, ty: 10, spriteIdx: 5 },
          { id: 'l4_med_1', kind: 'item', itemId: 'medkit', name: 'First-Aid Kit', icon: '🩹', tx: 23, ty: 10, spriteIdx: 5 }
        ],
        ghosts: [
          {
            id: 'g4_apex',
            x: tc(18, 9).x,
            y: tc(18, 9).y,
            patrolSpeed: 74,
            chaseSpeed: 124,
            visionRange: 210,
            hearingRange: 245,
            canAmbush: true,
            ambushCooldown: 13,
            ambushPoints: [tc(5, 7), tc(12, 8), tc(21, 7), tc(19, 13)],
            waypoints: [tc(4, 7), tc(15, 7), tc(24, 7), tc(24, 11), tc(14, 13), tc(4, 13)]
          },
          {
            id: 'g4_wraith',
            x: tc(11, 13).x,
            y: tc(11, 13).y,
            patrolSpeed: 62,
            chaseSpeed: 108,
            visionRange: 170,
            hearingRange: 195,
            canAmbush: false,
            waypoints: [tc(3, 8), tc(10, 12), tc(18, 12), tc(20, 6)]
          }
        ]
      }
    };
  }

  global.HL = global.HL || {};
  global.HL.buildLevels = buildLevels;
})(window);
