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

const gui_wrap = document.getElementById("config_gui");
let config_textarea = null;
let config = null;
const item_temp = {
    "title":"",
    "onRotate":"",
    "onPress":"",
    "check":"",
    "checkValue":""
}
// The debounce function
let debounceTimer;

function config_read(callback){
    const config_by_id = document.getElementById("config");
    const config_index_by_id = document.getElementById("index");
    if (config_by_id && config_index_by_id){
        const config_el = querySelectorAllShadows('textarea', config_by_id)[0];
        const config_index = querySelectorAllShadows('input', config_index_by_id)[0];
        callback(config_el, config_index);
    }
}

function gui_from_config(gui_wrap, config, active){
    let html = "";
    const count = config.length;
    config.forEach((item, index) => {
        let visibility = "";
        if (index!=active){
            visibility = `style="display:none;"`;
        }
        let tabs_html = "";
        for (let i = 0; i < count; i++) {
            if(i == index){
                let delete_button = "";
                if (count > 1){
                    delete_button = `<a class="dial_button" onclick="gui_tab_remove(${index}); return false;" href="#">✕</a>`;
                }
                tabs_html += `
                <div class="draggable dial_tab_active" draggable="true" aria-hidden="true">
                    <table>
                        <tbody>
                            <tr>
                                <td>Touch ${i+1}</td>
                                <td> </td>
                                <td>${delete_button}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                `;
            }else{
                tabs_html += `
                <a class="draggable dial_tab" id="dial_tab${i}" onclick="gui_tab_switch(${i}); return false;">${i+1}</a>
                `;
            }
        }
        if (count < 5){
            tabs_html += `
            <a class="dial_tab dial_button only_bottom_border large_size" onclick="gui_tab_new(); return false;" href="#">+</a>
            `;
        }
        html += `
        <div id="touch${index}" class="dial_tab_wrap" ${visibility}>
        <div class="dial_tabs">${tabs_html}</div>
        <div class="dial_tabs_content">
            <p>
                <span class="dial_title">Title:</span><br/>
                <input type="text" value="${item.title}" id="touch${index}_title">
            </p>
            <p>
                <span class="dial_title">On Rotate Script:</span><br/>
                <span class="dial_title">ticks = <i>Signed integer from Dial</i></span><br/>
                <div class="code">
                    <textarea class="code" id="touch${index}_onRotate" rows="2" placeholder="Script to execute on Dial rotate. Use 'ticks' variable as increment multiplier...">${item.onRotate}</textarea>
                </div>
            </p>
            <p>
                <span class="dial_title">On Press Script:</span><br/>
                <div class="code">
                    <textarea class="code" id="touch${index}_onPress" rows="2" placeholder="Script to execute on Dial press...">${item.onPress}</textarea>
                </div>
            </p>
            <p class="remove_bottom_margin">
                <span class="dial_title">Get Value Script:</span><br/>
                <div class="code">
                    <textarea id="touch${index}_check" rows="2" placeholder="Script to prepend before the Get Value Variable...">${item.check}</textarea>
                </div>
                <table>
                    <tbody>
                        <tr>
                            <td>
                                <span class="dial_title">Get Value Var:</span>
                            </td>
                            <td>
                                <input type="text" value="${item.checkValue}" id="touch${index}_checkValue" placeholder="Value to be displayed on the Dial screen...">
                            </td>
                        </tr>
                    </tbody>
                </table>
                
            </p>
            </div>
        </div>
        `;
    });
    gui_wrap.innerHTML = html;
    
    active_item = gui_wrap.querySelector(`#touch${active}`);
    const inputsAndTextareas = active_item.querySelectorAll("input, textarea");
    inputsAndTextareas.forEach(element => {
        element.style.height = 'auto';
        element.style.height = (element.scrollHeight) + 'px';
        element.addEventListener("input", (event) => {
            event.target.style.height = 'auto';
            event.target.style.height = (event.target.scrollHeight) + 'px';
            config_from_gui();
            return false;
        });
    });
    // Support for drag and drop
    let tab_active = active_item.querySelector('.dial_tab_active');
    let tabs = active_item.querySelectorAll('.dial_tab');
    tab_active.addEventListener('dragstart', (event) => {
        tab_active.classList.add("dragging");
        return false;
    });
    tab_active.addEventListener('dragend', (event) => {
        tab_active.classList.remove("dragging");
        const allItems = [...active_item.querySelectorAll('.draggable')];
        const targetIndex = allItems.indexOf(event.target);
        gui_tab_move(active, targetIndex);
    });
    tabs.forEach(element => {
        element.addEventListener('dragover', (event) => {
            event.preventDefault();
            return false;
        });
        element.addEventListener('dragenter', (event) => {
            const allItems = [...active_item.querySelectorAll('.draggable')];
            const draggedIndex = allItems.indexOf(tab_active);
            const targetIndex = allItems.indexOf(event.target);
            if (draggedIndex < targetIndex) {
                event.target.after(tab_active); // Move dragged item after target
            } else {
                event.target.before(tab_active); // Move dragged item before target
            }
        });
        element.addEventListener('dragleave', (event) => {
        });
        element.addEventListener('drop', (event) => {
            event.stopPropagation();
            return false;
        });
    });
}

function save_data(){
    console.log("save_data()", config);
    config_textarea.value = JSON.stringify(config);
    config_textarea.dispatchEvent(new Event('input'));
}

function config_from_gui(){
    // Clear the previous timer
    clearTimeout(debounceTimer);
    // Set a new timer
    debounceTimer = setTimeout(() => {
        let tab_wraps = gui_wrap.querySelectorAll(".dial_tab_wrap");
        config = []
        tab_wraps.forEach((item, index) => {
            let config_item = {};
            config_item["title"] = item.querySelector(`#touch${index}_title`).value;
            config_item["onRotate"] = item.querySelector(`#touch${index}_onRotate`).value;
            config_item["onPress"] = item.querySelector(`#touch${index}_onPress`).value;
            config_item["check"] = item.querySelector(`#touch${index}_check`).value;
            config_item["checkValue"] = item.querySelector(`#touch${index}_checkValue`).value;
            config.push(config_item);
        });
        save_data();  // Save data after 500ms
    }, 500);
}

function gui_tab_move(from, to){
    config.splice(to, 0, config.splice(from, 1)[0]);
    gui_from_config(gui_wrap, config, to);
    make_editors();
    config_from_gui();
}

function gui_tab_new(){
    config.push(item_temp);
    gui_from_config(gui_wrap, config, config.length-1);
    make_editors();
    config_from_gui();
}

function gui_tab_remove(index){
    config.splice(index, 1);
    gui_from_config(gui_wrap, config, 0);
    make_editors();
    config_from_gui();
}

function gui_tab_switch(index){
    gui_from_config(gui_wrap, config, index);
    make_editors();
}

setTimeout(() => {
    config_read((config_el, config_index) => {
        config_textarea = config_el;
        if(config_el && config_index){
            const value = config_el ? config_el.value : null;
            let index = config_index ? config_index.value : null;
            if (value && value.trim() !== "") {
                try {
                    config = JSON.parse(value);
                } catch (e) {
                    console.error("Error parsing JSON:", e);
                }
            } else {
                config = [];
                config.push(item_temp);
            }
            count_tabs = config.length;
            if (index && index.trim() !== "") {
                index = parseInt(index);
            }else{
                index = 0;
            }
            if (index >= count_tabs){
                index = 0;
            }
            console.log("INDEX:", index);
            gui_from_config(gui_wrap, config, index);
        }
    });
}, 75);
