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



const editors=
[
    {'value':'CURSOR', 'name': 'Cursor'},
    {'value':'VIEW_3D', 'name': '3D Viewport'},
    {'value':'IMAGE_EDITOR', 'name': 'Image Editor, UV Editor'},
    {'value':'NODE_EDITOR', 'name': 'Compositor, Texture Node, Geo Node, Shader'},
    {'value':'SEQUENCE_EDITOR', 'name': 'Video Sequencer'},
    {'value':'CLIP_EDITOR', 'name': 'Movie Clip Editor'},
    {'value':'DOPESHEET_EDITOR', 'name': 'Dope Sheet, Timeline'},
    {'value':'GRAPH_EDITOR', 'name': 'Graph Editor, Drivers'},
    {'value':'NLA_EDITOR', 'name': 'Nonlinear Animation'},
    {'value':'TEXT_EDITOR', 'name': 'Text Editor'},
    {'value':'OUTLINER', 'name': 'Outliner'},
    {'value':'PROPERTIES', 'name': 'Properties'},
    {'value':'FILE_BROWSER', 'name': 'File Browser, Asset Browser'},
    {'value':'SPREADSHEET', 'name': 'Spreadsheet'}
];

window.addEventListener('load', function() {
    const area = document.getElementById("area");
    let html = '';
    editors.forEach(editor => {
        let selected = ''
        if (editor["value"]=='VIEW_3D'){selected = " selected"}
        html += `<option value='${editor["value"]}'${selected}>${editor["name"]}</option>`;
    });
    area.innerHTML += html;
});