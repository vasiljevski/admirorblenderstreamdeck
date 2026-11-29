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

let pie_config_field, pie_diagram_wrap, pie_diagram_title, slots_data, pie_clipboard;
let pie_slot_active = null;
let pie_item_active = null;
let dragged_item = null;
let pie_editor = null;
let pie_menu = null;

function pie_slot_deselect() {
    if(debug) console.log("PIE > Deselect");
    const allSlots = pie_diagram_wrap.querySelectorAll('.slot');
    allSlots.forEach(s => s.classList.remove('active'));
    const allItems = pie_diagram_wrap.querySelectorAll('.item');
    allItems.forEach(i => i.classList.remove('active'));
    pie_slot_active = null;
    pie_item_active = null;
}

/*
Set active slot
*/
function pie_slot_active_set(slot) {

    // Slot
    const allSlots = pie_diagram_wrap.querySelectorAll('.slot');
    allSlots.forEach(s => s.classList.remove('active'));
    slot.classList.add('active');
    pie_slot_active = slot;
    if (debug) console.log("PIE > Set active slot:", pie_slot_active.id);
    
    const item = slot.querySelector('.item');
    // Item
    if (item) {   
        const allItems = pie_diagram_wrap.querySelectorAll('.item');
        allItems.forEach(i => i.classList.remove('active'));
        item.classList.add('active');
        pie_editor_open(item);
        pie_item_active = item;
        if (debug) console.log("PIE > Set active item:", pie_item_active.id);
    }else{
        pie_item_active = null;
    }
}


/*
Create the slot DOM layout (fixed 9 positions)
*/
function pie_slots_make() {
    const pie_title = querySelectorAllShadows('textarea', document.getElementById("pie_title") )[0];
    let html = `
        <!-- Row 1 -->
        <div style="grid-column: 4 / span 3; grid-row: 1;" class="slot" id="pie_slot_placeholder_4"></div>

        <!-- Row 2 -->
        <div style="grid-column: 2 / span 3; grid-row: 2;" class="slot" id="pie_slot_placeholder_5"></div>
        <div style="grid-column: 6 / span 3; grid-row: 2;" class="slot" id="pie_slot_placeholder_6"></div>

        <!-- Row 3 -->
        <div style="grid-column: 1 / span 3; grid-row: 3;" class="slot" id="pie_slot_placeholder_1"></div>
        <div style="grid-column: 4 / span 3; grid-row: 3;" class="pie_title">${pie_title.value}</div>
        <div style="grid-column: 7 / span 3; grid-row: 3;" class="slot" id="pie_slot_placeholder_2"></div>

        <!-- Row 4 -->
        <div style="grid-column: 2 / span 3; grid-row: 4;" class="slot" id="pie_slot_placeholder_7"></div>
        <div style="grid-column: 6 / span 3; grid-row: 4;" class="slot" id="pie_slot_placeholder_8"></div>

        <!-- Row 5 -->
        <div style="grid-column: 4 / span 3; grid-row: 5;" class="slot" id="pie_slot_placeholder_3"></div>
    `;

    pie_diagram_wrap.innerHTML = html;

    pie_diagram_title = pie_diagram_wrap.querySelector('.pie_title');
    pie_title.addEventListener('input', (event) => {
        pie_diagram_title.innerHTML = event.target.value;
    });

    const slots = pie_diagram_wrap.querySelectorAll('.slot');
    slots.forEach(slot => {
        slot.addEventListener('mouseenter', () => slot.classList.add('hover'));
        slot.addEventListener('mouseleave', () => slot.classList.remove('hover'));
        slot.addEventListener('dragenter', () => slot.classList.add('hover'));
        slot.addEventListener('dragleave', () => slot.classList.remove('hover'));

        // Enable drop
        slot.addEventListener('dragover', e => {
            e.preventDefault();
            slot.classList.add('dragover');
        });

        slot.addEventListener('dragleave', () => {
            slot.classList.remove('dragover');
        });

        slot.addEventListener('drop', () => {
            slot.classList.remove('dragover');
            if (!dragged_item) return;

            const existing = slot.querySelector('.item');

            if (existing && existing !== dragged_item) {
                // Swap slots
                const from_parent = dragged_item.parentElement;
                slot.replaceChild(dragged_item, existing);
                from_parent.appendChild(existing);
                if (debug) console.log("PIE > Swapped items:", dragged_item.id, "<->", existing.id);
            } else {
                // Move to empty
                if (dragged_item.parentElement) {
                    dragged_item.parentElement.innerHTML = '';
                }
                slot.innerHTML = '';
                slot.appendChild(dragged_item);
                if (debug) console.log("PIE > Moved item to:", slot.id);
            }
            pie_slot_active_set(slot);
            config_from_html();
        });

        // Click select fallback
        slot.addEventListener('click', () => {
            pie_slot_active_set(slot);
        });
    });
}


function pie_slot_item_paste(){
    if(!pie_slot_active){
        if (debug) console.warn("PIE > Error: Missing active slot!");
        return;
    } 
    clipboard_paste().then((config_data) => {
        const is_config_data_valid = pie_validateRoot(config_data);
        if (is_config_data_valid) {
            console.log("Pasted data is ready:", config_data);
            const item = Object.keys(config_data)[0];
            const type = config_data[item].type;
            if(type && type!=="btn"){
                console.warn("PIE > Paste operation failed: Only button type supported!");
                return;
            }
            const params = config_data[item].params;
            let icon = params.icon;
            console.log("$$$$$$$$$$$$$$$$$$$$$$$$$", icon);
            if(icon === "") icon = 'NONE';
            const slotData = {
                "placeholder_id":pie_slot_active.id,
                "data":{
                    "id":Date.now().toString(),
                    "name":params.text,
                    "script":params.script,
                    "icon":icon
                }
            }
            pie_item_make(slotData, true, true);
        }
    }).catch(error => {
        console.warn("Paste operation failed:", error);
    });                
    
}


function pie_slot_item_copy(item){
    if(!item || item == null){
        if(debug) console.log(`PIE > Error: Cannot copy item. Item is missing!`);
        return;
    }
    
    const item_id = item.id;
    const item_params = JSON.parse(document.getElementById(item_id+"_data").value);
    let config_data = {};
    config_data[item_id] = {};
    config_data[item_id]["type"] = "btn";
    config_data[item_id]["params"] = {};
    config_data[item_id]["params"]["text"] = item_params.name;
    config_data[item_id]["params"]["icon"] = item_params.icon;
    config_data[item_id]["params"]["script"] = item_params.script;
    clipboard_copy(config_data);

}


function pie_slot_item_remove(item){
    if(!item || item == null){
        if(debug) console.log(`PIE > Error: Cannot remove item. Item is missing!`);
        return;
    }
    item.remove();
    config_from_html();
    pie_slot_active_set(pie_slot_active);
    pie_editor_close();
}


function pie_item_events(item){
    // Hover & click
    item.addEventListener('mouseenter', () => item.classList.add('hover'));
    item.addEventListener('mouseleave', () => item.classList.remove('hover'));
    item.addEventListener('dragenter', () => item.classList.add('hover'));
    item.addEventListener('dragleave', () => item.classList.remove('hover'));
    
    // Drag events
    item.addEventListener('dragstart', (e) => {
        dragged_item = item;
        item.classList.add('dragging');
        e.dataTransfer.setData("text/plain", item.id);
        pie_slot_active_set(item.parentElement);
    });

    item.addEventListener('dragend', () => {
        item.classList.remove('dragging');
        dragged_item = null;
    });

}


function pie_item_make(slotData, slotSelect=false, save=false){

    if (debug) console.log(`PIE > Make item: `, slotData);

    if (!slotData.hasOwnProperty("data") || !slotData.hasOwnProperty("placeholder_id")){
        if (debug) console.log("PIE > Make Slots Error: Incomplete slot data!");
        return;
    }

    if (!slotData.data || typeof slotData.data !== "object" || Object.keys(slotData.data).length === 0) {
        if (debug) console.log("PIE > Empty slot value:", slotData.data);
        return;
    }

    let item_data = slotData.data;

    if (!item_data.id || !item_data.name) {
        if (debug) console.warn("PIE > Parsed slot value incomplete:", item_data);
        return;
    }

    const item = document.createElement('div');
    item.classList.add('item');
    item.id = item_data.id;
    item.setAttribute('draggable', 'true');

    let icon_url;
    for (const icon of iconsList) {
        if (icon.name==item_data.icon && icon.name != 'NONE'){
            icon_url = icon.icon;
        }
    }
    if(icon_url){
        item.style.backgroundImage = `url(${icon_url})`;
        item.classList.add('icon');
    }

    const slot_label = document.createElement('span');
    slot_label.classList.add('label');
    slot_label.innerHTML = item_data.name;
    item.appendChild(slot_label);

    const slot_hidden = document.createElement('input');
    slot_hidden.type = "hidden";
    slot_hidden.id = `${item_data.id}_data`;
    slot_hidden.value = JSON.stringify(slotData.data);
    item.appendChild(slot_hidden);

    // Insert into correct slot
    const slot = document.getElementById(slotData.placeholder_id);
    if (!slot) console.warn("PIE > Placeholder not found:", slotData.placeholder_id);

    slot.innerHTML = '';
    slot.appendChild(item);

    pie_item_events(item);
    
    if(slotSelect) pie_slot_active_set(slot);
    if(save) config_from_html();

}



/*
Create and insert items into slots
*/
function pie_items_make() {
    for (const slotData of slots_data) {
        pie_item_make(slotData);
    }
}


/*
Initialize system
*/
function init() {
    pie_diagram_wrap = document.getElementById("pie_diagram_wrap");
    pie_slot_edit_wrap = document.getElementById("pie_slot_edit_wrap");

    pie_slots_make();

    pie_config_field = querySelectorAllShadows('input', document.getElementById("config"))[0];
    if(debug) console.log(`PIE > Init: ${pie_config_field.value}`);

    if (pie_config_field.value) slots_data = JSON.parse(pie_config_field.value);
    
    if(slots_data){
        pie_items_make();
    }

    pie_menu_init();

    document.addEventListener('click', function (event) {
        if(
            !event.target.classList.contains('item') &&
            !event.target.classList.contains('slot')
        ){
            pie_slot_deselect();
        }
    });

    

}

// Initialize on load
window.addEventListener('load', () => {
    setTimeout(init, 100);
});


function pie_validateRoot(config_data) {
    const ALLOWED_TYPES = ["btn"];
    if (typeof config_data !== 'object' || config_data === null) {
        console.error("[ROOT VALIDATION FAILURE] Expected an object.");
        return false;
    }
    const rootId = Object.keys(config_data)[0];
    if (!rootId) {
        console.error("[ROOT VALIDATION FAILURE] Configuration object is empty.");
        return false;
    }
    const rootItem = config_data[rootId];
    if (typeof rootItem !== 'object' || rootItem === null) {
        console.error(`[ROOT VALIDATION FAILURE] ID: ${rootId}. Value must be an object.`);
        return false;
    }
    if (!rootItem.hasOwnProperty('type')) {
        console.error(`[ROOT VALIDATION FAILURE] ID: ${rootId}. Missing mandatory key 'type'.`);
        return false;
    }
    if (!ALLOWED_TYPES.includes(rootItem.type)) {
        console.error(`[ROOT VALIDATION FAILURE] ID: ${rootId}. Type '${rootItem.type}' is not allowed.`);
        return false;
    }
    if (!rootItem.hasOwnProperty('params')) {
        console.error(`[ROOT VALIDATION FAILURE] ID: ${rootId}. Missing mandatory key 'params'.`);
        return false;
    }
    if (typeof rootItem.params !== 'object' || rootItem.params === null) {
        console.error(`[ROOT VALIDATION FAILURE] ID: ${rootId}. 'params' must be an object.`);
        return false;
    }
    return true;
}