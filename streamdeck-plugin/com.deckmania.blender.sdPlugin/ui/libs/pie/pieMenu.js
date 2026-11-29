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

const pie_menu_config=[
    {
        "edit":{
            "type":"item",
            "class":"edit",
            "text":"Edit",
            "hotkey":"Double Click"
        }
    },
    {
        "add":{
            "type":"item",
            "class":"add",
            "text":"Add",
            "hotkey":"Shift+A"
        }
    },
    {
        "copy":{
            "type":"item",
            "class":"copy",
            "text":"Copy",
            "hotkey":"Shift+C"
        }
    },
    {
        "paste":{
            "type":"item",
            "class":"paste",
            "text":"Paste",
            "hotkey":"Shift+V"
        }
    },
    {
        "copyPaste_hr":{
            "type":"hr",
            "class":"hr"
        }
    },
    {
        "remove":{
            "type":"item",
            "class":"remove",
            "text":"Remove",
            "hotkey":"Del"
        }
    }
];


function pie_menu_close(){
    if (debug) console.log("Dialog menu close");
    pie_menu.style.visibility = "hidden";
}


function pie_menu_click(key) {
    if (debug) console.log("Pie menu clicked:", key);
    if(!pie_slot_active){
        if (debug) console.warn("PIE > Error: Missing active slot!");
        return;
    } 
    switch (key) {
        case "edit":
            pie_editor_open(pie_item_active, true);
            break;
        case "add":
            slotData = {
                "placeholder_id":pie_slot_active.id,
                "data":{
                    "id":Date.now().toString(),
                    "name":`Operator ${pie_slot_active.id.match(/_(\d+)(?!.*\d)/)?.[1]}`,
                    "script":"",
                    "icon":"NONE"
                }
            }
            pie_item_make(slotData, true);
            break;
        case "copy":
            pie_slot_item_copy(pie_item_active);
            break;
        case "paste":
            pie_slot_item_paste();
            break;
        case "remove":
            pie_slot_item_remove(pie_item_active);
            break;

    }
    
}


function pie_menu_make(){

    pie_menu.style.visibility = "hidden";

    pie_menu_config.forEach(item => {
        const key = Object.keys(item)[0]; // e.g., "add_title"
        const config = item[key];         // e.g., {type:..., class:..., text:...}

        const div = document.createElement("div");
        div.id = `pie_menu_${key}`;
        div.classList.add(config.type);   // class from "type"
        div.classList.add(config.class);  // class from "class"

        const table = document.createElement("table");
        table.style.width = "100%";
        div.appendChild(table);
        const tr = document.createElement("tr");
        table.appendChild(tr);
        const td1 = document.createElement("td");
        tr.appendChild(td1);
        const td2 = document.createElement("td");
        td2.classList.add("hotkey");
        tr.appendChild(td2);

        if (config.text) {
            td1.innerText = config.text;
        }

        if (config.hotkey) {
            td2.innerText = config.hotkey;
        }

        if (config.type == "item"){
            div.addEventListener("click", () => pie_menu_click(key));
            div.addEventListener('mouseover', function () {
                this.classList.add('hover');
            });
            div.addEventListener('mouseout', function () {
                this.classList.remove('hover');
            });
        }

        pie_menu.appendChild(div);
        
    });

}


function pie_menu_items_visibility(slot) {
    // Hide all children of dia_menu
    const children = pie_menu.children;
    for (let i = 0; i < children.length; i++) {
        children[i].style.display = "none";
    }

    // Build show_items array
    let show_items = [];

    // Check if .pie_item exists in selected placeholder
    const item = slot.querySelector('.item');
    if (item) show_items.push("edit");
    if (!item) show_items.push("add");
    if (item) show_items.push("copy");
    if (pie_clipboard) show_items.push("paste");
    if (item) show_items.push("copyPaste_hr");
    if (item) show_items.push("remove");

    // Show the selected items
    show_items.forEach(item => {
        const el = document.getElementById(`pie_menu_${item}`);
        if (el) {
            el.style.display = "block";
        }
    });

}

function pie_menu_open(event){
    const slot = event.target?.closest?.('.slot')

    if (!slot) {
        console.warn("No valid slot to open menu for.");
        return;
    }

    if (debug) console.log("Pie menu open:", slot.id);

    // Menu items visibility
    pie_menu_items_visibility(slot)

    // Get bounding box of container
    const wrapRect = pie_diagram_wrap.getBoundingClientRect();
    const menuWidth = pie_menu.offsetWidth;
    const maxLeft = wrapRect.left + wrapRect.width - menuWidth;

    // Get slot rect for fallback positioning
    const itemRect = slot.getBoundingClientRect();

    // Determine position: use mouse position or fallback to slot position
    let left = event.pageX ?? itemRect.left + itemRect.width/2 + window.scrollX - menuWidth / 2 + 10;
    let top = event.pageY ?? itemRect.top + window.scrollY + 10;

    pie_menu.style.left = `${Math.min(left, maxLeft)}px`;
    pie_menu.style.top = `${top}px`;

    // Show menu
    pie_menu.style.visibility = 'visible';

    // Select active slot
    pie_slot_active_set(slot);

}


function pie_menu_init(){
    if (debug) console.log("Pie menu init");
    pie_menu = document.getElementById("pie_menu");
    pie_menu_make();
    pie_diagram_wrap.addEventListener('contextmenu', event => {
        pie_menu_open(event);    
        event.preventDefault();
    }); 
}

document.addEventListener('click', function (event) {
    pie_menu_close();
});

document.addEventListener('keydown', function(event) {
    const isInputField = ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName);
    if(isInputField || !pie_slot_active){
        return;
    }
    const item = pie_slot_active.querySelector('.item');
    switch (true) {
        case (event.key.toLowerCase() === "a"):
            if(!event.shiftKey){break;}
                // Add an item only if none exists
                if (!item) {
                    slotData = {
                        "placeholder_id":pie_slot_active.id,
                        "data":{
                            "id":Date.now().toString(),
                            "name":`Operator ${pie_slot_active.id.match(/_(\d+)(?!.*\d)/)?.[1]}`,
                            "script":"",
                            "icon":"NONE"
                        }
                    }
                    pie_item_make(slotData, true, true);
                }
            break;
        case (event.key === "Delete" || event.key === "Backspace" || event.key.toLowerCase() === "x"):
                // Delete the item if one exists
                pie_slot_item_remove(pie_item_active);
            break;
        case (event.key === "Escape"):
                // Close menu
                pie_menu_close();
            break;
        case (event.key.toLowerCase() === "c"):
                // Copy the item only if one exists
                if (item) pie_slot_item_copy(pie_item_active);
            break;
        case (event.key.toLowerCase() === "v"):
                // Paste if no item exists and there is a previous copy
                pie_slot_item_paste();
            break;
        default:
            break;
    }
}); 