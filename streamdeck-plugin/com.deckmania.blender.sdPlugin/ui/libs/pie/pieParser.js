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

function config_from_html() {
    const pie_data = [];

    const allSlots = pie_diagram_wrap.querySelectorAll('.slot');

    allSlots.forEach(slot => {
        const hidden = slot.querySelector('input'); 

        if (hidden) {
            pie_data.push({
                placeholder_id: slot.id,
                data: JSON.parse(hidden.value)
            });
        }else{
            pie_data.push({
                placeholder_id: slot.id,
                data: {}
            });
        }
    });

    // Sort by placeholder_id
    pie_data.sort((a, b) => {
        return a.placeholder_id.localeCompare(b.placeholder_id, undefined, { numeric: true });
    });

    const config_data = JSON.stringify(pie_data); // pretty print
    if (debug) console.log("PIE > Config from HTML:", config_data);

    const config_field = querySelectorAllShadows('input', document.getElementById("config") )[0];
    
    config_field.value = config_data;
    config_field.dispatchEvent(new Event('input'));
    
}


