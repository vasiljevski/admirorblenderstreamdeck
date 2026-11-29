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

// Razjebi mu display grid :-)
window.addEventListener('load', function() {
    setTimeout(() => {

        const foundGrids = querySelectorAllShadows('.grid');
        if(foundGrids.length > 0) {
            foundGrids.forEach(element => {
                element.setAttribute("style", "display: block;");
                const foundLabels = element.querySelectorAll('.label');
                if (foundLabels.length > 0) {
                    foundLabels.forEach(label => {
                        label.style.justifySelf = "start";
                    });
                }
            });
        }

        const foundInputTexts = querySelectorAllShadows('input[type="text"]');
        if(foundInputTexts.length > 0) {
            foundInputTexts.forEach(element => {
                element.setAttribute("style", "background-color: #232323; color: #E5E5E5");
            });
        }

        const subElements = document.querySelectorAll(".subelement");
        if (subElements.length > 0) {
            subElements.forEach(element => {
                if (element.shadowRoot) {
                    const foundSubElementGrids = element.shadowRoot.querySelectorAll('.grid');
                    if (foundSubElementGrids.length > 0) {
                        foundSubElementGrids.forEach(gridElement => {
                            gridElement.setAttribute("style", "display: grid; margin-top: -8px; grid-template-columns: 95px auto;");
                            const foundSubElementLabels = gridElement.querySelectorAll('.label');
                            if (foundSubElementLabels.length > 0) {
                                foundSubElementLabels.forEach(label => {
                                    label.style.textAlign = "left";
                                });
                            }
                        });
                    }
                }
            });
        }

    }, 75);
});
