import { ITEM_CATEGORIES, TOTAL_ANCIENT_BOOKS, TOTAL_KEYS } from "./inventory.js";

const ITEM_ICONS = {
  key: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="7.5" cy="12" r="4"/><path d="M11.5 12H21M17 12v3.5M20 12v2.5"/></svg>`,
  battery: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="6" y="6" width="12" height="14" rx="2"/><path d="M9 6V3h6v3M12 10v6M9.5 13h5"/></svg>`,
  vial: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 3h6M10 3v5l-4.5 8.5A2 2 0 0 0 7.2 20h9.6a2 2 0 0 0 1.7-3.5L14 8V3"/></svg>`,
  bell: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M10.3 20a2 2 0 0 0 3.4 0"/></svg>`,
  page: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 11h6M9 15h4"/></svg>`,
  rune: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 3 20 8 20 16 12 21 4 16 4 8"/><path d="M12 7v10M8.5 10.5 15.5 14"/></svg>`,
  note: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="4" width="14" height="16" rx="1.5"/><path d="M8.5 9h7M8.5 13h7M8.5 17h4.5"/></svg>`,
  book: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21z"/><path d="M4 18.5V5.5M9 7h7M9 11h5"/></svg>`
};

/**
 * Manages DOM HUD updates, modals, inventory drawer, lore notes, and notifications.
 */
export class UIManager {
  constructor() {
    this.hud = document.getElementById("hud");
    this.gameCanvas = document.getElementById("game-canvas");
    this.fearOverlay = document.getElementById("fear-overlay");

    this.barHealth = document.getElementById("bar-health");
    this.barSanity = document.getElementById("bar-sanity");
    this.barStamina = document.getElementById("bar-stamina");
    this.barBattery = document.getElementById("bar-battery");
    this.batteryPct = document.getElementById("battery-pct");

    this.floorBadge = document.getElementById("floor-badge");
    this.objectiveBanner = document.getElementById("objective-banner");
    this.objectiveProgress = document.getElementById("objective-progress");
    this.progClues = document.getElementById("prog-clues");
    this.progKey = document.getElementById("prog-key");
    this.progBooks = document.getElementById("prog-books");
    this.progPuzzles = document.getElementById("prog-puzzles");
    this.btnHudObjectives = document.getElementById("btn-hud-objectives");
    this.objectivesCount = document.getElementById("objectives-count");
    this.btnHudInventory = document.getElementById("btn-hud-inventory");
    this.inventoryCount = document.getElementById("inventory-count");
    this.btnTouchBag = document.getElementById("btn-touch-bag");
    this.touchBagCount = document.getElementById("touch-bag-count");
    this.btnAudio = document.getElementById("btn-hud-audio");

    this.statusPill = document.getElementById("status-pill");
    this.interactPrompt = document.getElementById("interact-prompt");
    this.interactPromptText = document.getElementById("interact-prompt-text");
    this.toastContainer = document.getElementById("toast-container");

    this.screenTitle = document.getElementById("screen-title");
    this.screenLevels = document.getElementById("screen-levels");
    this.levelsList = document.getElementById("levels-list");
    this.screenSettings = document.getElementById("screen-settings");
    this.screenInstructions = document.getElementById("screen-instructions");
    this.screenExit = document.getElementById("screen-exit");
    this.screenPause = document.getElementById("screen-pause");
    this.screenInventory = document.getElementById("screen-inventory");
    this.screenObjectives = document.getElementById("screen-objectives");
    this.objectivesSummary = document.getElementById("objectives-summary");
    this.objectivesTabs = document.getElementById("objectives-tabs");
    this.objectivesList = document.getElementById("objectives-list");
    this.activeObjFloor = 0;
    this.screenNote = document.getElementById("screen-note");
    this.screenCinematic = document.getElementById("screen-cinematic");
    this.cinematicCanvas = document.getElementById("cinematic-canvas");
    this.cinematicEndingTag = document.getElementById("cinematic-ending-tag");
    this.cinematicCaption = document.getElementById("cinematic-caption");
    this.cinematicProgressFill = document.getElementById("cinematic-progress-fill");
    this.btnCinematicNext = document.getElementById("btn-cinematic-next");
    this.btnCinematicSkip = document.getElementById("btn-cinematic-skip");
    this._cinemaRaf = null;
    this._cinemaTimer = null;

    this.screenEnd = document.getElementById("screen-end");
    this.endPanel = document.getElementById("end-panel");
    this.endBadge = document.getElementById("end-badge");
    this.endStats = document.getElementById("end-stats");

    this.bossHud = document.getElementById("boss-hud");
    this.bossPhasePill = document.getElementById("boss-phase-pill");
    this.bossBarFill = document.getElementById("boss-bar-fill");

    this.touchControls = document.getElementById("touch-controls");
    this.btnTouchSprint = document.getElementById("btn-touch-sprint");
    this.btnTouchFlashlight = document.getElementById("btn-touch-flashlight");
    this.btnTouchHide = document.getElementById("btn-touch-hide");
    this.menuStatusMsg = document.getElementById("menu-status-msg");

    this.inventoryTabs = document.getElementById("inventory-tabs");
    this.invSummary = document.getElementById("inv-summary");
    this.inventoryGrid = document.getElementById("inventory-grid");
    this.inventoryDetail = document.getElementById("inventory-detail");
    this.activeInvCategory = "all";
    this.selectedInvId = null;

    this.noteTitle = document.getElementById("note-title");
    this.noteBody = document.getElementById("note-body");

    this.endTitle = document.getElementById("end-title");
    this.endMessage = document.getElementById("end-message");

    this.btnContinue = document.getElementById("btn-continue-game");
  }

  setContinueAvailable(available) {
    this.btnContinue.classList.toggle("dormant", !available);
    this.btnContinue.dataset.hasSave = available ? "1" : "0";
  }

  setMenuStatus(text) {
    if (this.menuStatusMsg) {
      this.menuStatusMsg.textContent = text;
    }
  }

  setTouchControlsVisible(visible) {
    this.touchControls.classList.toggle("hidden", !visible);
  }

  showTitle() {
    this.stopCinematic();
    if (this.screenCinematic) this.screenCinematic.classList.add("hidden");
    if (this.bossHud) this.bossHud.classList.add("hidden");
    this.hud.classList.add("hidden");
    if (this.gameCanvas) this.gameCanvas.classList.remove("sanity-distort", "sanity-panic");
    if (this.fearOverlay) this.fearOverlay.classList.remove("sanity-mid", "sanity-high");
    if (this.screenLevels) this.screenLevels.classList.add("hidden");
    this.screenSettings.classList.add("hidden");
    this.screenInstructions.classList.add("hidden");
    this.screenExit.classList.add("hidden");
    this.screenPause.classList.add("hidden");
    this.screenInventory.classList.add("hidden");
    if (this.screenObjectives) this.screenObjectives.classList.add("hidden");
    this.screenNote.classList.add("hidden");
    this.screenEnd.classList.add("hidden");
    this.screenTitle.classList.remove("hidden");
    this.setMenuStatus("");
  }

  setSettingsVisible(visible) {
    this.screenSettings.classList.toggle("hidden", !visible);
  }

  setLevelsVisible(visible) {
    if (this.screenLevels) {
      this.screenLevels.classList.toggle("hidden", !visible);
    }
  }

  isLevelsVisible() {
    return Boolean(this.screenLevels && !this.screenLevels.classList.contains("hidden"));
  }

  renderLevelSelect(levels, unlockedLevel, clearedLevels, onSelectLevel) {
    if (!this.levelsList) return;
    const enemyLabels = {
      librarian: "Faceless Librarian",
      crawler: "The Crawler",
      student: "Forgotten Student",
      keeper: "Archive Keeper"
    };
    this.levelsList.innerHTML = "";

    for (const lvl of levels) {
      const unlocked = lvl.index <= unlockedLevel;
      const cleared = clearedLevels.includes(lvl.index);

      const card = document.createElement("div");
      card.className = "level-card " + (unlocked ? "unlocked" : "locked");

      const statusClass = cleared ? "cleared" : unlocked ? "open" : "";
      const statusText = cleared ? "Cleared" : unlocked ? "Unlocked" : "Locked";
      const enemyNames = lvl.enemyTypes.map((t) => enemyLabels[t] || t).join(", ");

      card.innerHTML = `
        <div class="level-card-head">
          <h3 class="level-card-title">${lvl.name}</h3>
          <span class="level-status-badge ${statusClass}">${statusText}</span>
        </div>
        <p class="level-card-desc">${unlocked ? lvl.exitCondition : `Unlock sequentially by clearing Level ${lvl.index}.`}</p>
        <div class="level-card-meta">${unlocked ? `Enemies: ${enemyNames} • Puzzles: ${lvl.puzzleCount}` : "Sealed Wing"}</div>
      `;

      const actionBtn = document.createElement("button");
      actionBtn.type = "button";
      actionBtn.className = unlocked ? "menu-btn gothic-btn primary small" : "menu-btn gothic-btn small dormant";
      actionBtn.disabled = !unlocked;
      actionBtn.textContent = unlocked ? "Enter Wing" : "Locked";
      if (unlocked) {
        actionBtn.addEventListener("click", () => onSelectLevel(lvl.index));
      }
      card.appendChild(actionBtn);
      this.levelsList.appendChild(card);
    }
  }

  isSettingsVisible() {
    return !this.screenSettings.classList.contains("hidden");
  }

  setInstructionsVisible(visible) {
    this.screenInstructions.classList.toggle("hidden", !visible);
  }

  isInstructionsVisible() {
    return !this.screenInstructions.classList.contains("hidden");
  }

  setExitVisible(visible) {
    this.screenExit.classList.toggle("hidden", !visible);
  }

  isExitVisible() {
    return !this.screenExit.classList.contains("hidden");
  }

  isCinematicVisible() {
    return Boolean(this.screenCinematic && !this.screenCinematic.classList.contains("hidden"));
  }

  isNoteVisible() {
    return !this.screenNote.classList.contains("hidden");
  }

  isInventoryVisible() {
    return !this.screenInventory.classList.contains("hidden");
  }

  isObjectivesVisible() {
    return Boolean(this.screenObjectives && !this.screenObjectives.classList.contains("hidden"));
  }

  isPauseVisible() {
    return !this.screenPause.classList.contains("hidden");
  }

  isEndVisible() {
    return !this.screenEnd.classList.contains("hidden");
  }

  showHUD() {
    this.stopCinematic();
    if (this.screenCinematic) this.screenCinematic.classList.add("hidden");
    this.screenTitle.classList.add("hidden");
    this.screenSettings.classList.add("hidden");
    this.screenInstructions.classList.add("hidden");
    this.screenExit.classList.add("hidden");
    this.screenPause.classList.add("hidden");
    this.screenInventory.classList.add("hidden");
    if (this.screenObjectives) this.screenObjectives.classList.add("hidden");
    this.screenNote.classList.add("hidden");
    this.screenEnd.classList.add("hidden");
    this.hud.classList.remove("hidden");
  }

  setObjectivesVisible(visible) {
    if (visible) this.clearCanvasDistortion();
    if (this.screenObjectives) {
      this.screenObjectives.classList.toggle("hidden", !visible);
    }
  }

  clearCanvasDistortion() {
    if (this.gameCanvas) {
      this.gameCanvas.classList.remove("sanity-distort", "sanity-panic");
    }
  }

  setPauseVisible(visible) {
    if (visible) this.clearCanvasDistortion();
    this.screenPause.classList.toggle("hidden", !visible);
  }

  setInventoryVisible(visible) {
    if (visible) this.clearCanvasDistortion();
    this.screenInventory.classList.toggle("hidden", !visible);
  }

  setAudioLabel(muted) {
    this.btnAudio.textContent = muted ? "Sound: Off" : "Sound: On";
  }

  updateHUD(player, level, inventory, ghostDistance, promptText, canHideNearby = false, objectives = null, boss = null) {
    this.barHealth.style.width = `${Math.max(0, player.health)}%`;
    this.barSanity.style.width = `${Math.max(0, player.sanity)}%`;
    this.barStamina.style.width = `${Math.max(0, player.stamina)}%`;
    this.barStamina.classList.toggle("exhausted", Boolean(player.exhausted));
    if (this.btnTouchSprint) {
      this.btnTouchSprint.classList.toggle("exhausted", Boolean(player.exhausted));
    }
    const batPct = Math.round(Math.max(0, player.battery));
    this.barBattery.style.width = `${batPct}%`;
    this.barBattery.classList.toggle("low", batPct <= 20);
    if (this.batteryPct) {
      this.batteryPct.textContent = `${batPct}%`;
    }
    if (this.btnTouchFlashlight) {
      const isLit = player.flashlightOn && player.battery > 0;
      const isEmpty = player.battery <= 0;
      this.btnTouchFlashlight.classList.toggle("lit", isLit);
      this.btnTouchFlashlight.classList.toggle("empty", isEmpty);
      this.btnTouchFlashlight.setAttribute("aria-pressed", isLit ? "true" : "false");
    }
    if (this.btnTouchHide) {
      this.btnTouchHide.classList.toggle("hiding", Boolean(player.isHiding));
      this.btnTouchHide.classList.toggle("hide-ready", !player.isHiding && canHideNearby);
    }

    this.floorBadge.textContent = level.currentDef.name;
    const progress = level.getObjectiveProgress(inventory);

    if (progress.doorUnlocked) {
      this.objectiveBanner.textContent = `Unlocked — enter the ${level.currentDef.door.label}`;
    } else if (progress.clues.total > 0 && progress.clues.collected >= progress.clues.total) {
      this.objectiveBanner.textContent = `All ${progress.clues.total} clues found — unlock the ${level.currentDef.door.label}!`;
    } else {
      this.objectiveBanner.textContent = level.currentDef.objective;
    }

    if (this.progClues) {
      this.progClues.textContent = `Clues ${progress.clues.collected}/${progress.clues.total}`;
      this.progClues.classList.toggle(
        "complete",
        progress.doorUnlocked || (progress.clues.total > 0 && progress.clues.collected >= progress.clues.total)
      );
    }
    if (this.progKey) {
      if (progress.floorKeys.doorsUnlocked > 0 && progress.floorKeys.doorsUnlocked >= progress.floorKeys.doorsTotal) {
        this.progKey.textContent = "Wing Open";
        this.progKey.classList.add("complete");
      } else {
        this.progKey.textContent = `Key ${progress.floorKeys.collected}/${progress.floorKeys.total}`;
        this.progKey.classList.toggle(
          "complete",
          progress.floorKeys.total > 0 && progress.floorKeys.collected >= progress.floorKeys.total
        );
      }
    }
    if (this.progBooks) {
      this.progBooks.textContent = `Books ${progress.books.collected}/${progress.books.total}`;
      this.progBooks.classList.toggle("complete", progress.books.collected >= progress.books.total);
    }
    if (this.progPuzzles && progress.puzzles) {
      this.progPuzzles.textContent = `Puzzles ${progress.puzzles.solved}/${progress.puzzles.total}`;
      this.progPuzzles.classList.toggle("complete", progress.puzzles.solved >= progress.puzzles.total);
    }

    const totalItems = String(inventory.getTotalCount());
    this.inventoryCount.textContent = totalItems;
    if (this.touchBagCount) {
      this.touchBagCount.textContent = totalItems;
    }
    if (this.objectivesCount && objectives) {
      const overall = objectives.getOverallStats(true);
      this.objectivesCount.textContent = `${overall.done}/${overall.total}`;
    }

    this.statusPill.classList.toggle("hidden", !player.isHiding);
    if (player.isHiding) {
      this.statusPill.textContent =
        player.hidingSpot?.kind === "locker"
          ? "HIDING IN LOCKER (HIDE / ACT to exit)"
          : "HIDING IN SHADOWED ALCOVE";
    }

    if (promptText) {
      this.interactPrompt.classList.remove("hidden");
      this.interactPromptText.textContent = promptText;
    } else {
      this.interactPrompt.classList.add("hidden");
    }

    const inDanger = ghostDistance < 175 && !player.isHiding;
    const lowSan = player.sanity < 50;
    const critSan = player.sanity < 30;
    this.fearOverlay.classList.toggle("danger", inDanger || player.health <= 30);
    this.fearOverlay.classList.toggle("sanity-mid", lowSan && !critSan);
    this.fearOverlay.classList.toggle("sanity-high", critSan);
    this.barSanity.classList.toggle("critical", critSan);
    if (this.gameCanvas) {
      const noModal = this.screenInventory.classList.contains("hidden") &&
        (!this.screenObjectives || this.screenObjectives.classList.contains("hidden")) &&
        this.screenNote.classList.contains("hidden") &&
        this.screenPause.classList.contains("hidden") &&
        this.screenSettings.classList.contains("hidden") &&
        this.screenInstructions.classList.contains("hidden") &&
        (!this.screenLevels || this.screenLevels.classList.contains("hidden"));
      this.gameCanvas.classList.toggle("sanity-distort", noModal && lowSan);
      this.gameCanvas.classList.toggle("sanity-panic", noModal && critSan);
    }

    if (this.bossHud) {
      if (boss) {
        this.bossHud.classList.remove("hidden");
        const isStaggered = boss.stunTimer > 0;
        const isEnraged = boss.bossPhase >= 2;
        this.bossHud.classList.toggle("enraged", isEnraged && !isStaggered);
        this.bossHud.classList.toggle("staggered", isStaggered);
        if (this.bossPhasePill) {
          this.bossPhasePill.textContent = isStaggered
            ? `Staggered (${boss.stunTimer.toFixed(1)}s)`
            : isEnraged
              ? "Phase II • Unleashed!"
              : "Phase I • Vault Warden";
        }
        if (this.bossBarFill) {
          const pct = isStaggered ? 35 : Math.max(15, 100 - boss.bossStaggers * 25);
          this.bossBarFill.style.width = `${pct}%`;
        }
      } else {
        this.bossHud.classList.add("hidden");
      }
    }
  }

  triggerCollectionAnimation() {
    const targets = [this.btnHudInventory, this.btnTouchBag, this.objectiveProgress];
    for (const el of targets) {
      if (!el) continue;
      el.classList.remove("collect-pop");
      void el.offsetWidth;
      el.classList.add("collect-pop");
    }
  }

  triggerObjectiveCompleteAnimation() {
    const targets = [this.btnHudObjectives, this.objectiveProgress];
    for (const el of targets) {
      if (!el) continue;
      el.classList.remove("collect-pop");
      void el.offsetWidth;
      el.classList.add("collect-pop");
    }
  }

  renderObjectivesModal(objectives, level, floorIndex = level.floorIndex) {
    if (!this.objectivesList) return;
    this.activeObjFloor = floorIndex;

    const overall = objectives.getOverallStats(true);
    const floorRunStats = objectives.getFloorStats(floorIndex, false);
    const floorSavedStats = objectives.getFloorStats(floorIndex, true);
    if (this.objectivesSummary) {
      this.objectivesSummary.textContent =
        `Active Floor: ${floorRunStats.done}/${floorRunStats.total} • Saved Overall: ${overall.done}/${overall.total} (Wing Record: ${floorSavedStats.done}/10)`;
    }

    if (this.objectivesTabs) {
      this.objectivesTabs.innerHTML = "";
      const summaries = level.getLevelSummaries();
      for (const s of summaries) {
        const stats = objectives.getFloorStats(s.index, true);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "inv-tab" + (this.activeObjFloor === s.index ? " active" : "");
        btn.innerHTML = `<span>L${s.index + 1}</span><span class="inv-tab-count">(${stats.done}/${stats.total})</span>`;
        btn.addEventListener("click", () => {
          this.renderObjectivesModal(objectives, level, s.index);
        });
        this.objectivesTabs.appendChild(btn);
      }
    }

    const list = objectives.getForFloor(this.activeObjFloor);
    this.objectivesList.innerHTML = "";

    for (const obj of list) {
      const card = document.createElement("div");
      const isDone = obj.completed || obj.savedLocally;
      card.className = "objective-card" + (isDone ? " completed" : "");
      const badgeText = obj.completed
        ? "Completed"
        : obj.savedLocally
          ? "Saved"
          : `${obj.current}/${obj.target}`;

      card.innerHTML = `
        <div class="objective-card-head">
          <h3 class="objective-card-title">${obj.title}</h3>
          <span class="objective-card-badge">${badgeText}</span>
        </div>
        <p class="objective-card-desc">${obj.description}</p>
        <div class="objective-card-meta">
          <span class="objective-reward">Reward: ${obj.reward.label}</span>
          <span class="objective-consequence">Effect: ${obj.consequence.label}</span>
        </div>
      `;
      this.objectivesList.appendChild(card);
    }
  }

  renderInventory(inventory, onUseItem, onDropItem = null, onInspectItem = null) {
    const totalCarried = inventory.getTotalCount();
    if (this.invSummary) {
      const booksCount = inventory.getCollectedBooksCount();
      const keysCount = inventory.getCollectedKeysCount();
      this.invSummary.textContent =
        `${totalCarried} ${totalCarried === 1 ? "item" : "items"} carried • Books ${booksCount}/${TOTAL_ANCIENT_BOOKS} • Keys ${keysCount}/${TOTAL_KEYS}`;
    }

    if (this.inventoryTabs) {
      this.inventoryTabs.innerHTML = "";
      for (const cat of ITEM_CATEGORIES) {
        const count = inventory.getCountByCategory(cat.id);
        const tabBtn = document.createElement("button");
        tabBtn.type = "button";
        tabBtn.className = "inv-tab" + (this.activeInvCategory === cat.id ? " active" : "");
        tabBtn.setAttribute("role", "tab");
        tabBtn.setAttribute("aria-selected", this.activeInvCategory === cat.id ? "true" : "false");
        tabBtn.innerHTML = `<span>${cat.label}</span><span class="inv-tab-count">(${count})</span>`;
        tabBtn.addEventListener("click", () => {
          this.activeInvCategory = cat.id;
          this.renderInventory(inventory, onUseItem, onDropItem, onInspectItem);
        });
        this.inventoryTabs.appendChild(tabBtn);
      }
    }

    const items = inventory.getAll(this.activeInvCategory);
    this.inventoryGrid.innerHTML = "";

    if (items.length === 0) {
      const catLabel = ITEM_CATEGORIES.find((c) => c.id === this.activeInvCategory)?.label || "Bag";
      this.inventoryGrid.innerHTML = `<div class="muted">${
        this.activeInvCategory === "all"
          ? "Your satchel is empty."
          : `No ${catLabel.toLowerCase()} collected yet.`
      }</div>`;
      this.inventoryDetail.innerHTML = `<p class="inv-inspect-desc">Search desks, cupboards, alcoves, and aisles for keys, notes, battery cells, puzzle relics, and ancient books.</p>`;
      return;
    }

    if (!this.selectedInvId || !items.some((item) => item.id === this.selectedInvId)) {
      this.selectedInvId = items[0].id;
    }

    const renderDetail = (item) => {
      this.inventoryDetail.innerHTML = "";
      const iconHtml = ITEM_ICONS[item.icon] || ITEM_ICONS.page;
      const statusText =
        item.category === "book"
          ? item.studied
            ? "Book • Studied"
            : `Book • Unstudied (+${item.sanityBonus || 15}% SAN)`
          : item.category;

      const head = document.createElement("div");
      head.className = "inv-inspect-head";
      head.innerHTML = `
        <div class="inv-inspect-icon" aria-hidden="true">${iconHtml}</div>
        <div>
          <h3 class="inv-inspect-title">${item.name}</h3>
          <div class="inv-inspect-tag">${statusText} &bull; x${item.quantity}</div>
        </div>
      `;

      const desc = document.createElement("p");
      desc.className = "inv-inspect-desc";
      desc.textContent = item.description;

      const btnWrap = document.createElement("div");
      btnWrap.className = "inv-action-bar";

      if (onInspectItem && item.inspectText) {
        const inspectBtn = document.createElement("button");
        inspectBtn.type = "button";
        inspectBtn.className = "menu-btn gothic-btn small";
        inspectBtn.textContent = "Inspect";
        inspectBtn.addEventListener("click", () => {
          onInspectItem(item.id);
        });
        btnWrap.appendChild(inspectBtn);
      }

      if (item.usable) {
        const useBtn = document.createElement("button");
        useBtn.type = "button";
        useBtn.className = "menu-btn gothic-btn primary small";
        useBtn.textContent =
          item.category === "book" && item.studied
            ? "Read Tome"
            : item.useLabel || "Use";
        useBtn.addEventListener("click", () => {
          onUseItem(item.id);
          if (!this.screenInventory.classList.contains("hidden")) {
            this.renderInventory(inventory, onUseItem, onDropItem, onInspectItem);
          }
        });
        btnWrap.appendChild(useBtn);
      }

      if (onDropItem && item.droppable !== false) {
        const dropBtn = document.createElement("button");
        dropBtn.type = "button";
        dropBtn.className = "menu-btn gothic-btn danger small";
        dropBtn.textContent = "Drop";
        dropBtn.addEventListener("click", () => {
          onDropItem(item.id);
        });
        btnWrap.appendChild(dropBtn);
      }

      this.inventoryDetail.append(head, desc, btnWrap);
    };

    for (const item of items) {
      const iconHtml = ITEM_ICONS[item.icon] || ITEM_ICONS.page;
      const isNew = inventory.recentlyCollectedId === item.id;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className =
        "inv-slot" +
        (item.id === this.selectedInvId ? " selected" : "") +
        (isNew ? " is-new" : "");
      btn.innerHTML = `
        <div class="inv-slot-top">
          <span class="inv-slot-icon" aria-hidden="true">${iconHtml}</span>
          ${isNew ? `<span class="inv-slot-new">NEW</span>` : `<span class="inv-slot-qty">x${item.quantity}</span>`}
        </div>
        <div class="inv-slot-name">${item.name}</div>
        <div class="inv-slot-meta">
          <span class="inv-slot-cat">${item.category}</span>
          ${isNew ? `<span class="inv-slot-qty">x${item.quantity}</span>` : ""}
        </div>
      `;
      btn.addEventListener("click", () => {
        this.selectedInvId = item.id;
        inventory.clearRecentlyCollected();
        for (const el of this.inventoryGrid.children) {
          el.classList.remove("selected", "is-new");
        }
        btn.classList.add("selected");
        renderDetail(item);
      });
      this.inventoryGrid.appendChild(btn);
    }

    const activeItem = items.find((i) => i.id === this.selectedInvId) || items[0];
    renderDetail(activeItem);
  }

  showNote(title, body, onClose) {
    this.noteTitle.textContent = title;
    this.noteBody.textContent = body;
    this.screenNote.classList.remove("hidden");
    this._onNoteClose = onClose;
  }

  hideNote() {
    if (this.screenNote.classList.contains("hidden")) return;
    this.screenNote.classList.add("hidden");
    if (this._onNoteClose) {
      const cb = this._onNoteClose;
      this._onNoteClose = null;
      cb();
    }
  }

  stopCinematic() {
    if (this._cinemaRaf) {
      cancelAnimationFrame(this._cinemaRaf);
      this._cinemaRaf = null;
    }
    if (this._cinemaTimer) {
      clearInterval(this._cinemaTimer);
      this._cinemaTimer = null;
    }
    if (this._cinemaKeyHandler) {
      window.removeEventListener("keydown", this._cinemaKeyHandler);
      this._cinemaKeyHandler = null;
    }
    this._cinemaSkipFn = null;
  }

  skipCinematic() {
    if (this._cinemaSkipFn) {
      this._cinemaSkipFn();
    }
  }

  playCinematicEnding(endingId, onComplete) {
    if (!this.screenCinematic || !this.cinematicCanvas) {
      if (onComplete) onComplete();
      return;
    }

    const SCRIPTS = {
      normal: {
        tag: "Ending I • Normal Escape",
        accent: "#f0cf65",
        beats: [
          "The iron Courtyard Gate groans apart. Cold midnight rain lashes your face as you stumble across the threshold.",
          "Behind you, heavy iron footsteps shake the vestibule. A crimson lantern slams violently against barred glass.",
          "The gate holds—barely. Inside, faint silhouettes glide back between endless towering stacks.",
          "You escaped with your life, yet the curfew curse inside Hunted Library still awaits the next victim."
        ]
      },
      sacrifice: {
        tag: "Ending II • The Sacrifice",
        accent: "#ff9b54",
        beats: [
          "Instead of fleeing into the rain, you turn back toward the burning crimson gaze inside the Sanctuary hall.",
          "You drive your flashlight beam into the Binding Brazier. Golden chains erupt from the obsidian flagstones.",
          "Your lantern's final spark engulfs The Archive Keeper—turning rage and curse into silent drifting ash.",
          "At first dawn, every trapped soul walks free through the open gate, while one gentle ember guards the Vault."
        ]
      },
      secret_truth: {
        tag: "Ending III • The Secret Truth",
        accent: "#8fe3ff",
        beats: [
          "Uniting all five Forbidden Volumes before the Courtyard Gate, you speak the forgotten Architect's true name.",
          "The black Obsidian Seal shatters into silver dust. The Archive Keeper lowers his lantern and bows his head.",
          "Across all four wings, weeping readers and shadowed scholars dissolve peacefully into starlit rain.",
          "The 1894 curse breaks at its root—and you walk into clearing dawn carrying the Library's true history."
        ]
      }
    };

    const script = SCRIPTS[endingId] || SCRIPTS.normal;
    let beatIdx = 0;

    this.stopCinematic();
    this.hud.classList.add("hidden");
    this.screenTitle.classList.add("hidden");
    this.screenEnd.classList.add("hidden");
    this.clearCanvasDistortion();
    this.screenCinematic.classList.remove("hidden");

    const finish = () => {
      this.stopCinematic();
      this.screenCinematic.classList.add("hidden");
      if (onComplete) onComplete();
    };

    const syncBeat = () => {
      this.cinematicEndingTag.textContent = `${script.tag} (${beatIdx + 1}/${script.beats.length})`;
      this.cinematicCaption.textContent = script.beats[beatIdx];
      this.cinematicProgressFill.style.width = `${((beatIdx + 1) / script.beats.length) * 100}%`;
      this.btnCinematicNext.textContent =
        beatIdx + 1 >= script.beats.length ? "Continue" : "Next";
    };

    const startAutoTimer = () => {
      if (this._cinemaTimer) clearInterval(this._cinemaTimer);
      this._cinemaTimer = setInterval(() => {
        advance(false);
      }, 4200);
    };

    const advance = (manual = false) => {
      if (beatIdx + 1 < script.beats.length) {
        beatIdx += 1;
        syncBeat();
        if (manual) startAutoTimer();
      } else {
        finish();
      }
    };

    this._cinemaSkipFn = finish;
    this.btnCinematicNext.onclick = () => advance(true);
    this.btnCinematicSkip.onclick = finish;
    this._cinemaKeyHandler = (e) => {
      if (e.code === "Escape") {
        e.preventDefault();
        finish();
      } else if (e.code === "Space" || e.code === "Enter") {
        e.preventDefault();
        advance(true);
      }
    };
    window.addEventListener("keydown", this._cinemaKeyHandler);
    syncBeat();
    startAutoTimer();

    const ctx = this.cinematicCanvas.getContext("2d", { alpha: false });
    const rain = Array.from({ length: 36 }, (_, i) => ({
      x: (i * 97) % 960,
      y: (i * 43) % 540,
      spd: 240 + (i % 5) * 40
    }));

    const startTs = performance.now();
    const renderFrame = (now) => {
      const elapsed = (now - startTs) / 1000;
      const rect = this.cinematicCanvas.getBoundingClientRect();
      const targetW = Math.min(960, Math.max(480, Math.round(rect.width || 960)));
      const targetH = Math.min(540, Math.max(270, Math.round(rect.height || 540)));
      if (this.cinematicCanvas.width !== targetW || this.cinematicCanvas.height !== targetH) {
        this.cinematicCanvas.width = targetW;
        this.cinematicCanvas.height = targetH;
      }
      const w = this.cinematicCanvas.width;
      const h = this.cinematicCanvas.height;

      ctx.fillStyle = "#040308";
      ctx.fillRect(0, 0, w, h);

      // Center atmospheric glow by ending type
      const cx = w * 0.5;
      const cy = h * 0.42;
      const g = ctx.createRadialGradient(cx, cy, 12, cx, cy, Math.max(w, h) * 0.45);
      if (endingId === "secret_truth") {
        g.addColorStop(0, "rgba(110, 200, 248, 0.36)");
        g.addColorStop(0.55, "rgba(214, 168, 90, 0.14)");
      } else if (endingId === "sacrifice") {
        g.addColorStop(0, "rgba(246, 138, 56, 0.42)");
        g.addColorStop(0.55, "rgba(168, 28, 46, 0.18)");
      } else {
        g.addColorStop(0, "rgba(182, 34, 48, 0.32)");
        g.addColorStop(0.55, "rgba(68, 74, 96, 0.16)");
      }
      g.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      // Silhouetted gothic archway bars
      ctx.strokeStyle = "rgba(38, 34, 46, 0.9)";
      ctx.lineWidth = 5;
      for (let bx = cx - 80; bx <= cx + 80; bx += 20) {
        ctx.beginPath();
        ctx.moveTo(bx, cy - 95);
        ctx.lineTo(bx, cy + 75);
        ctx.stroke();
      }

      // Unique ending centerpiece
      if (endingId === "secret_truth") {
        for (let b = 0; b < 5; b++) {
          const ang = elapsed * 0.8 + (Math.PI * 2 * b) / 5;
          const bx = cx + Math.cos(ang) * 76;
          const by = cy - 10 + Math.sin(ang) * 32;
          ctx.fillStyle = "#8fe3ff";
          ctx.fillRect(bx - 6, by - 8, 12, 16);
          ctx.strokeStyle = "#f0cf65";
          ctx.lineWidth = 1.5;
          ctx.strokeRect(bx - 6, by - 8, 12, 16);
        }
      } else if (endingId === "sacrifice") {
        const pulse = 18 + Math.sin(elapsed * 5) * 5;
        ctx.fillStyle = "rgba(255, 198, 96, 0.85)";
        ctx.beginPath();
        ctx.arc(cx, cy - 10, pulse, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const sway = Math.sin(elapsed * 2.5) * 6;
        ctx.fillStyle = "rgba(240, 82, 42, 0.85)";
        ctx.beginPath();
        ctx.arc(cx + sway, cy - 8, 12, 0, Math.PI * 2);
        ctx.fill();
      }

      // Drifting rain / embers
      ctx.strokeStyle = endingId === "sacrifice" ? "rgba(255, 188, 96, 0.35)" : "rgba(176, 196, 224, 0.25)";
      ctx.lineWidth = 1.2;
      for (const r of rain) {
        const ry = (r.y + elapsed * r.spd) % h;
        const rx = (r.x + elapsed * 32) % w;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 3, ry + 10);
        ctx.stroke();
      }

      this._cinemaRaf = requestAnimationFrame(renderFrame);
    };
    this._cinemaRaf = requestAnimationFrame(renderFrame);
  }

  showEndScreen(victory, message, hasCheckpoint = false, stats = null) {
    this.stopCinematic();
    if (this.screenCinematic) this.screenCinematic.classList.add("hidden");
    if (this.bossHud) this.bossHud.classList.add("hidden");
    this.hud.classList.add("hidden");
    this.clearCanvasDistortion();

    const TITLES = {
      normal: "Normal Escape",
      sacrifice: "The Sacrifice of Light",
      secret_truth: "The Secret Truth Uncovered"
    };
    const BADGES = {
      normal: "Ending I • Normal Escape",
      sacrifice: "Ending II • Sacrifice",
      secret_truth: "Ending III • Secret Truth"
    };

    const endingId = stats?.endingId;
    if (this.endPanel) {
      this.endPanel.classList.toggle("end-victory", Boolean(victory));
      this.endPanel.classList.toggle("end-defeat", !victory);
    }
    if (this.endBadge) {
      if (victory && endingId) {
        this.endBadge.textContent = `${BADGES[endingId] || "Victory"} (${stats.endingsDiscovered || 1}/3 Endings)`;
        this.endBadge.classList.remove("hidden");
      } else {
        this.endBadge.textContent = "Expedition Fallen";
        this.endBadge.classList.remove("hidden");
      }
    }

    this.endTitle.textContent = victory ? (TITLES[endingId] || "You Escaped the Library") : "Claimed by the Stacks";
    this.endMessage.textContent = message;

    if (this.endStats && stats) {
      this.endStats.classList.remove("hidden");
      this.endStats.innerHTML = `
        <div class="end-stat-box">Chapter<strong>${stats.levelName || "-"}</strong></div>
        <div class="end-stat-box">Ancient Books<strong>${stats.booksCollected ?? 0} / ${stats.totalBooks ?? 5}</strong></div>
        <div class="end-stat-box">Objectives<strong>${stats.objectivesDone ?? 0} / ${stats.objectivesTotal ?? 40}</strong></div>
        <div class="end-stat-box">Puzzles Solved<strong>${stats.puzzlesSolved ?? 0} / 10</strong></div>
      `;
    } else if (this.endStats) {
      this.endStats.classList.add("hidden");
    }

    const retryBtn = document.getElementById("btn-end-retry");
    if (retryBtn) {
      retryBtn.textContent = victory ? "Play Again" : hasCheckpoint ? "Retry Checkpoint" : "Try Again";
    }
    this.screenEnd.classList.remove("hidden");
  }

  toast(message) {
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = message;
    this.toastContainer.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, 2800);
  }
}
