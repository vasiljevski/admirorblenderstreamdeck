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

/*
Requires the querySelectorAllShadows function, so it must be loaded after utils.
Requires codemirror.js, so it must be loaded after it.
sdpi-textarea must be marked with class = "code",
because finding the parent from inside the shadow-root is a pain.
*/

const codeMirrorSettings = {
    "lineNumbers": true,
    "lineWrapping": false,
    "scrollbarStyle": null,
    "indentWithTabs": false,
    "tabSize": 4,
    "indentUnit": 4,
    "extraKeys": {
        /*
        When TAB is pressed, it calls the 'insertSoftTab' command.
        'insertSoftTab' automatically inserts N (tabSize) blank spaces.
        */
        "Tab": "insertSoftTab", 
        /*
        When Shift-TAB is pressed, it calls the 'indentLess' command.
        'indentLess' removes the indentation.
        */
        "Shift-Tab": "indentLess" 
    }
};

let codeDebounceTImer;
function code_save_data(source_textarea, value){
    source_textarea.value = value;
    source_textarea.dispatchEvent(new Event('input'));
}

function make_editors(scope = document){
    const codeElements = scope.querySelectorAll('.code');
    if(codeElements.length > 0) {
        codeElements.forEach(element => {
            /*
            Find the source text area; if it's SDPI, it has to dig through the shadowRoot,
            and the parent is different as well.
            */
            let textareas = null;
            let source_wrap = null;
            let source_textarea = null;
            switch (element.tagName.toLowerCase()) {
                case 'sdpi-textarea':
                    textareas = querySelectorAllShadows('textarea', element.shadowRoot);
                    if (textareas && textareas.length > 0) {
                        source_textarea = textareas[0];
                        source_wrap = element.parentElement;
                        if (element.getAttribute('placeholder')){
                            source_textarea.placeholder = element.getAttribute('placeholder');
                        }
                    }
                break;
                default:
                    textareas = element.querySelectorAll('textarea');
                    if (textareas && textareas.length > 0) {
                        source_textarea = textareas[0];
                        source_wrap = element;
                    }
            }
            
            if (source_textarea){
                const meta_textarea = scope.createElement('textarea');
                meta_textarea.value = source_textarea.value;
                meta_textarea.placeholder = source_textarea.placeholder;
                source_wrap.append(meta_textarea);
                source_textarea.style.display = "none"; // Sakri original
                const script_editor = CodeMirror.fromTextArea(meta_textarea, codeMirrorSettings);
                script_editor.on('change', (editor) => {
                    clearTimeout(codeDebounceTImer);
                    codeDebounceTImer = setTimeout(() => {
                        code_save_data(source_textarea, editor.getValue());
                    }, 500);
                });
            }
        });
    }
}

let makeEditorsDebounceTimer;
clearTimeout(makeEditorsDebounceTimer);
makeEditorsDebounceTimer = setTimeout(() => {
    make_editors();
}, 200);