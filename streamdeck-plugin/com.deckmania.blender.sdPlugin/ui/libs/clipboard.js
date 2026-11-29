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

async function clipboard_paste() {
    try {
        // 1. Await pauses execution until the text is retrieved
        const text = await navigator.clipboard.readText();
        
        // 2. Parsing
        const data = JSON.parse(text);
        
        if (data !== null) {
            return data;
        } else {
            // If the JSON is empty (null)
            console.log("Cannot paste from clipboard, data is null!");
            return null;
        }
    } catch (error) {
        // Handle reading or parsing errors (e.g., invalid JSON, or permissions)
        console.log("Error reading clipboard. Check browser permissions or format.");
        return null;
    }
}

function clipboard_copy(data){
    navigator.clipboard.writeText(JSON.stringify(data));
    console.log("Clipboard Copy: "+String(JSON.stringify(data)));
};
