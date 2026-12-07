import { DEFAULT_TILE_SIZE, TILE_REGISTRY, TileMap } from "./engine/TileMap.js";
import { TOTAL_ANCIENT_BOOKS, TOTAL_KEYS } from "./inventory.js";

export const TILE_SIZE = DEFAULT_TILE_SIZE;
export { TILE_REGISTRY, TileMap };

const FLOOR_DEFS = [
  {
    id: 0,
    name: "1. The Silent Witness",
    objective: "Find the 3 Torn Pages and unlock the Archive Stairwell",
    exitCondition: "Recover all 3 Torn Pages and solve the Archive Brass Cipher.",
    progressionRequirements: {
      requireClues: true,
      requiredStationIds: []
    },
    transitionText: "Descended beneath the Reading Room into Chapter 2: The Forbidden Archives.",
    map: [
      "########################",
      "#L..C.O.BU....UB.O.C..L#",
      "#.BBBBB.B.BSBB.B.BBBBB.#",
      "#...H...C...T..C...H...#",
      "#.BBdBBBBB.CC.BBBBBdBB.#",
      "#...C.X....CC....X.C...#",
      "#..B.SB.BB.CC.BB.BB.B..#",
      "#L.C....H..CC..H....C.D#",
      "#..B.BB.BB.CC.BB.BB.B..#",
      "#...C.T....CC....T.C...#",
      "#.BBdBBBBB.CC.BBBBB.BB.#",
      "#...H...C...K..C...H...#",
      "#.BBBBB.B.BBBB.B.BBBBB.#",
      "#L..C.X.CU.O...C.X.C..L#",
      "########################"
    ],
    playerSpawn: { col: 2, row: 7 },
    ghostSpawn: { col: 18, row: 3 },
    ghostWaypoints: [
      { col: 11, row: 3 },
      { col: 18, row: 3 },
      { col: 18, row: 11 },
      { col: 11, row: 11 },
      { col: 5, row: 11 },
      { col: 5, row: 3 }
    ],
    ghostSpeed: { patrol: 76, chase: 132 },
    enemies: [
      {
        type: "librarian",
        spawn: { col: 18, row: 3 },
        waypoints: [
          { col: 11, row: 3 },
          { col: 18, row: 3 },
          { col: 18, row: 11 },
          { col: 11, row: 11 },
          { col: 5, row: 11 },
          { col: 5, row: 3 }
        ]
      }
    ],
    door: { col: 22, row: 7, label: "Archive Door" },
    clueIds: ["torn_page_1", "torn_page_2", "torn_page_3"],
    lockedDoors: [
      { col: 4, row: 4, keyId: "archive_key", label: "Brass-Latched Study Door" }
    ],
    puzzle: {
      id: "floor1_cipher",
      type: "cipher",
      title: "Archive Brass Cipher",
      description: "Enter the 4-digit code whispered across the Torn Pages.",
      solution: [3, 7, 1, 9],
      hints: [
        "Inspect Torn Pages I, II, and III in your Satchel—each line names one or two digits in sequence.",
        "THREE candles (3), SEVEN bells & ONE cracked (7, 1), NINE steps (9) -> 3 - 7 - 1 - 9."
      ]
    },
    puzzleStations: [
      {
        id: "floor1_books",
        col: 14,
        row: 7,
        type: "book_sequence",
        title: "Crimson Spine Index",
        description: "Shelve these four bound volumes from earliest to latest publication year.",
        books: [
          { id: "b1879", title: "Curfew Ledger", subtitle: "Published 1879" },
          { id: "b1812", title: "Ashes of the Choir", subtitle: "Published 1812" },
          { id: "b1894", title: "Midnight Exit Seal", subtitle: "Published 1894" },
          { id: "b1844", title: "Bell-Tower Hymns", subtitle: "Published 1844" }
        ],
        solution: ["b1812", "b1844", "b1879", "b1894"],
        hints: [
          "Compare the four-digit years printed beneath each book title.",
          "Chronological order: Ashes (1812) -> Bell-Tower (1844) -> Curfew (1879) -> Midnight (1894)."
        ],
        reward: { itemId: "lavender_salts", itemName: "Lavender Salts", sanity: 15 },
        successText: "The index drawer slides open, revealing calming Lavender Salts!"
      }
    ],
    items: [
      { id: "torn_page_1", col: 3, row: 1, name: "Torn Page I" },
      { id: "torn_page_2", col: 12, row: 5, name: "Torn Page II" },
      { id: "torn_page_3", col: 20, row: 13, name: "Torn Page III" },
      { id: "archive_key", col: 18, row: 9, name: "Brass Sanctum Key" },
      { id: "book_librarian", col: 4, row: 5, name: "Ledger of Silent Choirs" },
      { id: "brass_bell", col: 7, row: 3, name: "Library Brass Bell" },
      { id: "battery_cell", col: 2, row: 13, name: "Battery Cell" },
      { id: "battery_cell", col: 11, row: 9, name: "Battery Cell" },
      { id: "battery_cell", col: 21, row: 1, name: "Battery Cell" }
    ],
    notes: [
      {
        id: "note_intro",
        col: 5,
        row: 7,
        title: "Night Watchman's Memo",
        body:
          "If you are trapped after the curfew chime, do not sprint down the main aisle.\n\n" +
          "The Pale Librarian hunts by light and footstep. Slip into the shadowed alcoves (marked with blue curtains) when you hear your own heartbeat rise."
      }
    ]
  },
  {
    id: 1,
    name: "2. The Forbidden Archives",
    objective: "Power Conduit Switches, find 3 Study Pages, and unseal the Catacombs",
    exitCondition: "Power Floodgate Conduit Switches and collect all 3 Folios.",
    progressionRequirements: {
      requireClues: true,
      requiredStationIds: ["floor2_switches"]
    },
    transitionText: "Descended the flooded stairwell into Chapter 3: Below the Dead.",
    map: [
      "########################",
      "#L..C.U.BB....BB.O..C.L#",
      "#.BBB.B.B..SS..B.B.BBB.#",
      "#...H.C.T......T.C.H...#",
      "#.BdBB.BBdBBBBdBB.BBdB.#",
      "#...C..X...CC...X..C...#",
      "#..BBB.BBB.CC.BBB.BBB..#",
      "#L.H...C...CC...C...H.D#",
      "#..BBB.BBB.CC.BBB.BBB..#",
      "#...C..T...CC...X..C...#",
      "#.BdBB.BBdBBBBdBB.BBdB.#",
      "#...H.C...K..H...C.H...#",
      "#.BBB.B.B.BBBB.B.B.BBB.#",
      "#L..C.O.BU....UB.C..L..#",
      "########################"
    ],
    playerSpawn: { col: 2, row: 7 },
    ghostSpawn: { col: 18, row: 3 },
    ghostWaypoints: [
      { col: 11, row: 3 },
      { col: 18, row: 3 },
      { col: 18, row: 11 },
      { col: 11, row: 11 },
      { col: 5, row: 11 },
      { col: 5, row: 3 }
    ],
    ghostSpeed: { patrol: 78, chase: 136 },
    enemies: [
      {
        type: "librarian",
        spawn: { col: 18, row: 3 },
        waypoints: [
          { col: 11, row: 3 },
          { col: 18, row: 3 },
          { col: 18, row: 11 },
          { col: 11, row: 11 },
          { col: 5, row: 11 },
          { col: 5, row: 3 }
        ]
      },
      {
        type: "crawler",
        spawn: { col: 15, row: 9 },
        waypoints: [
          { col: 15, row: 9 },
          { col: 11, row: 9 },
          { col: 11, row: 5 },
          { col: 15, row: 5 }
        ]
      }
    ],
    door: { col: 22, row: 7, label: "Catacomb Descent Gate" },
    clueIds: ["study_page_1", "study_page_2", "study_page_3"],
    lockedDoors: [
      { col: 20, row: 4, keyId: "study_key", label: "Rusted Archive Door" }
    ],
    puzzle: {
      id: "floor2_cipher",
      type: "cipher",
      title: "Forbidden Archive Cipher",
      description: "Enter the 4-digit code compiled across the three Study Pages.",
      solution: [4, 2, 8, 6],
      hints: [
        "Inspect Chained Folios I, II, and III in your Satchel for the digits.",
        "FOUR lanterns & TWO desks (4, 2), EIGHT bells (8), SIX chains (6) -> 4 - 2 - 8 - 6."
      ]
    },
    puzzleStations: [
      {
        id: "floor2_locker",
        col: 16,
        row: 1,
        type: "cipher",
        title: "Flooded Locker Combination",
        description: "Padlock riddle: 'A PAIR of eyes, fingers of ONE hand, legs of a SPIDER, corners of an HOURGLASS frame.'",
        submitLabel: "Unlock Locker",
        solution: [2, 5, 8, 4],
        hints: [
          "Count each image numerically: a pair (2), fingers on one hand (5), spider legs (8), frame corners (4).",
          "Dial the locker code: 2 - 5 - 8 - 4."
        ],
        reward: { itemId: "lavender_salts", itemName: "Lavender Salts", battery: 20 },
        successText: "The rusted locker clicks open, revealing supplies!"
      },
      {
        id: "floor2_switches",
        col: 10,
        row: 7,
        type: "switches",
        title: "Floodgate Conduit Switches",
        description: "Flip the brass levers to power all four relays simultaneously.",
        initialState: [false, false, false, false],
        targetState: [true, true, true, true],
        wiring: [
          [0, 1],
          [1, 2],
          [2, 3],
          [0, 3]
        ],
        hints: [
          "Each lever flips two relays at once. Pick two non-overlapping levers covering Relays 1-4.",
          "Pull Lever 1 (Relays 1 & 2) and Lever 3 (Relays 3 & 4)."
        ],
        reward: { itemId: "battery_cell", itemName: "Battery Cell", sanity: 10 },
        successText: "Surge relays stabilized — a fresh Battery Cell drops from the housing!"
      }
    ],
    items: [
      { id: "study_page_1", col: 3, row: 1, name: "Study Page I" },
      { id: "study_page_2", col: 11, row: 1, name: "Study Page II" },
      { id: "study_page_3", col: 21, row: 5, name: "Study Page III" },
      { id: "study_key", col: 6, row: 9, name: "Flooded Study Key" },
      { id: "book_crawler", col: 20, row: 9, name: "Sub-Stacks Bestiary" },
      { id: "brass_bell", col: 17, row: 11, name: "Library Brass Bell" },
      { id: "battery_cell", col: 2, row: 13, name: "Battery Cell" },
      { id: "battery_cell", col: 12, row: 5, name: "Battery Cell" },
      { id: "battery_cell", col: 20, row: 1, name: "Battery Cell" }
    ],
    notes: [
      {
        id: "note_study",
        col: 5,
        row: 7,
        title: "Assistant's Warning",
        body:
          "Something low skitters along the reading carpets. Its eyes are weak, yet it hears every dropped bell and hasty step from across the wing.\n\n" +
          "Move softly and watch its sudden lunges."
      }
    ]
  },
  {
    id: 2,
    name: "3. Below the Dead",
    objective: "Attune Nocturnal UV Mural, recover 2 Crypt Folios, and unseal the Sanctum",
    exitCondition: "Attune the Nocturnal UV Mural and recover both Crypt Folios.",
    progressionRequirements: {
      requireClues: true,
      requiredStationIds: ["floor3_symbols"]
    },
    transitionText: "Crossed the Ossuary threshold into Chapter 4: The Last Page.",
    map: [
      "########################",
      "#L..C..O..B....B..U..C.#",
      "#.BBBB.BB.B..B.BB.BBBB.#",
      "#...H..C...H....C..H...#",
      "#.BB.BBdBB.SS.BBdBB.BB.#",
      "#..C...X...CC...T...C..#",
      "#.BBB.BBB..BB..BBB.BBB.#",
      "#L.H..C....CC....C..H.D#",
      "#.BBB.BBB..BB..BBB.BBB.#",
      "#..C...T...CC...X...C..#",
      "#.BB.BBdBB.BB.BBdBB.BB.#",
      "#...H..C...K....C..H...#",
      "#.BBBB.BB.B..B.BB.BBBB.#",
      "#L..C..U..B....B..O..C.#",
      "########################"
    ],
    playerSpawn: { col: 2, row: 7 },
    ghostSpawn: { col: 19, row: 3 },
    ghostWaypoints: [
      { col: 13, row: 3 },
      { col: 19, row: 3 },
      { col: 19, row: 7 },
      { col: 13, row: 7 }
    ],
    ghostSpeed: { patrol: 84, chase: 132 },
    enemies: [
      {
        type: "crawler",
        spawn: { col: 13, row: 11 },
        waypoints: [
          { col: 18, row: 11 },
          { col: 18, row: 5 },
          { col: 13, row: 5 },
          { col: 13, row: 11 },
          { col: 6, row: 11 },
          { col: 6, row: 5 }
        ]
      },
      {
        type: "student",
        spawn: { col: 19, row: 3 },
        waypoints: [
          { col: 13, row: 3 },
          { col: 13, row: 7 },
          { col: 19, row: 7 },
          { col: 19, row: 3 },
          { col: 6, row: 3 },
          { col: 6, row: 7 }
        ]
      }
    ],
    door: { col: 22, row: 7, label: "Ossuary Sanctum Gate" },
    clueIds: ["archive_page_1", "archive_page_2"],
    lockedDoors: [
      { col: 16, row: 10, keyId: "forbidden_key", label: "Ossuary Iron Door" }
    ],
    puzzle: {
      id: "floor3_cipher",
      type: "cipher",
      title: "Ossuary Index Lock",
      description: "Combine both Crypt Archive Folios to unlock the Sanctum Gate.",
      solution: [6, 0, 5, 2],
      hints: [
        "Inspect Vault Ciphers I and II in your Satchel.",
        "SIX shadows past ZERO lamps (6, 0), FIVE scratches & TWO iron doors (5, 2) -> 6 - 0 - 5 - 2."
      ]
    },
    puzzleStations: [
      {
        id: "floor3_symbols",
        col: 9,
        row: 5,
        type: "hidden_symbols",
        title: "Nocturnal UV Mural",
        description: "Wipe the dust from every plate, then attune only the three nocturnal sigils: Waning Horn, Threefold Pyramid, and Fractured Diamond.",
        tiles: [
          { id: "sym_sun", glyph: "☉", label: "Daystar" },
          { id: "sym_moon", glyph: "☽", label: "Crescent" },
          { id: "sym_ankh", glyph: "☥", label: "Gilded Key" },
          { id: "sym_triad", glyph: "△", label: "Triad" },
          { id: "sym_star", glyph: "✧", label: "Choir Star" },
          { id: "sym_seal", glyph: "◈", label: "Broken Seal" }
        ],
        solution: ["sym_moon", "sym_triad", "sym_seal"],
        hints: [
          "Tap each dusty plate once to reveal the UV symbol underneath, then match the three riddle shapes.",
          "Waning Horn = Crescent (☽), Threefold Pyramid = Triad (△), Fractured Diamond = Broken Seal (◈)."
        ],
        reward: { itemId: "lavender_salts", itemName: "Lavender Salts", sanity: 20 },
        successText: "Ancient wards hum softly, restoring clarity and revealing Lavender Salts!"
      },
      {
        id: "floor3_diary",
        col: 10,
        row: 11,
        type: "diary_decode",
        title: "Encrypted Diary Decoding",
        description: "Decode the Scholar's locked diary clasp by reversing a Caesar +3 letter shift.",
        cipherRule: "Shift each letter 3 steps BACK (D -> A, E -> B, ...)",
        cipherText: "X P E U D",
        solution: "UMBRA",
        hints: [
          "Count 3 letters backward for each symbol: X(-3)=U, P(-3)=M, E(-3)=B...",
          "The decoded Latin word for shadow is U - M - B - R - A (UMBRA)."
        ],
        reward: { itemId: "battery_cell", itemName: "Battery Cell", sanity: 12 },
        successText: "The diary clasp unlocks — stowed inside is a fresh Battery Cell!"
      }
    ],
    items: [
      { id: "archive_page_1", col: 12, row: 1, name: "Forbidden Folio I" },
      { id: "archive_page_2", col: 12, row: 13, name: "Forbidden Folio II" },
      { id: "forbidden_key", col: 8, row: 9, name: "Forbidden Ward Key" },
      { id: "book_student", col: 17, row: 11, name: "Forgotten Scholar Diary" },
      { id: "brass_bell", col: 14, row: 9, name: "Library Brass Bell" },
      { id: "battery_cell", col: 3, row: 13, name: "Battery Cell" },
      { id: "battery_cell", col: 11, row: 7, name: "Battery Cell" },
      { id: "battery_cell", col: 21, row: 1, name: "Battery Cell" }
    ],
    notes: [
      {
        id: "note_forbidden",
        col: 5,
        row: 7,
        title: "Scholar's Torn Margin",
        body:
          "The Forgotten Student drifts silently through the gloom. Direct flashlight beams force him to recoil, yet in darkness he closes distance between breaths."
      }
    ]
  },
  {
    id: 3,
    name: "4. The Last Page",
    objective: "Restore Keeper's Ward Circuit, find Ashen Rune Tablet, and escape",
    exitCondition: "Power the Keeper's Ward Circuit, recover Ashen Rune Tablet, and break the Final Seal.",
    progressionRequirements: {
      requireClues: true,
      requiredStationIds: ["floor4_switches"]
    },
    transitionText: "Stepped beyond the iron gates under the midnight rain.",
    map: [
      "########################",
      "#L..C.OB.......UB..C..L#",
      "#.BBBB.B.BBSBBB.B.BBBB.#",
      "#...H..C...H....C..H...#",
      "#.BdBB.BBdB..BdBB.BBdB.#",
      "#...C..T...C....X..C...#",
      "#.BBBB.BB.B..B.BB.BBBB.#",
      "#L..H..C....K...C..H..D#",
      "#.BBBB.BB.B..B.BB.BBBB.#",
      "#...C..X...C....T..C...#",
      "#.BdBB.BBdB..BdBB.BBdB.#",
      "#...H..C...H....C..H...#",
      "#.BBBB.B.BBSBBB.B.BBBB.#",
      "#L..C.UB...O....B..C..L#",
      "########################"
    ],
    playerSpawn: { col: 2, row: 7 },
    ghostSpawn: { col: 18, row: 11 },
    ghostWaypoints: [
      { col: 11, row: 5 },
      { col: 19, row: 5 },
      { col: 19, row: 9 },
      { col: 11, row: 9 },
      { col: 4, row: 9 },
      { col: 4, row: 5 }
    ],
    ghostSpeed: { patrol: 88, chase: 146 },
    enemies: [
      {
        type: "keeper",
        isBoss: true,
        spawn: { col: 18, row: 11 },
        waypoints: [
          { col: 11, row: 11 },
          { col: 18, row: 11 },
          { col: 18, row: 3 },
          { col: 11, row: 3 },
          { col: 11, row: 5 },
          { col: 18, row: 5 }
        ]
      },
      {
        type: "student",
        spawn: { col: 14, row: 5 },
        waypoints: [
          { col: 19, row: 5 },
          { col: 19, row: 9 },
          { col: 14, row: 9 },
          { col: 14, row: 5 }
        ]
      },
      {
        type: "librarian",
        spawn: { col: 8, row: 3 },
        waypoints: [
          { col: 4, row: 3 },
          { col: 4, row: 11 },
          { col: 9, row: 11 },
          { col: 9, row: 5 },
          { col: 4, row: 5 }
        ]
      }
    ],
    door: { col: 22, row: 7, label: "Courtyard Exit Gate" },
    sacrificeAltar: { col: 13, row: 7, label: "Sanctuary Binding Brazier" },
    clueIds: ["rune_tablet"],
    lockedDoors: [
      { col: 20, row: 4, keyId: "vault_key", label: "Keeper's Brass Gate" }
    ],
    puzzle: {
      id: "floor4_runes",
      type: "final_combo",
      title: "Final Courtyard Exit Seal",
      description: "Align the Ashen Rune order and set the 3-dial Curfew Seal: Total Ancient Books (5), Library Wings (4), Courtyard Gate (1).",
      runeSolution: ["IGNIS", "UMBRA", "AQUA", "AETHER"],
      dialSolution: [5, 4, 1],
      hints: [
        "Step 1 uses the Ashen Rune Tablet order (IGNIS -> UMBRA -> AQUA -> AETHER).",
        "Step 2 encodes 5 Ancient Books, 4 Library Wings, and 1 Exit Gate -> 5 - 4 - 1."
      ],
      successText: "The Elemental Runes and Iron Tumblers shatter the final lock!"
    },
    puzzleStations: [
      {
        id: "floor4_switches",
        col: 10,
        row: 7,
        type: "switches",
        title: "Keeper's Ward Circuit",
        description: "Override the Vault's heavy breaker switches so all four emergency lamps shine at once.",
        initialState: [false, false, false, true],
        targetState: [true, true, true, true],
        wiring: [
          [0, 1],
          [1, 2, 3],
          [2, 3],
          [0, 2]
        ],
        hints: [
          "Relay 4 starts ON. Notice Lever 4 toggles Relays 1 & 3, while Lever 2 + Lever 3 toggle 2, 3, 4 twice.",
          "Flip Lever 2, Lever 3, and Lever 4 (leaving Lever 1 untouched) to light all four relays."
        ],
        reward: { itemId: "battery_cell", itemName: "Battery Cell", sanity: 25 },
        successText: "Emergency surge clears the Vault static and ejects a spare Battery Cell!"
      }
    ],
    items: [
      { id: "rune_tablet", col: 12, row: 1, name: "Ashen Rune Tablet" },
      { id: "vault_key", col: 6, row: 5, name: "Iron Vault Key" },
      { id: "book_keeper", col: 18, row: 13, name: "Codex of Iron Lanterns" },
      { id: "book_architect", col: 2, row: 1, name: "Architect's Obsidian Grimoire" },
      { id: "brass_bell", col: 16, row: 11, name: "Library Brass Bell" },
      { id: "battery_cell", col: 3, row: 13, name: "Battery Cell" },
      { id: "battery_cell", col: 14, row: 13, name: "Battery Cell" },
      { id: "battery_cell", col: 20, row: 1, name: "Battery Cell" }
    ],
    notes: [
      {
        id: "note_archive",
        col: 9,
        row: 7,
        title: "Curator's Final Entry",
        body:
          "The Archive Keeper's burning lantern cuts wide through the stacks, and closed oak doors splinter before him.\n\n" +
          "Seize the Ashen Rune Tablet from the north gallery, unseal the Courtyard Gate, and escape into the rain."
      }
    ]
  }
];

/**
 * Manages tilemaps, collision, raycasting, and level props across floors
 * with reusable definition and JSON map-loading methods.
 */
export class LevelManager {
  constructor() {
    this.floorDefs = [...FLOOR_DEFS];
    this.floorIndex = 0;
    this.currentDef = this.floorDefs[0];
    this.tileMap = new TileMap(TILE_SIZE);

    this.grid = [];
    this.rows = 0;
    this.cols = 0;
    this.sconces = [];
    this.alcoves = [];
    this.items = [];
    this.notes = [];
    this.puzzleStations = [];
    this.doorUnlocked = false;
    this.unlockedInteriorDoors = new Set();
    this.solvedPuzzles = new Set();
    this.searchedTiles = new Set();
    this.soundRipples = [];
    this.pickupEffects = [];
    this.staticVersion = 0;
  }

  getFloorCount() {
    return this.floorDefs.length;
  }

  getLevelSummaries() {
    return this.floorDefs.map((def, idx) => ({
      index: idx,
      id: def.id,
      name: def.name,
      objective: def.objective,
      exitCondition: def.exitCondition,
      enemyTypes: (def.enemies || []).map((e) => e.type),
      puzzleCount: (def.puzzleStations?.length || 0) + 1
    }));
  }

  checkExitRequirements(inventory) {
    const def = this.currentDef || {};
    const req = def.progressionRequirements || {};
    const progress = this.getObjectiveProgress(inventory);
    const missing = [];

    if (req.requireClues && progress.clues.total > 0 && progress.clues.collected < progress.clues.total) {
      missing.push(`Collect floor clues (${progress.clues.collected}/${progress.clues.total})`);
    }
    for (const stId of req.requiredStationIds || []) {
      if (!this.solvedPuzzles.has(stId)) {
        const st = this.puzzleStations.find((s) => s.id === stId);
        missing.push(`Complete ${st ? st.title : stId}`);
      }
    }

    return {
      ready: missing.length === 0,
      missing,
      progress
    };
  }

  registerFloor(def) {
    TileMap.validateDefinition(def);
    this.floorDefs.push(def);
    return this.floorDefs.length - 1;
  }

  loadFloor(index, savedState = null) {
    this.floorIndex = Math.max(0, Math.min(index, this.floorDefs.length - 1));
    return this.loadDefinition(this.floorDefs[this.floorIndex], savedState, this.floorIndex);
  }

  async loadFloorFromURL(url, assetLoader = null, savedState = null, floorIndex = 0) {
    const { def } = await TileMap.loadFromJSON(url, assetLoader, TILE_SIZE);
    return this.loadDefinition(def, savedState, floorIndex);
  }

  loadDefinition(def, savedState = null, floorIndex = 0) {
    TileMap.validateDefinition(def);
    this.floorIndex = floorIndex;
    this.currentDef = def;
    const unlocked = Boolean(savedState?.doorUnlocked);

    this.tileMap.load(def.map, unlocked, savedState?.openTileKeys || []);
    this.grid = this.tileMap.grid;
    this.rows = this.tileMap.rows;
    this.cols = this.tileMap.cols;
    this.sconces = this.tileMap.sconces;
    this.alcoves = this.tileMap.alcoves;
    this.doorUnlocked = unlocked;
    this.unlockedInteriorDoors = new Set(savedState?.unlockedInteriorDoors || []);
    this.solvedPuzzles = new Set(savedState?.solvedPuzzleIds || []);
    this.searchedTiles = new Set(savedState?.searchedTileKeys || []);
    this.soundRipples = [];
    this.pickupEffects = [];
    this.staticVersion++;

    const collectedSet = new Set(savedState?.collectedItemKeys || []);
    const readSet = new Set(savedState?.readNoteIds || []);

    this.items = (def.items || []).map((item, idx) => {
      const key = `${this.floorIndex}_${item.id}_${idx}`;
      return {
        ...item,
        key,
        ...this.tileToWorld(item.col, item.row),
        collected: collectedSet.has(key)
      };
    });

    if (Array.isArray(savedState?.droppedItems)) {
      for (const dropped of savedState.droppedItems) {
        this.items.push({ ...dropped, collected: false });
      }
    }

    this.notes = (def.notes || []).map((note) => ({
      ...note,
      ...this.tileToWorld(note.col, note.row),
      read: readSet.has(note.id)
    }));

    this.puzzleStations = (def.puzzleStations || []).map((st) => ({
      ...st,
      ...this.tileToWorld(st.col, st.row),
      solved: this.solvedPuzzles.has(st.id)
    }));
  }

  isPuzzleSolved(id) {
    return this.solvedPuzzles.has(id);
  }

  markPuzzleSolved(id) {
    this.solvedPuzzles.add(id);
    const station = this.puzzleStations.find((s) => s.id === id);
    if (station) station.solved = true;
  }

  getWorldWidth() {
    return this.tileMap.getWorldWidth();
  }

  getWorldHeight() {
    return this.tileMap.getWorldHeight();
  }

  tileToWorld(col, row) {
    return this.tileMap.tileToWorld(col, row);
  }

  worldToTile(x, y) {
    return this.tileMap.worldToTile(x, y);
  }

  getTile(col, row) {
    return this.tileMap.getTile(col, row);
  }

  isSolid(col, row) {
    return this.tileMap.isSolid(col, row);
  }

  isOpaque(col, row) {
    return this.tileMap.isOpaque(col, row);
  }

  isInsideAlcove(x, y) {
    const { col, row } = this.worldToTile(x, y);
    return Boolean(this.tileMap.getTileMeta(col, row).hidingSpot);
  }

  checkRectCollision(x, y, width, height) {
    return this.tileMap.checkRectCollision(x, y, width, height);
  }

  resolveCircleCollision(x, y, radius) {
    return this.tileMap.resolveCircleCollision(x, y, radius);
  }

  moveCircle(x, y, dx, dy, radius) {
    return this.tileMap.moveCircle(x, y, dx, dy, radius);
  }

  hasLineOfSight(x1, y1, x2, y2) {
    return this.tileMap.hasLineOfSight(x1, y1, x2, y2);
  }

  raycast(x1, y1, angle, maxDist) {
    return this.tileMap.raycast(x1, y1, angle, maxDist);
  }

  unlockDoor() {
    this.doorUnlocked = true;
    this.tileMap.doorUnlocked = true;
    this.staticVersion++;
  }

  toggleTileOpen(col, row) {
    const opened = this.tileMap.toggleTileOpen(col, row);
    this.staticVersion++;
    return opened;
  }

  isTileOpen(col, row) {
    return this.tileMap.isTileOpen(col, row);
  }

  getLockedDoorInfo(col, row) {
    const key = `${col},${row}`;
    if (this.unlockedInteriorDoors.has(key)) return null;
    const list = this.currentDef?.lockedDoors || [];
    return list.find((d) => d.col === col && d.row === row) || null;
  }

  isDoorLocked(col, row) {
    return Boolean(this.getLockedDoorInfo(col, row));
  }

  unlockInteriorDoor(col, row) {
    const key = `${col},${row}`;
    this.unlockedInteriorDoors.add(key);
    if (!this.isTileOpen(col, row)) {
      this.tileMap.setTileOpen(col, row, true);
    }
    this.staticVersion++;
  }

  findNearbyLockedDoor(x, y, maxDist = 56) {
    const list = this.currentDef?.lockedDoors || [];
    let best = null;
    let bestDist = Infinity;
    for (const d of list) {
      if (this.unlockedInteriorDoors.has(`${d.col},${d.row}`)) continue;
      const pos = this.tileToWorld(d.col, d.row);
      const dist = Math.hypot(pos.x - x, pos.y - y);
      if (dist <= maxDist && dist < bestDist) {
        bestDist = dist;
        best = { ...d, ...pos, dist };
      }
    }
    return best;
  }

  isSearched(col, row) {
    return this.searchedTiles.has(`${col},${row}`);
  }

  markSearched(col, row) {
    this.searchedTiles.add(`${col},${row}`);
  }

  dropItemOnFloor(itemId, name, x, y) {
    const tile = this.worldToTile(x, y);
    this.items.push({
      id: itemId,
      name,
      col: tile.col,
      row: tile.row,
      x,
      y,
      key: `dropped_${itemId}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      dropped: true,
      collected: false
    });
  }

  addSoundRipple(x, y, maxRadius = 110, color = "224, 152, 86") {
    this.soundRipples.push({
      x,
      y,
      radius: 8,
      maxRadius,
      speed: maxRadius * 2.1,
      alpha: 0.72,
      color
    });
  }

  addPickupEffect({ x, y, label = "", color = "#f0cf65" }) {
    const particles = [];
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6 + (Math.random() - 0.5) * 0.4;
      const spd = 24 + Math.random() * 24;
      particles.push({
        dx: Math.cos(a) * spd,
        dy: Math.sin(a) * spd - 16,
        size: 2 + Math.random() * 1.5
      });
    }
    this.pickupEffects.push({
      x,
      y,
      label,
      color,
      life: 0,
      duration: 0.95,
      particles
    });
  }

  getObjectiveProgress(inventory) {
    const def = this.currentDef || {};
    const clueIds = def.clueIds || [];
    const clueItems = this.items.filter((i) => !i.dropped && clueIds.includes(i.id));
    const cluesCollected = clueItems.filter((i) => i.collected).length;

    const keyItems = this.items.filter((i) => !i.dropped && i.id.endsWith("_key"));
    const floorKeysCollected = keyItems.filter((i) => i.collected).length;

    return {
      clues: {
        collected: cluesCollected,
        total: clueItems.length
      },
      floorKeys: {
        collected: floorKeysCollected,
        total: keyItems.length,
        doorsUnlocked: this.unlockedInteriorDoors.size,
        doorsTotal: (def.lockedDoors || []).length
      },
      keysExpedition: {
        collected: inventory ? inventory.getCollectedKeysCount() : 0,
        total: TOTAL_KEYS
      },
      books: {
        collected: inventory ? inventory.getCollectedBooksCount() : 0,
        total: TOTAL_ANCIENT_BOOKS
      },
      puzzles: {
        solved: this.puzzleStations.filter((s) => s.solved).length + (this.doorUnlocked ? 1 : 0),
        total: this.puzzleStations.length + 1
      },
      doorUnlocked: this.doorUnlocked
    };
  }

  updateSoundRipples(dt) {
    for (let i = this.soundRipples.length - 1; i >= 0; i--) {
      const r = this.soundRipples[i];
      r.radius += r.speed * dt;
      r.alpha = Math.max(0, 0.72 * (1 - r.radius / r.maxRadius));
      if (r.radius >= r.maxRadius || r.alpha <= 0.02) {
        this.soundRipples.splice(i, 1);
      }
    }

    for (let i = this.pickupEffects.length - 1; i >= 0; i--) {
      const fx = this.pickupEffects[i];
      fx.life += dt;
      if (fx.life >= fx.duration) {
        this.pickupEffects.splice(i, 1);
      }
    }
  }

  findNearbyInteractiveTile(x, y, maxDist = 48, allowedTypes = ["d", "S", "U", "B"]) {
    const center = this.worldToTile(x, y);
    let best = null;
    let bestDist = Infinity;

    for (let r = center.row - 1; r <= center.row + 1; r++) {
      for (let c = center.col - 1; c <= center.col + 1; c++) {
        const ch = this.getTile(c, r);
        if (!allowedTypes.includes(ch)) continue;
        const pos = this.tileToWorld(c, r);
        const dist = Math.hypot(pos.x - x, pos.y - y);
        if (dist <= maxDist && dist < bestDist) {
          bestDist = dist;
          best = { type: ch, col: c, row: r, x: pos.x, y: pos.y, dist };
        }
      }
    }
    return best;
  }

  findNearbyHideSpot(x, y, maxDist = 52) {
    const under = this.worldToTile(x, y);
    if (this.getTile(under.col, under.row) === "H") {
      const pos = this.tileToWorld(under.col, under.row);
      return { kind: "alcove", col: under.col, row: under.row, ...pos };
    }

    let best = null;
    let bestDist = Infinity;
    for (let r = under.row - 1; r <= under.row + 1; r++) {
      for (let c = under.col - 1; c <= under.col + 1; c++) {
        const ch = this.getTile(c, r);
        if (ch !== "H" && ch !== "O") continue;
        const pos = this.tileToWorld(c, r);
        const dist = Math.hypot(pos.x - x, pos.y - y);
        if (dist <= maxDist && dist < bestDist) {
          bestDist = dist;
          best = { kind: ch === "O" ? "locker" : "alcove", col: c, row: r, ...pos };
        }
      }
    }
    return best;
  }

  getDoorWorldPos() {
    return this.tileToWorld(this.currentDef.door.col, this.currentDef.door.row);
  }

  serialize() {
    return {
      floorIndex: this.floorIndex,
      doorUnlocked: this.doorUnlocked,
      unlockedInteriorDoors: Array.from(this.unlockedInteriorDoors),
      solvedPuzzleIds: Array.from(this.solvedPuzzles),
      openTileKeys: Array.from(this.tileMap.openTiles),
      searchedTileKeys: Array.from(this.searchedTiles),
      collectedItemKeys: this.items.filter((i) => i.collected && !i.dropped).map((i) => i.key),
      droppedItems: this.items.filter((i) => i.dropped && !i.collected),
      readNoteIds: this.notes.filter((n) => n.read).map((n) => n.id)
    };
  }

  renderStatic(ctx, tilesetImg = null) {
    if (tilesetImg) {
      const prevSmooth = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = false;
      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          const ch = this.grid[r][c];
          const x = c * TILE_SIZE;
          const y = r * TILE_SIZE;
          const meta = this.tileMap.getTileMeta(c, r);
          let tileIdx = meta.tileIndex ?? 0;

          if (ch === "D") {
            tileIdx = this.doorUnlocked ? meta.tileIndexOpen : meta.tileIndexLocked;
          } else if (ch === "d" || ch === "S") {
            tileIdx = this.isTileOpen(c, r) ? meta.tileIndexOpen : meta.tileIndexClosed;
          }

          ctx.drawImage(tilesetImg, tileIdx * 16, 0, 16, 16, x, y, TILE_SIZE, TILE_SIZE);

          // Cast subtle dark shadow downward from tall closed structures
          const isTallClosed =
            ch === "#" || ch === "B" || ch === "K" || ch === "U" || ch === "O" ||
            (ch === "S" && !this.isTileOpen(c, r));
          if (isTallClosed) {
            ctx.fillStyle = "rgba(0, 0, 0, 0.34)";
            ctx.fillRect(x, y + TILE_SIZE, TILE_SIZE, 6);
          }
        }
      }
      ctx.imageSmoothingEnabled = prevSmooth;
      return;
    }

    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const ch = this.grid[r][c];
        const x = c * TILE_SIZE;
        const y = r * TILE_SIZE;

        // Decaying wooden plank floor fallback
        ctx.fillStyle = (r + c) % 2 === 0 ? "#161114" : "#120e11";
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.strokeStyle = "rgba(0,0,0,0.45)";
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);

        if (ch === "C") {
          ctx.fillStyle = "#3a1016";
          ctx.fillRect(x + 4, y + 4, TILE_SIZE - 8, TILE_SIZE - 8);
          ctx.strokeStyle = "rgba(130, 120, 112, 0.28)";
          ctx.strokeRect(x + 6, y + 6, TILE_SIZE - 12, TILE_SIZE - 12);
        } else if (ch === "H") {
          ctx.fillStyle = "#0e121b";
          ctx.fillRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);
          ctx.strokeStyle = "rgba(92, 118, 152, 0.5)";
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 4, y + 4, TILE_SIZE - 8, TILE_SIZE - 8);
          ctx.fillStyle = "rgba(92, 118, 152, 0.35)";
          ctx.fillRect(x + 8, y + 8, 8, TILE_SIZE - 16);
          ctx.fillRect(x + TILE_SIZE - 16, y + 8, 8, TILE_SIZE - 16);
        } else if (ch === "#") {
          ctx.fillStyle = "#0e0b11";
          ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = "#1c1721";
          ctx.fillRect(x + 3, y + 3, TILE_SIZE - 6, TILE_SIZE - 10);
        } else if (ch === "B") {
          ctx.fillStyle = "#241410";
          ctx.fillRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);
          ctx.fillStyle = "#361f18";
          ctx.fillRect(x + 4, y + 4, TILE_SIZE - 8, TILE_SIZE - 10);
          const colors = ["#5e1620", "#2b363d", "#4f4230", "#3b2b3d"];
          for (let i = 0; i < 4; i++) {
            ctx.fillStyle = colors[(c + r + i) % colors.length];
            ctx.fillRect(x + 7 + i * 9, y + 7, 7, TILE_SIZE - 16);
          }
        } else if (ch === "T") {
          ctx.fillStyle = "#2d1a12";
          ctx.fillRect(x + 4, y + 6, TILE_SIZE - 8, TILE_SIZE - 12);
          ctx.fillStyle = "#42281c";
          ctx.fillRect(x + 6, y + 8, TILE_SIZE - 12, TILE_SIZE - 18);
          ctx.fillStyle = "#b8ad96";
          ctx.fillRect(x + 13, y + 15, 14, 10);
          ctx.fillStyle = "#8a1c28";
          ctx.fillRect(x + 30, y + 17, 5, 5);
        } else if (ch === "X") {
          ctx.fillStyle = "#382117";
          ctx.save();
          ctx.translate(x + TILE_SIZE / 2, y + TILE_SIZE / 2);
          ctx.rotate(0.45);
          ctx.fillRect(-16, -5, 32, 10);
          ctx.rotate(-1.0);
          ctx.fillRect(-14, -4, 28, 8);
          ctx.restore();
        } else if (ch === "K") {
          ctx.fillStyle = "#1b1416";
          ctx.fillRect(x + 3, y + 2, TILE_SIZE - 6, TILE_SIZE - 4);
          ctx.fillStyle = "#2c363e";
          ctx.fillRect(x + 7, y + 6, TILE_SIZE - 14, TILE_SIZE - 14);
        } else if (ch === "U") {
          ctx.fillStyle = "#2b1912";
          ctx.fillRect(x + 3, y + 3, TILE_SIZE - 6, TILE_SIZE - 6);
          ctx.strokeStyle = "#5c3b28";
          ctx.strokeRect(x + 6, y + 6, TILE_SIZE / 2 - 7, TILE_SIZE - 12);
          ctx.strokeRect(x + TILE_SIZE / 2 + 1, y + 6, TILE_SIZE / 2 - 7, TILE_SIZE - 12);
        } else if (ch === "O") {
          ctx.fillStyle = "#2d3238";
          ctx.fillRect(x + 3, y + 3, TILE_SIZE - 6, TILE_SIZE - 6);
          ctx.fillStyle = "#48515c";
          ctx.fillRect(x + 8, y + 8, TILE_SIZE - 16, 6);
          ctx.fillStyle = "#9e1e2c";
          ctx.fillRect(x + 21, y + 26, 6, 4);
        } else if (ch === "d") {
          if (!this.isTileOpen(c, r)) {
            ctx.fillStyle = "#3e2418";
            ctx.fillRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);
            ctx.fillStyle = "#c9b38c";
            ctx.fillRect(x + TILE_SIZE - 12, y + TILE_SIZE / 2 - 2, 5, 4);
          }
        } else if (ch === "S" && !this.isTileOpen(c, r)) {
          ctx.fillStyle = "#241410";
          ctx.fillRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);
          ctx.fillStyle = "#a31c2b";
          ctx.fillRect(x + 16, y + 8, 6, 12);
        } else if (ch === "D") {
          ctx.fillStyle = this.doorUnlocked ? "#163326" : "#381218";
          ctx.fillRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);
          ctx.strokeStyle = this.doorUnlocked ? "#5ec996" : "#9e1e2c";
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 4, y + 4, TILE_SIZE - 8, TILE_SIZE - 8);
          ctx.fillStyle = this.doorUnlocked ? "#5ec996" : "#9e1e2c";
          ctx.beginPath();
          ctx.arc(x + TILE_SIZE / 2, y + TILE_SIZE / 2, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  renderDynamic(ctx, time, camera = null) {
    // Flickering blood-red gothic wall braziers
    for (const s of this.sconces) {
      if (camera && !camera.isRectVisible(s.x - 20, s.y - 20, 40, 40, 16)) continue;
      const pulse = 0.72 + Math.sin(time * 8 + s.x) * 0.18;
      ctx.fillStyle = `rgba(170, 20, 34, ${0.42 * pulse})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e03444";
      ctx.beginPath();
      ctx.arc(s.x, s.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ff8f99";
      ctx.beginPath();
      ctx.arc(s.x, s.y, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    if (this.currentDef?.sacrificeAltar) {
      const alt = this.tileToWorld(this.currentDef.sacrificeAltar.col, this.currentDef.sacrificeAltar.row);
      if (!camera || camera.isRectVisible(alt.x - 24, alt.y - 24, 48, 48, 12)) {
        const active = this.doorUnlocked;
        const pulse = 0.65 + Math.sin(time * (active ? 6 : 2.5)) * 0.28;
        ctx.save();
        ctx.translate(alt.x, alt.y);
        ctx.fillStyle = active ? `rgba(248, 146, 56, ${0.42 * pulse})` : `rgba(140, 126, 178, ${0.22 * pulse})`;
        ctx.beginPath();
        ctx.arc(0, 0, active ? 18 : 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = active ? "#f7b854" : "#8c7eb8";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = active ? "#ffd97d" : "#a898d4";
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Locked Interior Door Brass Keyhole Indicators
    for (const ld of this.currentDef?.lockedDoors || []) {
      if (this.unlockedInteriorDoors.has(`${ld.col},${ld.row}`)) continue;
      const pos = this.tileToWorld(ld.col, ld.row);
      if (camera && !camera.isRectVisible(pos.x - 16, pos.y - 16, 32, 32, 16)) continue;
      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.fillStyle = "rgba(218, 174, 78, 0.25)";
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e0b454";
      ctx.fillRect(-5, -4, 10, 9);
      ctx.fillStyle = "#1c130a";
      ctx.fillRect(-1.5, -1.5, 3, 4);
      ctx.restore();
    }

    // Collectible Items
    for (const item of this.items) {
      if (item.collected) continue;
      if (camera && !camera.isRectVisible(item.x - 14, item.y - 14, 28, 28, 16)) continue;
      const bob = Math.sin(time * 4 + item.col) * 2.5;
      ctx.save();
      ctx.translate(item.x, item.y + bob);

      if (item.id === "battery_cell") {
        ctx.fillStyle = "rgba(240, 207, 101, 0.22)";
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#e0b94b";
        ctx.fillRect(-6, -8, 12, 16);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(-3, -11, 6, 3);
      } else if (item.id === "lavender_salts") {
        ctx.fillStyle = "rgba(176, 134, 224, 0.24)";
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#9b72cf";
        ctx.fillRect(-5, -5, 10, 12);
        ctx.fillStyle = "#dfc6ff";
        ctx.fillRect(-3, -9, 6, 4);
      } else if (item.id.endsWith("_key")) {
        ctx.fillStyle = "rgba(242, 204, 108, 0.28)";
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#f0c966";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(-4, 0, 4.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "#f0c966";
        ctx.fillRect(0, -1.5, 10, 3);
        ctx.fillRect(6, 1.5, 2, 3);
        ctx.fillRect(9, 1.5, 2, 3);
      } else if (item.id.startsWith("book_")) {
        ctx.fillStyle = "rgba(182, 42, 62, 0.24)";
        ctx.beginPath();
        ctx.arc(0, 0, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#6e1726";
        ctx.fillRect(-8, -10, 16, 20);
        ctx.strokeStyle = "#d8ad56";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-7, -9, 14, 18);
        ctx.fillStyle = "#d8ad56";
        ctx.fillRect(-3, -4, 6, 8);
      } else if (item.id === "brass_bell") {
        ctx.fillStyle = "#c99a44";
        ctx.beginPath();
        ctx.arc(0, -1, 7, Math.PI, 0);
        ctx.lineTo(9, 7);
        ctx.lineTo(-9, 7);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#f2d68a";
        ctx.fillRect(-2, -9, 4, 3);
        ctx.fillRect(-2, 7, 4, 2);
      } else if (item.id === "rune_tablet") {
        ctx.fillStyle = "#7a8da6";
        ctx.fillRect(-8, -10, 16, 20);
        ctx.strokeStyle = "#8fe3ff";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-5, -7, 10, 14);
      } else {
        ctx.fillStyle = "#ead9b7";
        ctx.fillRect(-7, -9, 14, 18);
        ctx.fillStyle = "#7a5e42";
        ctx.fillRect(-4, -5, 8, 2);
        ctx.fillRect(-4, -1, 8, 2);
        ctx.fillRect(-4, 3, 6, 2);
      }
      ctx.restore();
    }

    // Interactive Puzzle Stations
    for (const st of this.puzzleStations) {
      if (camera && !camera.isRectVisible(st.x - 16, st.y - 16, 32, 32, 16)) continue;
      const pulse = st.solved ? 0.35 : 0.72 + Math.sin(time * 4.5 + st.col) * 0.22;
      ctx.save();
      ctx.translate(st.x, st.y);
      ctx.fillStyle = st.solved ? "rgba(116, 178, 128, 0.22)" : `rgba(118, 198, 240, ${0.26 * pulse})`;
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = st.solved ? "#2d4034" : "#222938";
      ctx.fillRect(-9, -9, 18, 18);
      ctx.strokeStyle = st.solved ? "#7ad696" : "#8cd8ff";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-9, -9, 18, 18);
      ctx.fillStyle = st.solved ? "#7ad696" : "#f0cf65";
      ctx.font = "bold 11px Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(st.solved ? "✓" : "?", 0, 1);
      ctx.restore();
    }

    // Collectible Lore Notes
    for (const note of this.notes) {
      if (note.read) continue;
      if (camera && !camera.isRectVisible(note.x - 12, note.y - 12, 24, 24, 16)) continue;
      ctx.save();
      ctx.translate(note.x, note.y);
      ctx.fillStyle = "#f2e1bc";
      ctx.fillRect(-7, -6, 14, 12);
      ctx.strokeStyle = "#a87938";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-7, -6, 14, 12);
      ctx.restore();
    }

    // Sound ripples from doors, dropped objects, and footsteps
    for (const r of this.soundRipples) {
      ctx.save();
      ctx.strokeStyle = `rgba(${r.color}, ${r.alpha.toFixed(2)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Collection Burst & Floating Label Animations
    for (const fx of this.pickupEffects) {
      const t = Math.min(1, fx.life / fx.duration);
      const easeOut = 1 - Math.pow(1 - t, 3);
      const alpha = 1 - Math.pow(t, 1.8);

      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);

      // Expanding aura ring
      ctx.strokeStyle = fx.color;
      ctx.lineWidth = 2.2 * (1 - t * 0.5);
      ctx.beginPath();
      ctx.arc(fx.x, fx.y - easeOut * 12, 8 + easeOut * 22, 0, Math.PI * 2);
      ctx.stroke();

      // Rising sparkles
      ctx.fillStyle = fx.color;
      for (const p of fx.particles) {
        const px = fx.x + p.dx * easeOut;
        const py = fx.y + p.dy * easeOut;
        ctx.fillRect(px - p.size * 0.5, py - p.size * 0.5, p.size, p.size);
      }

      // Rising pickup text
      if (fx.label) {
        ctx.font = "bold 11px Georgia, serif";
        ctx.textAlign = "center";
        const ty = fx.y - 16 - easeOut * 22;
        ctx.fillStyle = "rgba(8, 6, 12, 0.9)";
        ctx.fillText(fx.label, fx.x + 1, ty + 1);
        ctx.fillStyle = fx.color;
        ctx.fillText(fx.label, fx.x, ty);
      }

      ctx.restore();
    }
  }

  render(ctx, time) {
    this.renderStatic(ctx);
    this.renderDynamic(ctx, time);
  }
}
