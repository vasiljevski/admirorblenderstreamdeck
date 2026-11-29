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

function notify(msg){
    payload = {
        "operator":"INFO",
        "text":msg
    }
    guiDialog_operators(payload);// Set info
}

/**
 * Set/unset active item
 */
function setActive(selected) {
    if(debug) console.log(`DIA > SET ACTIVE > Item:`);
    if(debug) console.log(selected);
    const item = selected?.closest?.('.placeholder') || selected?.closest?.('.item');
    if (!item) {
        console.warn("No valid item selected");
        return;
    }

    const allActive = dia_wrap_items.querySelectorAll('.active');
    allActive.forEach(i => i.classList.remove('active'));
    item.classList.add('active');
    tmp_item_active = {
        "dom":item,
        "id":item.id,
        "type":document.getElementById(item.id+"_type").value,
        "params":document.getElementById(item.id+"_params") ? JSON.parse( document.getElementById(item.id+"_params").value ) : ""
    };
    dia_editor_open(tmp_item_active);
    dia_item_active = tmp_item_active;
    if(debug) console.log(dia_item_active);
    
}

function unsetActive() {
    dia_wrap_items.querySelectorAll('.active').forEach(item => {
        item.classList.remove('active');
    });
    if (debug) console.log('Active item cleared');
}

/**
 * Get placeholders immediately before and after an item
 */
function getAdjacentPlaceholders(item) {
  const list = [];

  const prev = item.previousElementSibling;
  const next = item.nextElementSibling;

  if (prev?.classList.contains('placeholder')) list.push(prev);
  if (next?.classList.contains('placeholder')) list.push(next);

  const children = item.querySelectorAll('.placeholder');
  list.push(...children);

  return list;
}

function swapElements(el1, el2) {
    const parent1 = el1.parentNode;
    const sibling1 = el1.nextSibling === el2 ? el1 : el1.nextSibling;

    el2.replaceWith(el1);
    parent1.insertBefore(el2, sibling1);
}


function set_item_events(item) {
    set_single_item_events(item);
    const allItems = item.querySelectorAll(".item");
    allItems.forEach(item => {
        set_single_item_events(item);
    });
}


function display_item_details(item){
    if(debug) console.log("Display item details");
    let item_type = item.querySelector(`#${CSS.escape(item.id)}_type`).value;
    let item_params = item.querySelector(`#${CSS.escape(item.id)}_params`).value;

    console.log(item_type, item_params);
}

function set_single_item_events(item) {
    item.setAttribute('draggable', 'true');

    item.addEventListener('click', e => {
        dia_menu_close();
        e.stopPropagation();
        setActive(item);
    });

    item.addEventListener('dragstart', e => {
        e.stopPropagation();
        if (item.id == "master") return;
        // Prevent dragging a child out of a split
        let is_split_child = (item.parentElement && item.parentElement.classList.contains("split"));
        if (is_split_child) return;
        dia_drag_item = item;
        dia_drag_item.classList.add("dragged");
        dia_drag_ignorePlaceholders = getAdjacentPlaceholders(item);
        setActive(item);
    });

    item.addEventListener('dragend', e => {
        e.preventDefault();
        item.classList.remove('dragged');
        if (dia_drag_item) {
            dia_drag_item = null;
        }
    });

    item.addEventListener('mouseover', e => {
        e.stopPropagation();
        if (!item.classList.contains('hover') && !dia_drag_item) {
            item.classList.add('hover');
            display_item_details(item);
        };
    });

    item.addEventListener('mouseout', e => {
        e.stopPropagation();
        item.classList.remove('hover');
    });

    item.addEventListener('dragover', e => {
        e.preventDefault();
        if (e.currentTarget !== e.target) return;
        if (!dia_drag_item || dia_drag_item == item) return;
        const dropTarget = item; // This is correct — no need to redefine from e.target
        let dropped_type = dia_drag_item.querySelector(`#${CSS.escape(dia_drag_item.id)}_type`).value;
        let target_type = item.querySelector(`#${CSS.escape(item.id)}_type`).value;
        if (dropTarget.contains(dia_drag_item)) return;
        if (item.id == "master") return;
        if (!item.classList.contains('hover')) item.classList.add('hover');
    });

    item.addEventListener('dragleave', () => {
        item.classList.remove('hover');
    });

    item.addEventListener('drop', e => {
        e.preventDefault();
        if (e.currentTarget !== e.target) return;
        if (dia_drag_item.contains(item)) return;
        if (!dia_drag_item || dia_drag_item === item) return;
        item.classList.remove('hover');

        const dropTarget = item; // This is correct — no need to redefine from e.target
        const dropped_type = dia_drag_item.querySelector(`#${CSS.escape(dia_drag_item.id)}_type`).value;
        const target_type = dropTarget.querySelector(`#${CSS.escape(dropTarget.id)}_type`).value;
        const parent = dropTarget.parentNode;
        const parent_target_type = parent.querySelector(`#${CSS.escape(parent.id)}_type`).value;
        if (dropTarget.contains(dia_drag_item)) {
            notify("Move target invalid: Cannot drop an element into its own descendant (recursive drop).");
            return;
        }
        if (dropTarget.id === "master") {
            notify("Move target invalid: Cannot replace Master.");
            return;
        }
        if (parent_target_type === "split") {
            notify("Move target invalid: Cannot replace Split column.");
            return;
        }
        swapElements (dia_drag_item, dropTarget);
        guiDialog_operators({
            operator: "MAKE_PLACEHOLDERS",
            save: true
        });
    });

}

document.addEventListener('click', function (event) {
    dia_menu_close();
    if (!dia_wrap_items.contains(event.target) && !dia_menu.contains(event.target)) {
        unsetActive();
        dia_item_active = {};
    }
});

///////////////////////////////////////////////////////// OPERATORS
guiDialog_operators = function (payload){

    if(debug) console.log(`=== DIALOG > OPERATOR: ${payload["operator"]} ===`);
    if(debug) console.log(payload);

    switch (payload["operator"]) {

        case "MAKE_PLACEHOLDERS":
            makePlaceholders();
            // setItemsEvents();
            if (payload["save"]===true){
                guiDialog_saveSettings();
            }
            break;

        case "INFO":
            // Remove the old info element
            if(document.querySelector(".dialog-info")){
                document.querySelector(".dialog-info").remove();
            }

            // Create a new info element
            let newInfo = document.createElement("div");
            newInfo.classList.add("dialog-info");
            newInfo.innerHTML = payload["text"];
            document.querySelector("#dia_wrap_status").prepend(newInfo);

            // Animiraj
            setTimeout(() => {
                var fadeOut = setInterval(function () {
                    if (!newInfo.style.opacity) {
                        newInfo.style.opacity = 1;
                    }
                    if (newInfo.style.opacity > 0) {
                        newInfo.style.opacity -= 0.1;
                    } else {
                        clearInterval(fadeOut);
                        newInfo.remove();                      
                    }
                }, 100);
                fadeOut;
            }, 5000);
            break;  

        case "ADD":
            if (!payload?.type || !payload?.params) {
                if (debug) console.log('DIALOG OPS ERROR: Invalid payload, type or params missing');
                break;
            }

            const newItem = document.createElement("div");
            newItem.id = payload.id;
            newItem.classList.add("item", payload.type);
            // Tooltip
const itemDef = guiDialog_item_types[payload.type];
const friendlyName = itemDef ? itemDef.name.toUpperCase() : payload.type.toUpperCase();

let tooltip = `${friendlyName}\n`;

if (payload.params) {
    Object.entries(payload.params).forEach(([key, value]) => {
        let formattedKey = key.charAt(0).toUpperCase() + key.slice(1);
        
        let valString = String(value);

        const chars = 64;
        if (valString.length > chars) {
            valString = valString.substring(0, chars) + "...";
        }

        tooltip += `   ${formattedKey} = "${valString}"\n`;
    });
}

newItem.setAttribute('title', tooltip.trim());
            

            // Hidden type
            const hiddenType = document.createElement("input");
            hiddenType.type = "hidden";
            hiddenType.id = `${payload.id}_type`;
            hiddenType.value = payload.type;
            newItem.appendChild(hiddenType);

            // Hidden params
            const hiddenParams = document.createElement("input");
            hiddenParams.type = "hidden";
            hiddenParams.id = `${payload.id}_params`;
            hiddenParams.value = JSON.stringify(payload.params);
            newItem.appendChild(hiddenParams);

            if (payload.type === "box") {
                const { flow, border, group, condition } = payload.params;
                if (flow) newItem.classList.add(flow);
                if (border === "True") newItem.classList.add("border");
                if (group === "True") newItem.classList.add("group");
                if (condition && condition !== "") newItem.classList.add("hasCondition");
            }

            if (payload.type === "split") {
                const { factor } = payload.params;
                if (factor) newItem.classList.add("factor" + Math.round(factor * 100));
            }

            if (!["box", "lbl", "btn", "separator", "split", "prop"].includes(payload.type)) {
                const icon = document.createElement("span");
                icon.id = `${payload.id}_icon`;
                icon.classList.add("item_icon", `icon_${payload.type}`);
                icon.innerHTML = "&nbsp;";
                newItem.appendChild(icon);
            }

            let icon = null;
            const iconName = payload.params.icon || "";
            if (iconName) {
                const foundIcon = iconsList.find(icon => icon.name === iconName);
                if (foundIcon && iconName !== 'NONE') {
                    icon = document.createElement("img");
                    icon.src = foundIcon.icon;
                    icon.classList.add("item_icon");
                }
            }

            if (!["box", "split"].includes(payload.type)) {
                const span = document.createElement("span");
                span.id = `${payload.id}_text`;
                span.classList.add("label");
                let name = payload.params.text || "";
                // Fix za props
                if(payload.type === "prop" &&
                    name === "" &&
                    payload.params.prop
                    ){
                    name = payload.params.prop.split(".").pop();
                }
                if (icon) {
                    span.appendChild(icon);
                }
                span.appendChild(document.createTextNode(name));
                newItem.appendChild(span);
            }


            /*
            When adding a new split, 
            it also needs to create 2 x BOXs inside.
            */
            if (payload.type === "split" && payload?.is_new === true) {
                const parentIdNumber = parseInt(payload.id);
                for (let i = 1; i <= 2; i++) {
                    new_box_params = {
                        "group": "False",
                        "border": "False",
                        "flow": "cols",
                        "condition": ""
                    }
                    new_box_payload = {
                        "operator": "ADD",
                        "action_target": newItem,
                        "action": "append",
                        "id": (parentIdNumber + i).toString(),
                        "type": "box",
                        "params": new_box_params,
                        "save": false,
                        "make_placeholders": false
                    }
                    guiDialog_operators(new_box_payload);
                }
            }


            const action = payload.action || "memory";
            if (debug) console.log("Action target:", payload.action_target);
            switch (action) {
                case "append":
                    payload.action_target.appendChild(newItem);
                    set_single_item_events(newItem);
                    break;
                case "replace":
                    payload.action_target.parentNode.replaceChild(newItem, payload.action_target);
                    set_single_item_events(newItem);
                    break;
            }


            if (payload.save) guiDialog_saveSettings();
            if (payload.make_placeholders) makePlaceholders();

            return newItem;
    
        case "REMOVE":
            // Close popup
            dia_editor_close();
            payload["item"].remove();
            makePlaceholders();
            guiDialog_saveSettings();
            break;

        case "COPY":
            let config_data = {};
            config_data = guiDialog_configFromPayload(payload["item"], config_data);
            clipboard_copy(config_data);
            break;

        case "PASTE":

            // Za updejt
            if(payload['item'] && payload['item'] !== ""){
                const new_item = payload['item'];
                dia_item_active["dom"].parentNode.replaceChild(new_item, dia_item_active["dom"]);
                guiDialog_saveSettings();
                set_item_events(new_item);
                makePlaceholders();
                setActive(new_item);
                break;
            }

            clipboard_paste().then((config_data) => {
                const is_config_data_valid = guiDialog_validateRoot(config_data);
                if (is_config_data_valid) {
                    console.log("Pasted data is ready:", config_data);
                    const tempWrapper = document.createDocumentFragment();
                    guiDialog_dialogFromConfigData(tempWrapper, config_data);
                    if (tempWrapper.firstChild) {

                        const new_item = tempWrapper.firstChild;
                        const new_item_type = new_item.querySelector(`[id="${new_item.id}_type"]`).value;
                        
                        const target = dia_item_active["dom"];
                        const target_type = target.querySelector(`[id="${target.id}_type"]`).value;
                        
                        const parent = target.parentNode;
                        const parent_type = parent.querySelector(`[id="${parent.id}_type"]`).value;

                        if (debug) console.log("new_item:", new_item);
                        if (debug) console.log("new_item_type:", new_item_type);
                        if (debug) console.log("target:", target);
                        if (debug) console.log("target_type:", target_type);
                        if (debug) console.log("parent:", parent);
                        if (debug) console.log("parent_type:", parent_type);

                        /*
                        A parent must exist.
                        Cannot be its own child element.
                        Group elements can go onto group boxes, box can go into box, split, and placeholder.
                        Individual elements can go in place of something that is not a box or split.
                        */

                        is_valid = true;
                        
                        if (!parent) is_valid = false;

                        const original_id = new_item.id;
                        const original_element = document.getElementById(original_id);
                        if (original_element) {
                            if (original_element.contains(target)) {
                                // Prohibit pasting into the target, EXCEPT if the target IS the original element itself (replacement is allowed).
                                if (target.id !== original_id) { 
                                    notify("Paste invalid: Cannot paste an element into its own descendant (recursive paste).");
                                    is_valid = false;
                                }
                            }
                        }

                        
                        if (parent_type === "split"){
                                notify("Paste invalid: Cannot paste instead of split column.");
                                is_valid = false;
                            }

                        if (new_item_type == 'box' || new_item_type == 'split'){
                            if (target_type !== "box" &&
                                target_type !== "placeholder"){
                                notify("Paste invalid: Box can only paste into box or placeholder.");
                                is_valid = false;
                            }
                        }else{
                            if (target_type === "box" ||
                                target_type === "split"){
                                notify("Paste invalid: Item can only paste into item or placeholder.");
                                is_valid = false;
                            }
                        }

                        if (is_valid) {
                            let prev_id = original_id;
                            let new_id = Date.now();
                            new_item.id = new_item.id.replace(original_id, new_id);
                            let elements = Array.from(new_item.querySelectorAll('*'));
                            elements.forEach(element => {
                                if (element.hasAttribute("id")) {
                                    id_base = element.id.split("_")[0];
                                    if (prev_id != id_base){
                                        new_id = parseInt( new_id )+1;  
                                        new_id = new_id.toString();
                                        prev_id = id_base;              
                                    }
                                    element.id = element.id.replace(id_base, new_id);
                                }
                            });

                            parent.replaceChild(new_item, target);
                            guiDialog_saveSettings();
                            set_item_events(new_item);
                            makePlaceholders();
                            setActive(new_item);
                        }

                    }
                } else {
                    notify("Paste failed or data was null.");
                }
            }).catch(error => {
                notify("Paste operation failed");
                console.log("Paste operation failed:", error);
            });

            break;


        case "EDIT":
            dia_editor_open(payload['item'], true);
            break;

        case "UPDATE":
            /*
            The idea is to create a new item in memory,
            then paste it instead of the old one,
            and Paste initiates a save anyway.
            However, doing it this brute-force way is not good for a box, when the children have to survive!
            */
            switch (dia_item_active["type"]) {
                case 'box':
                    document.getElementById(dia_item_active["id"]+"_params").value = JSON.stringify( payload["params"] );
                    dia_item_active["params"] = payload["params"];

                    dia_item_active["dom"].classList.remove("group");
                    if(dia_item_active["params"]["group"]=="True"){
                        dia_item_active["dom"].classList.add("group");
                    }
                    dia_item_active["dom"].classList.remove("border");
                    if(dia_item_active["params"]["border"]=="True"){
                        dia_item_active["dom"].classList.add("border");
                    }
                    if (dia_item_active["params"]["flow"]=="rows"){
                        dia_item_active["dom"].classList.remove("cols");
                        dia_item_active["dom"].classList.add("rows");
                    }else{
                        dia_item_active["dom"].classList.add("cols");
                        dia_item_active["dom"].classList.remove("rows");
                    }
                    dia_item_active["dom"].classList.remove("hasCondition");
                    if(dia_item_active["params"]["condition"] && dia_item_active["params"]["condition"]!==""){
                        dia_item_active["dom"].classList.add("hasCondition");
                    }
                    guiDialog_saveSettings();
                    break;
                case 'split':
                    const el = dia_item_active["dom"];
                    [...el.classList].forEach(cls => {
                        if (cls.startsWith("factor")) {
                            el.classList.remove(cls);
                        }
                    });
                    const { factor } = payload.params;
                    if (factor) el.classList.add("factor" + Math.round(factor * 100));
                    document.getElementById(dia_item_active["id"]+"_params").value = JSON.stringify( payload["params"] );
                    dia_item_active["params"] = payload["params"];
                    guiDialog_saveSettings();
                    break;
                default:

                    itemCopyPayload = {
                        "operator": "ADD",
                        "parent": null,
                        "id": dia_item_active["id"],
                        "type": dia_item_active["type"],
                        "save": false,
                        "select": false,
                        "make_placeholders": false,
                        "params": payload["params"]
                    }
                    itemCopy = guiDialog_operators(itemCopyPayload);
                    
                    addItemPayload = {
                        "operator": "PASTE",
                        "item": itemCopy,
                        "keep_id": true,
                        "editor": false
                    }
                    guiDialog_operators(addItemPayload);
                    break;
            }

            break;

        default:
            break;

    }

}