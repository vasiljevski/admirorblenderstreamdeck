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

let pie_save_timer, pie_editor_body, pie_editor_item;
let pie_editor_was_open = false;

function pie_editor_make() {
    if (debug) console.log(`PIE EDITOR > MAKE: ${pie_editor_item?.id}`);
    if (!pie_editor || pie_editor.closed) return;
    pie_editor.focus();
    pie_editor_body = pie_editor.document.body;

    pie_editor_body.innerHTML = ''; // Clear prev
    
    pie_editor_body.innerHTML = `<h1>Slot: ${pie_slot_active.id.match(/_(\d+)(?!.*\d)/)?.[1]}</h1>`;

    if(!pie_editor_item){return;}
    const slot_data = pie_editor_item.querySelector("input");
    if(!slot_data){return;}
    const item_params = JSON.parse(slot_data.value);
    if(!item_params){return;}

    pie_editor_textfield(`${item_params.id}_name`, item_params.name, "Name", pie_editor_body);
    pie_editor_icon(`${item_params.id}_icon`, item_params.icon, "Icon", pie_editor_body);
    pie_editor_textarea(`${item_params.id}_script`, item_params.script, "Script", pie_editor_body);
    if(pie_editor_was_open){
        setTimeout(() => {
            make_editors(pie_editor.document);
        }, 0);
    }

    const elements = pie_editor_body.querySelectorAll('input, textarea');
    elements.forEach(el => {
        el.addEventListener('input', (event) => {
        const inputId = event.target.id;
        // Only proceed if the element has an id
        if (!inputId) return;
        clearTimeout(pie_save_timer);
        pie_save_timer = setTimeout(() => {
            pie_editor_save(pie_editor_body);
        }, 500);
        });
    });

}


function pie_editor_close(){
    if (debug) console.log(`--- PIE EDITOR > CLOSE`);
    if (pie_editor !== null) {
        pie_editor.close();
    }
    pie_editor = null;
}


function pie_editor_open(item, force=false) {
    if (!item) return;
    if (debug) console.log(`--- PIE EDITOR > OPEN: ${item.id}`);

    pie_editor_item = item;

    // Reset the editor if it is closed.
    if (pie_editor !== null){
        if(pie_editor.closed){
            if(debug) console.log("Reset pie editor...");
            pie_editor = null;
        }
    }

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
                (item === pie_item_active && pie_editor === null) ||
                (item !== pie_item_active && pie_editor !== null)
            ) &&
            dragged_item === null &&
            !(pie_menu.style.visibility === "visible" && item === pie_item_active)
        );


    if (debug) console.log(`Open Editor: ${open_editor}`);
    if (open_editor){
        if (!pie_editor || pie_editor.closed) {
            pie_editor_was_open = false;
            pie_editor = window.open("./pie-editor.html", "Pie Menu Item Editor");
            // The editor already includes make
        } else {
            pie_editor_was_open = true;
            pie_editor_make();
        }
    }

    if(pie_editor) pie_editor.focus(); // Bring to front
}


function pie_editor_save(wrap) {
    if (debug) console.log(`PIE EDITOR > SAVE EDITOR DATA`);

    // Update input
    const slot_data = pie_item_active.querySelector("input");
    if(!slot_data){return;}
    const item_params = JSON.parse(slot_data.value);
    const id = item_params.id;
    item_params.name = wrap.querySelector(`#${CSS.escape(id)}_name`).value;
    item_params.icon = wrap.querySelector(`#${CSS.escape(id)}_icon`).value;
    item_params.script = wrap.querySelector(`#${CSS.escape(id)}_script`).value;
    slot_data.value = JSON.stringify(item_params);

    const icon_url = wrap.querySelector(`#${CSS.escape(id)}_icon_preview`).src;
    pie_item_active.style.backgroundImage = `url(${icon_url})`;
    pie_item_active.classList.remove('icon');
    if (item_params.icon != 'NONE') pie_item_active.classList.add('icon');
    pie_item_active.style.backgroundImage = `url(${icon_url})`;
    const slot_label = pie_item_active.querySelector("span");
    slot_label.innerHTML = wrap.querySelector(`#${CSS.escape(id)}_name`).value;

    config_from_html();
}


function pie_editor_textfield(id, value, label, wrap){
    if (debug) console.log(`PIE SLOT EDIT > Textfield ${id}: ${value}`);
    let html = "";
    html += [
    `<div class="input textfield">`,
    `    <div class="label">${label}: </div>`,
    `    <input type="text" id="${id}" name="${id}" value="${value}">`,
    `</div>`
    ].join('\n');
    wrap.innerHTML += html;
}


function pie_editor_textarea(id, value, label, wrap) {
    if (debug) console.log(`PIE SLOT EDIT > Textarea ${id}: ${value}`);
    let html = "";
    html += [
        `<div class="input textarea code">`,
        `  <div class="label">${label}:</div>`,
        `  <textarea id="${id}" name="${id}">${value}</textarea>`,
        `</div>`
    ].join('\n');
    wrap.innerHTML += html;
}


function pie_editor_icon_events(id, wrap) {
    if (debug) console.log(`Editor Icon Events:${id}`);

    const preview = wrap.querySelector(`#${CSS.escape(id)}_preview`);
    const input = wrap.querySelector(`#${CSS.escape(id)}_input`);
    const picker = wrap.querySelector(`#${CSS.escape(id)}_picker`);
    const hidden = wrap.querySelector(`#${CSS.escape(id)}`);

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

    wrap.addEventListener('keydown', (e) => {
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
function pie_editor_icon(id, value, label, wrap) {
    if (debug) console.log(`PIE SLOT EDIT > Icon ${id}: ${value}`);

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
    wrap.innerHTML += html;
    setTimeout(() => {// Wait so the DOM elements are added first
        pie_editor_icon_events(id, wrap);
    }, 0);
}
