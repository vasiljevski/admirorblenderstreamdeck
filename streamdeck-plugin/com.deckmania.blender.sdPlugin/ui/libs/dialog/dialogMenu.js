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

const dia_menu_config=[
    {
        "edit":{
            "type":"item",
            "class":"edit",
            "text":"Edit",
            "hotkey":"Double Click"
        }
    },
    {
        "edit_hr":{
            "type":"hr",
            "class":"hr"
        }
    },{
        "add_box":{
            "type":"item",
            "class":"box",
            "text":"Add Frame",
            "hotkey":"Shift+A"
        }
    },{
        "add_split":{
            "type":"item",
            "class":"split",
            "text":"Add Split",
            "hotkey":"Shift+A"
        }
    },
    {
        "add_lbl":{
            "type":"item",
            "class":"lbl",
            "text":"Add Label",
            "hotkey":"Shift+A"
        }
    },
    {
        "add_btn":{
            "type":"item",
            "class":"btn",
            "text":"Add Button",
            "hotkey":"Shift+A"
        }
    },
    {
        "add_cbx":{
            "type":"item",
            "class":"cbx",
            "text":"Add Checkbox",
            "hotkey":"Shift+A"
        }
    },
    {
        "add_radio":{
            "type":"item",
            "class":"radio",
            "text":"Add Radio",
            "hotkey":"Shift+A"
        }
    },
    {
        "add_prop":{
            "type":"item",
            "class":"prop",
            "text":"Add Property",
            "hotkey":"Shift+A"
        }
    },
    {
        "add_separator":{
            "type":"item",
            "class":"separator",
            "text":"Add Separator",
            "hotkey":"Shift+A"
        }
    },
    {
        "add_hr":{
            "type":"hr",
            "class":"hr"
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

function dia_menu_close(){
    if (debug) console.log("Dialog menu close");
    dia_menu.style.visibility = "hidden";
}

function dia_menu_click(key) {
    if (debug) console.log("Dialog menu clicked:", key);
    if(!dia_item_active.hasOwnProperty("id")){
        return;
    }
    item = document.getElementById(dia_item_active["id"]);
    let action_target = item;
    let action = "append";
    if (dia_item_active.type=="placeholder") action = "replace";
    item = document.getElementById(dia_item_active["id"]);
    let params = {};
    let payload = {};
    switch (key) {
        case "add_box":
            params = {
                "group":"False",
                "border":"False",
                "flow":"cols",
                "condition":""
            }
            payload = {
                "operator":"ADD",
                "action_target":action_target,
                "action":action,
                "id":Date.now().toString(),
                "type":"box",
                "params":params,
                "save":true,
                "make_placeholders":true
            }
            break;
        case "add_split":
            params = {
                "factor":"0.50",
            }
            payload = {
                "operator":"ADD",
                "action_target":action_target,
                "action":action,
                "id":Date.now().toString(),
                "type":"split",
                "params":params,
                "save":true,
                "make_placeholders":true,
                "is_new":true
            }
            break;
        case "add_lbl":
            params = {
                "text":"Label",
                "icon":""
            }
            payload = {
                "operator":"ADD",
                "action_target":action_target,
                "action":action,
                "id":Date.now().toString(),
                "type":"lbl",
                "params":params,
                "save":true,
                "make_placeholders":true
            }
            break;
        case "add_btn":
            params = {
                "text":"Button",
                "icon":"",
                "script":""
            }
            payload = {
                "operator":"ADD",
                "action_target":action_target,
                "action":action,
                "id":Date.now().toString(),
                "type":"btn",
                "params":params,
                "save":true,
                "make_placeholders":true
            }
            break;
        case "add_cbx":
            params = {
                "text":"Checkbox",
                "enabled":"False",
                "if_off_script":"",
                "if_on_script":""
            }
            payload = {
                "operator":"ADD",
                "action_target":action_target,
                "action":action,
                "id":Date.now().toString(),
                "type":"cbx",
                "params":params,
                "save":true,
                "make_placeholders":true
            }
            break;
        case "add_radio":
            params = {
                "text":"Radio",
                "enabled":"False",
                "script":""
            }
            payload = {
                "operator":"ADD",
                "action_target":action_target,
                "action":action,
                "id":Date.now().toString(),
                "type":"radio",
                "params":params,
                "save":true,
                "make_placeholders":true
            }

            break;
        case "add_prop":
            params = {
                "text":"",
                "icon":"",
                "prop":""
            }
            payload = {
                "operator":"ADD",
                "action_target":action_target,
                "action":action,
                "id":Date.now().toString(),
                "type":"prop",
                "params":params,
                "save":true,
                "make_placeholders":true
            }
            break;
        case "add_separator":
            params = {
            }
            payload = {
                "operator":"ADD",
                "action_target":action_target,
                "action":action,
                "id":Date.now().toString(),
                "type":"separator",
                "params":params,
                "save":true,
                "make_placeholders":true
            }
            break;
        case "edit":
            payload = {
                "operator":"EDIT",
                "item":dia_item_active
            }
            break;
        case "copy":
            payload = {
                "operator":"COPY"
            }
            break;
        case "paste":
            payload = {
                "operator":"PASTE"
            }
            break;
        case "remove":
            payload = {
                "operator":"REMOVE",
                "item":item
            }
            break;
    
        default:
            break;
    }
    
    guiDialog_operators(payload);
}

function makeDiaMenu(){
    dia_menu_config.forEach(item => {
        const key = Object.keys(item)[0]; // e.g., "add_title"
        const config = item[key];         // e.g., {type:..., class:..., text:...}

        const div = document.createElement("div");
        div.id = `dia_menu_${key}`;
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
            div.addEventListener("click", () => dia_menu_click(key));
            div.addEventListener('mouseover', function () {
                this.classList.add('hover');
            });
            div.addEventListener('mouseout', function () {
                this.classList.remove('hover');
            });
        }

        dia_menu.appendChild(div);
    });

}



function updateDiaMenuItemsVisibility(item, isAdd=false) {
    if(debug) console.log("Update Menu Visibility");
    if(debug) console.log(item)

    if(!item) return;
    
    // Hide all children of dia_menu
    const children = dia_menu.children;
    for (let i = 0; i < children.length; i++) {
        children[i].style.display = "none";
    }

    // Build show_items array
    let show_items = [];

    /*
    Edit happens if it's not a master item,
    if the ID is not forced,
    and if it's not a placeholder.
    */
    if(
        item.id !== "master" && 
        !isAdd && 
        !item.classList.contains("placeholder")
        ){
        show_items.push("edit", "edit_hr");
    }

    // Check if any element in dia_menu has class "box"
    const showAdd = (
        (
            item.classList.contains("box") ||
            item.classList.contains("split") ||
            item.classList.contains("placeholder")
        ) ||
        isAdd
    );
    if (showAdd &&
        !item.classList.contains("split")
        ) {
        show_items.push(
            "add_box", "add_split", "add_lbl", "add_btn",
            "add_cbx", "add_radio", "add_prop", "add_separator"
        );
    }
    if (
        showAdd && 
        !isAdd
        ){
        show_items.push("add_hr");
    }

    if(
        item.id !== "master" &&
        !isAdd && 
        !item.classList.contains("placeholder")
        ){
        show_items.push("copy");
    }

    if (
        guiDialog_item_clipboard !== null &&
        item.id !== "master" && 
        guiDialog_item_clipboard.id !== item.id && 
        !isAdd
    ) {
        show_items.push("paste");
    }
    let is_split_child = (item.parentElement && item.parentElement.classList.contains("split"));
    if(
        item.id !== "master" && 
        !isAdd && 
        !item.classList.contains("placeholder") &&
        !is_split_child
        ){
        show_items.push("copyPaste_hr", "remove");
    }

    // Show the selected items
    show_items.forEach(item => {
        const el = document.getElementById(`dia_menu_${item}`);
        if (el) {
            el.style.display = "block";
        }
    });
}

function dia_menu_open(e, item, isAdd=false){

    const isValid = (
        item.classList.contains("placeholder") ||
        item.classList.contains("item")
    );

    if (!isValid) {
        console.warn("No valid item to open menu for.");
        return;
    }

    // Menu items visibility
    updateDiaMenuItemsVisibility(item, isAdd);

    // Get bounding box of container
    const wrapRect = dia_wrap_items.getBoundingClientRect();
    const menuWidth = dia_menu.offsetWidth;
    const maxLeft = wrapRect.left + wrapRect.width - menuWidth;

    // Get item rect for fallback positioning
    const itemRect = item.getBoundingClientRect();

    // Determine position: use mouse position or fallback to item position
    let left = e.pageX ?? itemRect.left + itemRect.width/2 + window.scrollX - menuWidth / 2 + 10;
    let top = e.pageY ?? itemRect.top + window.scrollY + 10;

    dia_menu.style.left = `${Math.min(left, maxLeft)}px`;
    dia_menu.style.top = `${top}px`;

    // Show menu
    dia_menu.style.visibility = 'visible';

    
}

function diaMenuEvent() {
  dia_wrap_items.addEventListener('contextmenu', event => {
    dia_menu_open(event, event.target);    
    setActive(event.target);
    event.preventDefault();
  });
}

function initDiaMenu(){
    dia_menu = document.getElementById("dia_menu");
    makeDiaMenu();
    diaMenuEvent();
    hotkeys();
}


let payload = {};
var isMaster = operator => {
    if (dia_item_active["id"] === "master"){
        payload = {
            "operator":"INFO",
            "text":"⚠ Cannot perform "+operator+" on Master frame..."
        }
        guiDialog_operators(payload);
        return true;
    }
}
var isItemFocused = () => {
    let isFocus = false;
    if (Object.keys(dia_item_active).length !== 0) isFocus = true;
    return isFocus;
}
var isItemBox = () => {
    let isBox = false;
    if(dia_item_active["type"]==="box"){
        isBox = true;
    }
    return isBox;
}
var isItemPlaceholder = () => {
    let is = false;
    if(dia_item_active["type"]==="placeholder"){
        is = true;
    }
    return is;
}
var isSplit = () => {
    let is = (dia_item_active["dom"].classList.contains("split"));
    return is;
}
var isSplitChild = () => {
    let is = (dia_item_active["dom"].parentElement && dia_item_active["dom"].parentElement.classList.contains("split"));
    return is;
}
function hotkeys(){
    document.addEventListener('keydown', function(event) {
        if (dia_item_active !== null && isLoaded){
            if(debug){console.log('DIALOG key pressed: ', event.key, dia_item_active["id"]);}
            switch (true) {
                case (event.key.toLowerCase() === "a"):
                    if(!isItemFocused()) break;
                    if(!isItemBox() && !isItemPlaceholder()) break;
                    if(isSplit()) break;
                    if (event.shiftKey){
                        dia_menu_open(event, dia_item_active["dom"], true);
                        break;
                    }
                    // let newItem = guiDialog_operators(payload);
                    break;
                case (event.key === "Delete" || event.key === "Backspace"):
                    if(isItemFocused() !== true){break;}
                    if(isMaster("remove")){break;}
                    if(isSplitChild()){break;}
                    payload = {
                        "operator":"REMOVE",
                        "item":dia_item_active["dom"]
                    }
                    guiDialog_operators(payload);
                    break;
                case (event.key === "Escape"):
                    dia_menu.style.visibility = "hidden";
                    break;
                case (event.key.toLowerCase() === "c"):
                    if(isItemFocused() !== true){break;}
                    if(isMaster("copy")){break;}
                    if (event.ctrlKey){
                        payload = {
                            "operator":"COPY",
                            "item":dia_item_active["dom"]
                        }
                        guiDialog_operators(payload);
                    }
                    break;
                case (event.key.toLowerCase() === "v"):
                    if(isItemFocused() !== true){break;}
                    if(isMaster("paste")){break;}
                    if (event.ctrlKey){
                        payload = {
                            "operator":"PASTE"
                        }
                        guiDialog_operators(payload);
                    }
                    break;
                default:
                    break;
            }
        }
    });    
}