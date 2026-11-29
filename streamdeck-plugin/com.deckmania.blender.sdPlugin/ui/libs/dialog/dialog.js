/**
 * SPDX-License-Identifier: GPL-3.0-or-later
 *
 * DeckMania - Stream Deck integration for Blender
 * Copyright (C) 2024-2026 Igor Kekeljevic, Nikola Vasiljevski
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
 */

const debug = true;

let isLoaded = false;
let dia_wrap_items = null;
let dia_wrap_status = null;
let dia_item_active = {};
let gui_item_drag = null;
let guiDialog_item_clipboard = null;
let dia_drag_item = null;
let dia_drag_ignorePlaceholders = [];
let dia_menu = null;


/**
 * Create placeholder element
 */
function createPlaceholder(box, isSingle = false) {
    const placeholder = document.createElement('div');
    placeholder.className = 'placeholder';
    placeholder.dataset.placeholder = 'true';
    if (isSingle) placeholder.classList.add('placeholderSingle');
    setPlaceholderEvents(placeholder);
    const box_id = box.id;
    const count_placeholders = box.querySelectorAll('.placeholder').length;
    placeholder_id = `${box_id}_placeholder_${count_placeholders}`;
    placeholder.id = placeholder_id;

    let hiddenType = document.createElement("input");
    hiddenType.type = "hidden";
    hiddenType.id = placeholder_id+"_type";
    hiddenType.value = "placeholder";
    placeholder.appendChild(hiddenType);

  return placeholder;
}

function setPlaceholderEvents(placeholder){
    placeholder.addEventListener('dragover', e => {
        e.preventDefault();
        if (dia_drag_ignorePlaceholders.includes(placeholder)) {
            e.dataTransfer.dropEffect = 'none';
            return;
        }
        placeholder.classList.add('hover');
    });

    placeholder.addEventListener('dragleave', () => {
        placeholder.classList.remove('hover');
    });

    placeholder.addEventListener('drop', e => {
        if (debug) console.log('Item dropped:', dia_drag_item);
        e.preventDefault();
        placeholder.classList.remove('hover');
        
        if (dia_drag_ignorePlaceholders.includes(placeholder)) return;
        if (!dia_drag_item || !placeholder.parentElement) return;

        placeholder.parentElement.insertBefore(dia_drag_item, placeholder);
                
        payload = {
            "operator":"MAKE_PLACEHOLDERS",
            "save":true
        }
        guiDialog_operators(payload);
    });

    placeholder.addEventListener('mouseover', e => {
      placeholder.classList.add('hover');
      e.stopPropagation();
    });

    placeholder.addEventListener('mouseout', e => {
      placeholder.classList.remove('hover');
      e.stopPropagation();
    });

    placeholder.addEventListener('click', e => {
        dia_menu_close();
        setActive(placeholder);
        e.stopPropagation();
    });
}

/**
 * Prepare placeholders
 */
function makePlaceholders() {
    if (debug) console.log('Make Placehoders');
    document.querySelectorAll('.box').forEach(box => {
        box.querySelectorAll('.placeholder').forEach(ph => ph.remove());
        const children = Array.from(box.children).filter(child => child.classList.contains('item'));
        if (children.length === 0) {
            box.appendChild(createPlaceholder(box, true));
        } else {
            children.forEach(child => box.insertBefore(createPlaceholder(box), child));
            box.appendChild(createPlaceholder(box));
        }
    });
}




 
function readConfig(){
    dia_wrap_items = document.getElementById("dia_wrap_items");
    dia_wrap_status =  document.getElementById("dia_wrap_status");
    dia_wrap_status.innerHTML="";
    initDiaMenu();
    const config_el = querySelectorAllShadows('textarea', document.getElementById("config"))[0];
    let config_value = config_el.value;
    guiDialog_loadSettings(dia_wrap_items, config_value);
    isLoaded = true;
    payload = {
        "operator":"INFO",
        "text":"Right click on the frame to begin adding dialog elements..."
    }
    guiDialog_operators(payload);// Set info
}
window.addEventListener('load', function() {
    setTimeout(readConfig, 100);
});






