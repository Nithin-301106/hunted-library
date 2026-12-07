/**
 * Manages DOM HUD updates, modals, inventory drawer, lore notes, and notifications.
 */
export class UIManager {
  constructor() {
    this.hud = document.getElementById("hud");
    this.fearOverlay = document.getElementById("fear-overlay");

    this.barHealth = document.getElementById("bar-health");
    this.barSanity = document.getElementById("bar-sanity");
    this.barStamina = document.getElementById("bar-stamina");
    this.barBattery = document.getElementById("bar-battery");
    this.batteryPct = document.getElementById("battery-pct");

    this.floorBadge = document.getElementById("floor-badge");
    this.objectiveBanner = document.getElementById("objective-banner");
    this.inventoryCount = document.getElementById("inventory-count");
    this.btnAudio = document.getElementById("btn-hud-audio");

    this.statusPill = document.getElementById("status-pill");
    this.interactPrompt = document.getElementById("interact-prompt");
    this.interactPromptText = document.getElementById("interact-prompt-text");
    this.toastContainer = document.getElementById("toast-container");

    this.screenTitle = document.getElementById("screen-title");
    this.screenSettings = document.getElementById("screen-settings");
    this.screenInstructions = document.getElementById("screen-instructions");
    this.screenExit = document.getElementById("screen-exit");
    this.screenPause = document.getElementById("screen-pause");
    this.screenInventory = document.getElementById("screen-inventory");
    this.screenNote = document.getElementById("screen-note");
    this.screenEnd = document.getElementById("screen-end");

    this.touchControls = document.getElementById("touch-controls");
    this.btnTouchSprint = document.getElementById("btn-touch-sprint");
    this.btnTouchFlashlight = document.getElementById("btn-touch-flashlight");
    this.btnTouchHide = document.getElementById("btn-touch-hide");
    this.menuStatusMsg = document.getElementById("menu-status-msg");

    this.inventoryGrid = document.getElementById("inventory-grid");
    this.inventoryDetail = document.getElementById("inventory-detail");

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
    this.hud.classList.add("hidden");
    this.screenSettings.classList.add("hidden");
    this.screenInstructions.classList.add("hidden");
    this.screenExit.classList.add("hidden");
    this.screenPause.classList.add("hidden");
    this.screenInventory.classList.add("hidden");
    this.screenNote.classList.add("hidden");
    this.screenEnd.classList.add("hidden");
    this.screenTitle.classList.remove("hidden");
    this.setMenuStatus("");
  }

  setSettingsVisible(visible) {
    this.screenSettings.classList.toggle("hidden", !visible);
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

  showHUD() {
    this.screenTitle.classList.add("hidden");
    this.screenSettings.classList.add("hidden");
    this.screenInstructions.classList.add("hidden");
    this.screenExit.classList.add("hidden");
    this.screenPause.classList.add("hidden");
    this.screenInventory.classList.add("hidden");
    this.screenNote.classList.add("hidden");
    this.screenEnd.classList.add("hidden");
    this.hud.classList.remove("hidden");
  }

  setPauseVisible(visible) {
    this.screenPause.classList.toggle("hidden", !visible);
  }

  setInventoryVisible(visible) {
    this.screenInventory.classList.toggle("hidden", !visible);
  }

  setAudioLabel(muted) {
    this.btnAudio.textContent = muted ? "Sound: Off" : "Sound: On";
  }

  updateHUD(player, level, inventory, ghostDistance, promptText, canHideNearby = false) {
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
    this.objectiveBanner.textContent = level.doorUnlocked
      ? `Door unlocked — head to the ${level.currentDef.door.label}`
      : level.currentDef.objective;
    this.inventoryCount.textContent = String(inventory.getTotalCount());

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
    this.fearOverlay.classList.toggle("danger", inDanger || player.health <= 30);
  }

  renderInventory(inventory, onUseItem, onDropItem = null) {
    const items = inventory.getAll();
    this.inventoryGrid.innerHTML = "";

    if (items.length === 0) {
      this.inventoryGrid.innerHTML = `<div class="muted">Your satchel is empty.</div>`;
      this.inventoryDetail.textContent = "Search bookshelves, cupboards, and desks for pages, bells, and battery cells.";
      return;
    }

    let selectedId = items[0].id;
    const renderDetail = (item) => {
      this.inventoryDetail.innerHTML = "";
      const text = document.createElement("span");
      text.textContent = `${item.name}: ${item.description}`;
      this.inventoryDetail.appendChild(text);

      const btnWrap = document.createElement("div");
      btnWrap.style.display = "flex";
      btnWrap.style.gap = "8px";
      btnWrap.style.flexShrink = "0";

      if (item.usable) {
        const useBtn = document.createElement("button");
        useBtn.type = "button";
        useBtn.className = "menu-btn primary";
        useBtn.textContent = "Use";
        useBtn.addEventListener("click", () => {
          onUseItem(item.id);
          this.renderInventory(inventory, onUseItem, onDropItem);
        });
        btnWrap.appendChild(useBtn);
      }

      if (onDropItem && item.droppable !== false) {
        const dropBtn = document.createElement("button");
        dropBtn.type = "button";
        dropBtn.className = "menu-btn gothic-btn small";
        dropBtn.textContent = "Drop";
        dropBtn.addEventListener("click", () => {
          onDropItem(item.id);
        });
        btnWrap.appendChild(dropBtn);
      }

      if (btnWrap.children.length > 0) {
        this.inventoryDetail.appendChild(btnWrap);
      }
    };

    for (const item of items) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "inv-slot" + (item.id === selectedId ? " selected" : "");
      btn.innerHTML = `
        <div class="inv-slot-name">${item.name}</div>
        <div class="inv-slot-qty">x${item.quantity}</div>
      `;
      btn.addEventListener("click", () => {
        selectedId = item.id;
        for (const el of this.inventoryGrid.children) {
          el.classList.remove("selected");
        }
        btn.classList.add("selected");
        renderDetail(item);
      });
      this.inventoryGrid.appendChild(btn);
    }

    renderDetail(items[0]);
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

  showEndScreen(victory, message) {
    this.hud.classList.add("hidden");
    this.endTitle.textContent = victory ? "You Escaped the Library" : "Claimed by the Stacks";
    this.endMessage.textContent = message;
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
