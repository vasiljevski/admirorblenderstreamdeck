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

let dia_editor = null;
let dia_save_timer, dia_editor_item_data;
let dia_editor_was_open = false;



function save() {
    if (debug) console.log(`SAVE EDITOR DATA`);

    const doc = dia_editor.document;
    const itemType = dia_editor_item_data["type"]; 
    const new_params = {};

    if (guiDialog_item_types[itemType]) {
        const typeConfigParams = guiDialog_item_types[itemType]["params"];

        for (const key in typeConfigParams) {
            const el = doc.getElementById(key);
            const defaultConfig = typeConfigParams[key]["default"];

            if (el) {
                // If the element exists in the DOM, get its value
                if (el.type === 'checkbox') {
                    new_params[key] = el.checked ? "True" : "False";
                } else {
                    new_params[key] = el.value;
                }
            } else {
                new_params[key] = defaultConfig;
            }
        }
    }

    const payload = {
        "operator": "UPDATE",
        "params": new_params
    };

    guiDialog_operators(payload);
}


function dia_editor_range(id, value, label, options, tooltip){
    let html = "";
    html += [
    `<div class="input range">`,
    `   <div class="label">${label}:`,
    `   <span id="${id}_current">${parseFloat(value).toFixed(2)}</span>`,
    `   </div>`,
    `   <input 
    type="range" 
    id="${id}" 
    name="${id}" 
    min="${options.min}" 
    max="${options.max}" 
    step="${options.step}" 
    value="${value}" 
    title="${tooltip}"
    data-target-id="${id}_current">
    `,
    `</div>`
    ].join('\n');
    return html;
}

function dia_editor_textfield(id, value, label, tooltip){
    let html = "";
    html += [
    `<div class="input textfield">`,
    `    <div class="label">${label}: </div>`,
    `    <input type="text" id="${id}" name="${id}" value="${value}" title="${tooltip}">`,
    `</div>`
    ].join('\n');
    return html;
}


function dia_editor_textarea(id, value, label, tooltip) {
    let html = "";
    html += [
        `<div class="input textarea code">`,
        `  <div class="label">${label}:</div>`,
        `  <textarea id="${id}" name="${id}" title="${tooltip}">${value}</textarea>`,
        `</div>`
    ].join('\n');
    return html;
}


function dia_editor_checkbox(id, value, label, tooltip){
    let html = "";
    let checked = "";
    if (value == "True") checked = "checked";
    html += [
    `<div class="input checkbox">`,
    `    <label class="label" for="${id}">${label}: </label>`,
    `    <input type="checkbox" id="${id}" ${checked} title="${tooltip}">`,
    `</div>`
    ].join('\n');
    return html;
}

function dia_editor_radio(id, value, label, options, tooltip) {
    let html = "";
    html += `<div class="input radio">\n`;
    html += `    <label class="label" for="${id}">${label}: </label>\n`;

    Object.entries(options).forEach(([key, optionLabel]) => {
        const isChecked = key === value ? 'checked' : '';
        html += `    <input type="radio" name="${id}_radio" value="${key}" ${isChecked} title="${tooltip}" onchange="
            const hidden = document.getElementById('${id}');
            hidden.value = this.value;
            hidden.dispatchEvent(new Event('input'));
        "> ${optionLabel}\n`;
    });

    // Hidden input to carry the selected value
    html += `    <input type="hidden" id="${id}" name="${id}" value="${value}">\n`;
    html += `</div>\n`;

    return html;
}



function dia_editor_icon_events(id) {
    if (debug) console.log(`Editor Icon Events:${id}`);

    const doc = dia_editor.document;
    const preview = doc.getElementById(`${id}_preview`);
    const input = doc.getElementById(`${id}_input`);
    const picker = doc.getElementById(`${id}_picker`);
    const hidden = doc.getElementById(id);

    let visibleIcons = [];

    const showPicker = () => {
        picker.style.display = 'flex';
        input.focus(); // Automatically focus input
    };

    const togglePicker = () => {
        const currentDisplay = window.getComputedStyle(picker).display;
        if (currentDisplay === 'none') {
            picker.style.display = 'block';
            input.focus(); // Automatically focus input
        } else {
            picker.style.display = 'none';
        }
    };

    const selectIcon = (iconImg) => {
        const newValue = iconImg.getAttribute('title');
        const newSrc = iconImg.getAttribute('src');

        preview.src = newSrc;
        picker.style.display = 'none';
        hidden.value = newValue;
        hidden.dispatchEvent(new Event('input'));
    };

    // Highlight first visible icon
    const filterIcons = () => {
        const filter = input.value.trim().toLowerCase();
        let firstVisible = null;
        visibleIcons = [];

        picker.querySelectorAll('img').forEach(img => {
            const name = img.getAttribute('title').toLowerCase();
            const match = filter.length <= 1 || name.includes(filter);
            img.style.display = match ? '' : 'none';
            img.classList.remove('selected');

            if (match) {
                visibleIcons.push(img);
                if (!firstVisible) firstVisible = img;
            }
        });

        if (firstVisible) {
            firstVisible.classList.add('selected');
        }
    };

    const moveSelection = (dir) => {
        if (visibleIcons.length === 0) return;

        let currentIndex = visibleIcons.findIndex(img => img.classList.contains('selected'));
        if (currentIndex === -1) currentIndex = 0;

        visibleIcons[currentIndex].classList.remove('selected');

        let newIndex = (currentIndex + dir + visibleIcons.length) % visibleIcons.length;
        visibleIcons[newIndex].classList.add('selected');
    };

    preview.addEventListener('click', togglePicker);
    input.addEventListener('input', filterIcons);

    doc.addEventListener('keydown', (e) => {
        const isPickerVisible = window.getComputedStyle(picker).display !== 'none';
        if (!isPickerVisible) return;

        if (e.key === 'Enter') {
            const selected = picker.querySelector('img.selected');
            if (selected) {
                selectIcon(selected);
                e.preventDefault();
            }
        } else if (e.key === 'ArrowRight') {
            moveSelection(1);
            e.preventDefault();
        } else if (e.key === 'ArrowLeft') {
            moveSelection(-1);
            e.preventDefault();
        }
    });

    // Attach click handlers
    picker.querySelectorAll('img').forEach(iconImg => {
        iconImg.addEventListener('click', () => {
            selectIcon(iconImg);
        });
    });

    // Initial filtering
    filterIcons();
}



function dia_editor_icon(id, value, iconsList, label) {
    if (debug) console.log(`Editor Icon Create:${id}`);

    let html = "";
    let src = "";

    // Find the matching icon
    src = "./libs/shared/icons/none.png";
    iconsList.forEach(icon => {
        if (icon["name"] === value) {
            src = icon["icon"];
        }
    });

    let icons = "";
    iconsList.forEach(icon => {
        icons += `<img src="${icon.icon}" alt="${icon.name}" title="${icon.name}">\n`;
    });
    let icon_picker = [
        `<div class="icon_picker" id="${id}_picker">`,
        `    <input type="text" id="${id}_input" name="${id}" placeholder="Search for icon...">`,
        `    <div class="imgs">${icons}</div>`,
        `</div>`
    ].join('\n');

    html += [
        `<div class="input icon_wrap">`,
        `    <div class="label">${label}:</div>`,
        `    <img id="${id}_preview" class="preview" src="${src}" alt="${value} icon">`,
        `    ${icon_picker}`,
        `    <input type="hidden" id="${id}" value="${value}" />`,
        `</div>`
    ].join('\n');
    
    return html;
}

function dia_editor_make(){

    if(debug) console.log("DIALOG > EDITOR MAKE");
    
    const body = dia_editor.document.body;
    HTML = ""; 

    const type = dia_editor_item_data["type"];
    const item_params = dia_editor_item_data["params"];
    const type_config = guiDialog_item_types[type]; 

    if(debug){
        console.log([
        `EDITOR MAKE`,
        `item id: ${dia_editor_item_data["id"]}`,
        `type: ${type}`,
        `item params: ${JSON.stringify(item_params)}`
        ].join('\n'));
    }

    let h1 = "";
    if (type_config.hasOwnProperty("name")){
        h1 = type_config["name"];
        if (!['box', 'split'].includes(type) && item_params.hasOwnProperty("text")){
            h1 += ": <i>"+item_params['text']+"</i>";
        }
    }    
    HTML += `<h1>${h1}</h1>`;
    HTML += `<hr/>`;

    

    for (const [key, type_config_param] of Object.entries(type_config["params"])) {
        
        let rawValue = item_params[key] ?? type_config_param["default"];
        
        const encodedValue = String(rawValue).replace(/"/g, '&quot;');

        switch (type_config_param["type"]) {
            case "textfield":
                HTML += dia_editor_textfield(key, encodedValue, type_config_param["name"], type_config_param["tooltip"]);
                break;
            case "textarea":
                HTML += dia_editor_textarea(key, encodedValue, type_config_param["name"], type_config_param["tooltip"]);
                break;
            case "checkbox":
                HTML += dia_editor_checkbox(key, encodedValue, type_config_param["name"], type_config_param["tooltip"]);
                break;
            case "radio":
                HTML += dia_editor_radio(key, encodedValue, type_config_param["name"], type_config_param["options"], type_config_param["tooltip"]);
                break;
            case "range":
                HTML += dia_editor_range(key, encodedValue, type_config_param["name"], type_config_param["options"], type_config_param["tooltip"]);
                break;
            case "icon":
                HTML += dia_editor_icon(key, encodedValue, iconsList, type_config_param["name"]);
                setTimeout(() => {
                    dia_editor_icon_events(key);
                }, 100);
                break;
        }
    }

    body.innerHTML = HTML;

    // Additional events
    dia_editor.addEventListener('click', function (e) {
        const isInsidePicker = e.target.closest('.icon_wrap');
        const isTrigger = e.target.matches('.icon-preview, .icon-input');

        if (!isInsidePicker && !isTrigger) {
            const pickers = dia_editor.document.querySelectorAll('.icon_picker');
            pickers.forEach(picker => picker.style.display = 'none');
        }
    });
    
    const ranges = dia_editor.document.querySelectorAll('input[type="range"]');
    ranges.forEach(el => {
        const el_id = el.id; 
        const labelElement = dia_editor.document.getElementById(`${el_id}_current`);
        if (el.dataset.listenerInitialized) {
            return; 
        }
        el.addEventListener('input', function() {
            const currentValue = this.value;
            if (labelElement) {
                if (this.step.includes('.') || this.min.includes('.')) {
                    labelElement.textContent = parseFloat(currentValue).toFixed(2); 
                } else {
                    labelElement.textContent = currentValue;
                }
            }
        });
        el.dataset.listenerInitialized = 'true';
    });

    const elements = dia_editor.document.querySelectorAll('input, textarea, select');
    elements.forEach(el => {
    el.addEventListener('input', (event) => {
        const inputId = event.target.id;
        // Only proceed if the element has an id
        if (!inputId) return;
        

        clearTimeout(dia_save_timer);
        dia_save_timer = setTimeout(() => {
            save();
        }, 500);
    });


});

    /*
    If it's already open, it won't perform the conversion to CodeMirror, 
    so we do it again.
    */
    if(dia_editor_was_open){
        setTimeout(() => {
            make_editors(dia_editor.document);
        }, 0);
    }
    
}



function dia_editor_open(item, force=false){
    if (!item) return;
    if (debug) console.log(`--- DIALOG EDITOR > OPEN: ${item.id}`);

    if (dia_editor !== null){
        if(dia_editor.closed){
            if(debug) console.log("Reset pie editor...");
            dia_editor = null;
        }
    }

    if (dia_editor !== null && dia_editor.closed) {
        if(debug){console.log("Editor is closed, reset to null...");}
        dia_editor = null;
    }

    dia_editor_item_data = item;
    /*
    If the editor is closed and the same item is clicked a second time.
    If the editor is open and it's not the same item.
    Do not open if it's dragged.
    Open if it's a right-click on the same item.
    Always open on force.
    */
    let open_editor =
        force || (
            (
                (item.id === dia_item_active.id && dia_editor === null) ||
                (item.id !== dia_item_active.id && dia_editor !== null)
            ) &&
            dia_drag_item === null &&
            !(dia_menu.style.visibility === "visible" && item.id === dia_item_active.id) &&
            item.type !== 'placeholder'
        );

    if (debug) console.log(`Open Editor: ${open_editor}`);
    if (open_editor){
        if (!dia_editor || dia_editor.closed) {
            dia_editor_was_open = false;
            dia_editor = window.open("./dialog-editor.html", "Dialog Editor");
        } else {
            dia_editor_was_open = true;
            dia_editor_make();
        }
    }

    if(dia_editor) dia_editor.focus(); // Bring to front
}


function dia_editor_close(){
    if(debug){console.log("dia_editor_close()");}
    if (dia_editor !== null) {
        dia_editor.close();
    }
    dia_editor = null;
    dia_editor_was_open = false;
}
